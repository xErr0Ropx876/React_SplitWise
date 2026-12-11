const { Group } = require('../models/Group');
const { Expense } = require('../models/Expense');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');
const { ApiError } = require('../utils/apiResponse');
const { getGroupBalances } = require('./balance.service');
const { calculateSimplifiedSettlements } = require('./debtSimplification.service');
const { notifyUsers, createNotification } = require('./notification.service');
const { emitToGroup } = require('../sockets/socket');
const SOCKET_EVENTS = require('../sockets/socketEvents');

const createGroup = async (userId, { name, description, category, icon, currency }) => {
  const group = await Group.create({
    name,
    description: description || '',
    category: category || 'Other',
    icon: icon || 'users',
    currency: currency || 'INR',
    createdBy: userId,
    members: [{ userId, role: 'admin', joinedAt: new Date() }],
  });

  await ActivityLog.create({
    groupId: group._id,
    actorId: userId,
    action: 'GROUP_CREATED',
    entityType: 'group',
    entityId: group._id,
    metadata: { name: group.name },
  });

  return Group.findById(group._id).populate('members.userId', 'name email profileImage');
};

const listUserGroups = async (userId, { includeArchived = false } = {}) => {
  const filter = { 'members.userId': userId };
  if (!includeArchived) {
    filter.isArchived = false;
  }

  const groups = await Group.find(filter)
    .populate('members.userId', 'name email profileImage')
    .sort({ updatedAt: -1 })
    .lean();

  const enriched = await Promise.all(
    groups.map(async (g) => {
      const balanceSummary = await getGroupBalances(g._id);
      const myBalance = balanceSummary.balances.find(
        (b) => String(b.userId) === String(userId)
      );
      return {
        ...g,
        memberCount: g.members.length,
        totalExpensePaise: balanceSummary.totalGroupExpensePaise,
        myNetBalancePaise: myBalance ? myBalance.netBalancePaise : 0,
      };
    })
  );

  return enriched;
};

const getGroupDetails = async (groupId) => {
  const group = await Group.findById(groupId)
    .populate('members.userId', 'name email profileImage')
    .populate('createdBy', 'name email')
    .lean();

  if (!group) {
    throw new ApiError(404, 'Group not found');
  }

  const balanceSummary = await getGroupBalances(groupId);
  const simplifiedSettlements = calculateSimplifiedSettlements(balanceSummary.balances);

  return {
    ...group,
    memberCount: group.members.length,
    totalExpensePaise: balanceSummary.totalGroupExpensePaise,
    totalSettledPaise: balanceSummary.totalSettledPaise,
    balances: balanceSummary.balances,
    simplifiedSettlements,
  };
};

const updateGroup = async (groupId, actorId, updates) => {
  const allowedFields = ['name', 'description', 'category', 'icon', 'currency', 'coverImage', 'isArchived'];
  const updatePayload = {};
  for (const key of allowedFields) {
    if (updates[key] !== undefined) {
      updatePayload[key] = updates[key];
    }
  }

  const group = await Group.findByIdAndUpdate(groupId, updatePayload, {
    new: true,
    runValidators: true,
  }).populate('members.userId', 'name email profileImage');

  if (!group) {
    throw new ApiError(404, 'Group not found');
  }

  await ActivityLog.create({
    groupId: group._id,
    actorId,
    action: 'GROUP_UPDATED',
    entityType: 'group',
    entityId: group._id,
    metadata: updatePayload,
  });

  return group;
};

const archiveGroup = async (groupId, actorId) => {
  return updateGroup(groupId, actorId, { isArchived: true });
};

const addMemberToGroup = async (groupId, actorId, { email, userId, role = 'member' }) => {
  const group = await Group.findById(groupId);
  if (!group) {
    throw new ApiError(404, 'Group not found');
  }

  let targetUser = null;
  if (userId) {
    targetUser = await User.findById(userId);
  } else if (email) {
    targetUser = await User.findOne({ email: email.toLowerCase().trim() });
  }

  if (!targetUser) {
    throw new ApiError(404, 'User not found. Send an email invitation instead.');
  }

  const alreadyMember = group.members.some(
    (m) => String(m.userId) === String(targetUser._id)
  );
  if (alreadyMember) {
    throw new ApiError(409, 'User is already a member of this group');
  }

  group.members.push({
    userId: targetUser._id,
    role: role === 'admin' ? 'admin' : 'member',
    joinedAt: new Date(),
  });
  await group.save();

  await ActivityLog.create({
    groupId: group._id,
    actorId,
    action: 'MEMBER_ADDED',
    entityType: 'member',
    entityId: targetUser._id,
    metadata: { memberName: targetUser.name, memberEmail: targetUser.email, role },
  });

  await createNotification({
    userId: targetUser._id,
    type: 'member_added',
    message: `You were added to group "${group.name}"`,
    relatedGroupId: group._id,
    relatedEntityId: group._id,
  });

  const populated = await Group.findById(group._id).populate(
    'members.userId',
    'name email profileImage'
  );

  emitToGroup(group._id, SOCKET_EVENTS.GROUP_MEMBER_ADDED, {
    groupId: String(group._id),
    member: targetUser.toPublicJSON(),
  });

  return populated;
};

