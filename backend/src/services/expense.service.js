const { Expense } = require('../models/Expense');
const { Group } = require('../models/Group');
const ActivityLog = require('../models/ActivityLog');
const { ApiError } = require('../utils/apiResponse');
const { calculateSplits } = require('./split.service');
const { getGroupBalances } = require('./balance.service');
const { notifyUsers } = require('./notification.service');
const { emitToGroup } = require('../sockets/socket');
const SOCKET_EVENTS = require('../sockets/socketEvents');

const validateGroupParticipants = (group, paidBy, participants) => {
  const memberIds = new Set(group.members.map((m) => String(m.userId)));

  if (!memberIds.has(String(paidBy))) {
    throw new ApiError(400, 'The payer must be a member of the group');
  }

  for (const p of participants) {
    if (!memberIds.has(String(p.userId))) {
      throw new ApiError(400, 'All participants must be members of the group');
    }
  }
};

const createExpense = async (actorId, payload) => {
  const {
    groupId,
    title,
    description = '',
    totalAmountPaise,
    currency = 'INR',
    originalAmountPaise,
    originalCurrency,
    exchangeRate,
    conversionTimestamp,
    paidBy,
    participants,
    splitType,
    category = 'Other',
    receiptUrl = '',
    expenseDate,
  } = payload;

  const group = await Group.findById(groupId);
  if (!group) {
    throw new ApiError(404, 'Group not found');
  }
  if (group.isArchived) {
    throw new ApiError(400, 'Cannot add expenses to an archived group');
  }

  const isMember = group.members.some((m) => String(m.userId) === String(actorId));
  if (!isMember) {
    throw new ApiError(403, 'You are not a member of this group');
  }

  validateGroupParticipants(group, paidBy, participants);

  const computedParticipants = calculateSplits({
    totalAmountPaise: Number(totalAmountPaise),
    splitType,
    participants,
  });

  const expense = await Expense.create({
    groupId,
    title,
    description,
    totalAmountPaise: Number(totalAmountPaise),
    currency: currency || 'INR',
    ...(originalAmountPaise ? { originalAmountPaise: Number(originalAmountPaise) } : {}),
    ...(originalCurrency ? { originalCurrency } : {}),
    ...(exchangeRate ? { exchangeRate: Number(exchangeRate) } : {}),
    ...(conversionTimestamp ? { conversionTimestamp: new Date(conversionTimestamp) } : {}),
    paidBy,
    participants: computedParticipants,
    splitType,
    category,
    receiptUrl,
    expenseDate: expenseDate ? new Date(expenseDate) : new Date(),
    createdBy: actorId,
  });

  await ActivityLog.create({
    groupId,
    actorId,
    action: 'EXPENSE_CREATED',
    entityType: 'expense',
    entityId: expense._id,
    metadata: { title: expense.title, totalAmountPaise: expense.totalAmountPaise, splitType },
  });

  const populated = await Expense.findById(expense._id)
    .populate('paidBy', 'name email profileImage')
    .populate('participants.userId', 'name email profileImage')
    .populate('groupId', 'name category')
    .lean();

  const recipientIds = group.members
    .map((m) => String(m.userId))
    .filter((id) => id !== String(actorId));

  if (recipientIds.length > 0) {
    await notifyUsers(recipientIds, () => ({
      type: 'expense_created',
      message: `New expense "${expense.title}" (₹${(expense.totalAmountPaise / 100).toFixed(2)}) added in "${group.name}"`,
      relatedGroupId: group._id,
      relatedEntityId: expense._id,
    }));
  }

  const balances = await getGroupBalances(groupId);
  emitToGroup(groupId, SOCKET_EVENTS.EXPENSE_CREATED, {
    expense: populated,
    balances: balances.balances,
  });

  return populated;
};

const listExpenses = async (userId, query = {}) => {
  const {
    groupId,
    category,
    memberId,
    search,
    startDate,
    endDate,
    sortBy = 'expenseDate',
    sortOrder = 'desc',
    page = 1,
    limit = 20,
  } = query;

  // Scope to groups the user belongs to
  const userGroups = await Group.find({ 'members.userId': userId }).select('_id').lean();
  const allowedGroupIds = userGroups.map((g) => g._id);

  const filter = { isDeleted: false };

  if (groupId) {
    const isAllowed = allowedGroupIds.some((id) => String(id) === String(groupId));
    if (!isAllowed) {
      throw new ApiError(403, 'You are not a member of this group');
    }
    filter.groupId = groupId;
  } else {
    filter.groupId = { $in: allowedGroupIds };
  }

  if (category) {
    filter.category = category;
  }

  if (memberId) {
    filter.$or = [{ paidBy: memberId }, { 'participants.userId': memberId }];
  }

  if (search) {
    filter.title = { $regex: search.trim(), $options: 'i' };
  }

  if (startDate || endDate) {
    filter.expenseDate = {};
    if (startDate) filter.expenseDate.$gte = new Date(startDate);
    if (endDate) filter.expenseDate.$lte = new Date(endDate);
  }

  const sortField = ['expenseDate', 'totalAmountPaise', 'createdAt'].includes(sortBy)
    ? sortBy
    : 'expenseDate';
  const sortDir = sortOrder === 'asc' ? 1 : -1;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [expenses, total] = await Promise.all([
    Expense.find(filter)
      .populate('paidBy', 'name email profileImage')
      .populate('participants.userId', 'name email profileImage')
      .populate('groupId', 'name category')
      .sort({ [sortField]: sortDir, _id: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Expense.countDocuments(filter),
  ]);

  return {
    expenses,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum) || 1,
    },
  };
};

