const Settlement = require('../models/Settlement');
const { Group } = require('../models/Group');
const ActivityLog = require('../models/ActivityLog');
const { ApiError } = require('../utils/apiResponse');
const { getGroupBalances } = require('./balance.service');
const { createNotification } = require('./notification.service');
const { emitToGroup } = require('../sockets/socket');
const SOCKET_EVENTS = require('../sockets/socketEvents');

const createSettlement = async (actorId, payload) => {
  const {
    groupId,
    paidBy,
    paidTo,
    amountPaise,
    notes = '',
    settlementDate,
    idempotencyKey,
  } = payload;

  if (String(paidBy) === String(paidTo)) {
    throw new ApiError(400, 'Self-payments are not allowed');
  }

  const parsedAmount = Number(amountPaise);
  if (!Number.isInteger(parsedAmount) || parsedAmount <= 0) {
    throw new ApiError(400, 'Settlement amount must be a positive integer in paise');
  }

  if (idempotencyKey) {
    const existing = await Settlement.findOne({ idempotencyKey })
      .populate('paidBy', 'name email profileImage')
      .populate('paidTo', 'name email profileImage')
      .populate('groupId', 'name')
      .lean();
    if (existing) {
      return existing;
    }
  }

  const group = await Group.findById(groupId);
  if (!group) {
    throw new ApiError(404, 'Group not found');
  }

  const memberIds = new Set(group.members.map((m) => String(m.userId)));
  if (!memberIds.has(String(actorId))) {
    throw new ApiError(403, 'You are not a member of this group');
  }
  if (!memberIds.has(String(paidBy)) || !memberIds.has(String(paidTo))) {
    throw new ApiError(400, 'Both payer and recipient must be members of the group');
  }

  // Validate outstanding balance in the selected direction
  const { balances } = await getGroupBalances(groupId);
  const debtor = balances.find((b) => String(b.userId) === String(paidBy));
  const creditor = balances.find((b) => String(b.userId) === String(paidTo));

  const debtorOwesPaise = debtor ? -debtor.netBalancePaise : 0;
  const creditorIsOwedPaise = creditor ? creditor.netBalancePaise : 0;

  if (debtorOwesPaise <= 0) {
    throw new ApiError(400, 'The selected payer does not owe any money in this group');
  }
  if (creditorIsOwedPaise <= 0) {
    throw new ApiError(400, 'The selected recipient is not owed any money in this group');
  }

  const maxAllowedPaise = Math.min(debtorOwesPaise, creditorIsOwedPaise);
  if (parsedAmount > maxAllowedPaise) {
    throw new ApiError(
      400,
      `Settlement exceeds maximum allowed amount of ₹${(maxAllowedPaise / 100).toFixed(2)}`
    );
  }

  const settlement = await Settlement.create({
    groupId,
    paidBy,
    paidTo,
    amountPaise: parsedAmount,
    currency: group.currency || 'INR',
    notes,
    settlementDate: settlementDate ? new Date(settlementDate) : new Date(),
    createdBy: actorId,
    ...(idempotencyKey ? { idempotencyKey } : {}),
    status: 'completed',
  });

  await ActivityLog.create({
    groupId,
    actorId,
    action: 'SETTLEMENT_CREATED',
    entityType: 'settlement',
    entityId: settlement._id,
    metadata: {
      paidBy: String(paidBy),
      paidTo: String(paidTo),
      amountPaise: parsedAmount,
    },
  });

  const populated = await Settlement.findById(settlement._id)
    .populate('paidBy', 'name email profileImage')
    .populate('paidTo', 'name email profileImage')
    .populate('groupId', 'name')
    .lean();

  const notifyTarget = String(actorId) === String(paidBy) ? paidTo : paidBy;
  await createNotification({
    userId: notifyTarget,
    type: 'settlement_created',
    message: `Settlement of ₹${(parsedAmount / 100).toFixed(2)} recorded in "${group.name}"`,
    relatedGroupId: group._id,
    relatedEntityId: settlement._id,
  });

  const updatedBalances = await getGroupBalances(groupId);
  emitToGroup(groupId, SOCKET_EVENTS.SETTLEMENT_CREATED, {
    settlement: populated,
    balances: updatedBalances.balances,
  });

  return populated;
};

const listSettlements = async (userId, { groupId, page = 1, limit = 20 } = {}) => {
  const userGroups = await Group.find({ 'members.userId': userId }).select('_id').lean();
  const allowedGroupIds = userGroups.map((g) => g._id);

  const filter = {};
  if (groupId) {
    if (!allowedGroupIds.some((id) => String(id) === String(groupId))) {
      throw new ApiError(403, 'You are not a member of this group');
    }
    filter.groupId = groupId;
  } else {
    filter.groupId = { $in: allowedGroupIds };
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [settlements, total] = await Promise.all([
    Settlement.find(filter)
      .populate('paidBy', 'name email profileImage')
      .populate('paidTo', 'name email profileImage')
      .populate('groupId', 'name')
      .sort({ settlementDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Settlement.countDocuments(filter),
  ]);

  return {
    settlements,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum) || 1,
    },
  };
};

const getSettlementById = async (settlementId, userId) => {
  const settlement = await Settlement.findById(settlementId)
    .populate('paidBy', 'name email profileImage')
    .populate('paidTo', 'name email profileImage')
    .populate('groupId', 'name members');

  if (!settlement) {
    throw new ApiError(404, 'Settlement not found');
  }

  const isMember = settlement.groupId.members.some(
    (m) => String(m.userId) === String(userId)
  );
  if (!isMember) {
    throw new ApiError(403, 'You are not authorized to view this settlement');
  }

  return settlement;
};

const reverseSettlement = async (settlementId, actorId, reason = 'Reversed by user') => {
  const settlement = await Settlement.findById(settlementId);
  if (!settlement) {
    throw new ApiError(404, 'Settlement not found');
  }

  if (settlement.status === 'reversed') {
    throw new ApiError(400, 'Settlement has already been reversed');
  }

  const group = await Group.findById(settlement.groupId);
  if (!group) {
    throw new ApiError(404, 'Group not found');
  }

  const memberEntry = group.members.find((m) => String(m.userId) === String(actorId));
  if (!memberEntry) {
    throw new ApiError(403, 'You are not a member of this group');
  }

  const isAuthorized =
    memberEntry.role === 'admin' ||
    String(settlement.createdBy) === String(actorId) ||
    String(settlement.paidBy) === String(actorId) ||
    String(settlement.paidTo) === String(actorId);

  if (!isAuthorized) {
    throw new ApiError(403, 'Not authorized to reverse this settlement');
  }

  settlement.status = 'reversed';
  settlement.reversedBy = actorId;
  settlement.reversedAt = new Date();
  settlement.reversalReason = reason;
  await settlement.save();

  await ActivityLog.create({
    groupId: group._id,
    actorId,
    action: 'SETTLEMENT_REVERSED',
    entityType: 'settlement',
    entityId: settlement._id,
    metadata: { reason, amountPaise: settlement.amountPaise },
  });

  const populated = await Settlement.findById(settlement._id)
    .populate('paidBy', 'name email profileImage')
    .populate('paidTo', 'name email profileImage')
    .populate('groupId', 'name')
    .lean();

  const updatedBalances = await getGroupBalances(group._id);
  emitToGroup(group._id, SOCKET_EVENTS.SETTLEMENT_REVERSED, {
    settlement: populated,
    balances: updatedBalances.balances,
  });

  return populated;
};

module.exports = {
  createSettlement,
  listSettlements,
  getSettlementById,
  reverseSettlement,
};