const removeMemberFromGroup = async (groupId, actorId, targetUserId) => {
  const group = await Group.findById(groupId);
  if (!group) {
    throw new ApiError(404, 'Group not found');
  }

  const targetMember = group.members.find(
    (m) => String(m.userId) === String(targetUserId)
  );
  if (!targetMember) {
    throw new ApiError(404, 'Member not found in this group');
  }

  // Prevent removing the last admin
  const adminCount = group.members.filter((m) => m.role === 'admin').length;
  if (targetMember.role === 'admin' && adminCount <= 1) {
    throw new ApiError(400, 'Cannot remove the only group administrator');
  }

  // Check unsettled balance before allowing removal
  const { balances } = await getGroupBalances(groupId);
  const memberBalance = balances.find((b) => String(b.userId) === String(targetUserId));
  if (memberBalance && memberBalance.netBalancePaise !== 0) {
    throw new ApiError(
      400,
      'Cannot remove a member with an unsettled balance. Settle all balances first.'
    );
  }

  // Also check if member has active expense history
  const hasExpenses = await Expense.exists({
    groupId,
    isDeleted: false,
    $or: [{ paidBy: targetUserId }, { 'participants.userId': targetUserId }],
  });
  if (hasExpenses) {
    throw new ApiError(
      400,
      'Cannot remove a member who has active expense history in this group'
    );
  }

  group.members = group.members.filter((m) => String(m.userId) !== String(targetUserId));
  await group.save();

  await ActivityLog.create({
    groupId: group._id,
    actorId,
    action: 'MEMBER_REMOVED',
    entityType: 'member',
    entityId: targetUserId,
  });

  await createNotification({
    userId: targetUserId,
    type: 'member_removed',
    message: `You were removed from group "${group.name}"`,
    relatedGroupId: group._id,
  });

  emitToGroup(group._id, SOCKET_EVENTS.GROUP_MEMBER_REMOVED, {
    groupId: String(group._id),
    userId: String(targetUserId),
  });

  return Group.findById(group._id).populate('members.userId', 'name email profileImage');
};

const updateMemberRole = async (groupId, actorId, targetUserId, role) => {
  if (!['admin', 'member'].includes(role)) {
    throw new ApiError(400, 'Invalid role. Must be admin or member');
  }

  const group = await Group.findById(groupId);
  if (!group) {
    throw new ApiError(404, 'Group not found');
  }

  const targetMember = group.members.find(
    (m) => String(m.userId) === String(targetUserId)
  );
  if (!targetMember) {
    throw new ApiError(404, 'Member not found in this group');
  }

  if (targetMember.role === 'admin' && role === 'member') {
    const adminCount = group.members.filter((m) => m.role === 'admin').length;
    if (adminCount <= 1) {
      throw new ApiError(400, 'Cannot demote the only group administrator');
    }
  }

  targetMember.role = role;
  await group.save();

  await ActivityLog.create({
    groupId: group._id,
    actorId,
    action: 'MEMBER_ROLE_UPDATED',
    entityType: 'member',
    entityId: targetUserId,
    metadata: { role },
  });

  return Group.findById(group._id).populate('members.userId', 'name email profileImage');
};

const getGroupActivity = async (groupId, { page = 1, limit = 30 } = {}) => {
  const skip = (Number(page) - 1) * Number(limit);
  const [logs, total] = await Promise.all([
    ActivityLog.find({ groupId })
      .populate('actorId', 'name email profileImage')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .lean(),
    ActivityLog.countDocuments({ groupId }),
  ]);

  return {
    logs,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      pages: Math.ceil(total / Number(limit)) || 1,
    },
  };
};

module.exports = {
  createGroup,
  listUserGroups,
  getGroupDetails,
  updateGroup,
  archiveGroup,
  addMemberToGroup,
  removeMemberFromGroup,
  updateMemberRole,
  getGroupActivity,
};