const getExpenseById = async (expenseId, userId) => {
  const expense = await Expense.findOne({ _id: expenseId, isDeleted: false })
    .populate('paidBy', 'name email profileImage')
    .populate('participants.userId', 'name email profileImage')
    .populate('groupId', 'name members');

  if (!expense) {
    throw new ApiError(404, 'Expense not found');
  }

  const isMember = expense.groupId.members.some(
    (m) => String(m.userId) === String(userId)
  );
  if (!isMember) {
    throw new ApiError(403, 'You are not authorized to view this expense');
  }

  return expense;
};

const updateExpense = async (expenseId, actorId, updates) => {
  const expense = await Expense.findOne({ _id: expenseId, isDeleted: false });
  if (!expense) {
    throw new ApiError(404, 'Expense not found');
  }

  const group = await Group.findById(expense.groupId);
  if (!group) {
    throw new ApiError(404, 'Group not found');
  }

  const memberEntry = group.members.find((m) => String(m.userId) === String(actorId));
  if (!memberEntry) {
    throw new ApiError(403, 'You are not a member of this group');
  }

  // Only creator, payer, or group admin can edit
  const isAuthorized =
    memberEntry.role === 'admin' ||
    String(expense.createdBy) === String(actorId) ||
    String(expense.paidBy) === String(actorId);
  if (!isAuthorized) {
    throw new ApiError(403, 'Only the expense creator, payer, or group admin can edit this expense');
  }

  const nextTotal =
    updates.totalAmountPaise !== undefined
      ? Number(updates.totalAmountPaise)
      : expense.totalAmountPaise;
  const nextSplitType = updates.splitType || expense.splitType;
  const nextPaidBy = updates.paidBy || expense.paidBy;
  const nextParticipants = updates.participants || expense.participants;

  validateGroupParticipants(group, nextPaidBy, nextParticipants);

  const computedParticipants = calculateSplits({
    totalAmountPaise: nextTotal,
    splitType: nextSplitType,
    participants: nextParticipants,
  });

  if (updates.title !== undefined) expense.title = updates.title;
  if (updates.description !== undefined) expense.description = updates.description;
  if (updates.category !== undefined) expense.category = updates.category;
  if (updates.receiptUrl !== undefined) expense.receiptUrl = updates.receiptUrl;
  if (updates.expenseDate !== undefined) expense.expenseDate = new Date(updates.expenseDate);

  expense.totalAmountPaise = nextTotal;
  expense.splitType = nextSplitType;
  expense.paidBy = nextPaidBy;
  expense.participants = computedParticipants;

  await expense.save();

  await ActivityLog.create({
    groupId: group._id,
    actorId,
    action: 'EXPENSE_UPDATED',
    entityType: 'expense',
    entityId: expense._id,
    metadata: { title: expense.title, totalAmountPaise: expense.totalAmountPaise },
  });

  const populated = await Expense.findById(expense._id)
    .populate('paidBy', 'name email profileImage')
    .populate('participants.userId', 'name email profileImage')
    .populate('groupId', 'name category')
    .lean();

  const recipientIds = group.members
    .map((m) => String(m.userId))
    .filter((id) => id !== String(actorId));

  if (recipientIds.length > 0) {
    await notifyUsers(recipientIds, () => ({
      type: 'expense_updated',
      message: `Expense "${expense.title}" was updated in "${group.name}"`,
      relatedGroupId: group._id,
      relatedEntityId: expense._id,
    }));
  }

  const balances = await getGroupBalances(group._id);
  emitToGroup(group._id, SOCKET_EVENTS.EXPENSE_UPDATED, {
    expense: populated,
    balances: balances.balances,
  });

  return populated;
};

const deleteExpense = async (expenseId, actorId) => {
  const expense = await Expense.findOne({ _id: expenseId, isDeleted: false });
  if (!expense) {
    throw new ApiError(404, 'Expense not found');
  }

  const group = await Group.findById(expense.groupId);
  if (!group) {
    throw new ApiError(404, 'Group not found');
  }

  const memberEntry = group.members.find((m) => String(m.userId) === String(actorId));
  if (!memberEntry) {
    throw new ApiError(403, 'You are not a member of this group');
  }

  const isAuthorized =
    memberEntry.role === 'admin' ||
    String(expense.createdBy) === String(actorId) ||
    String(expense.paidBy) === String(actorId);
  if (!isAuthorized) {
    throw new ApiError(403, 'Only the expense creator, payer, or group admin can delete this expense');
  }

  expense.isDeleted = true;
  expense.deletedAt = new Date();
  expense.deletedBy = actorId;
  await expense.save();

  await ActivityLog.create({
    groupId: group._id,
    actorId,
    action: 'EXPENSE_DELETED',
    entityType: 'expense',
    entityId: expense._id,
    metadata: { title: expense.title, totalAmountPaise: expense.totalAmountPaise },
  });

  const balances = await getGroupBalances(group._id);
  emitToGroup(group._id, SOCKET_EVENTS.EXPENSE_DELETED, {
    expenseId: String(expense._id),
    groupId: String(group._id),
    balances: balances.balances,
  });

  return { message: 'Expense deleted successfully', expenseId: String(expense._id) };
};

module.exports = {
  createExpense,
  listExpenses,
  getExpenseById,
  updateExpense,
  deleteExpense,
};
