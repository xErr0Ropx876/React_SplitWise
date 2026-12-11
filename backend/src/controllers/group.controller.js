const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const groupService = require('../services/group.service');
const { getGroupBalances } = require('../services/balance.service');
const { calculateSimplifiedSettlements } = require('../services/debtSimplification.service');
const { uploadBufferToStorage } = require('./user.controller');

const listGroups = asyncHandler(async (req, res) => {
  const includeArchived = req.query.includeArchived === 'true';
  const groups = await groupService.listUserGroups(req.user._id, { includeArchived });
  return sendSuccess(res, 200, 'Groups fetched', { groups });
});

const createGroup = asyncHandler(async (req, res) => {
  const group = await groupService.createGroup(req.user._id, req.body);
  return sendSuccess(res, 201, 'Group created successfully', { group });
});

const getGroup = asyncHandler(async (req, res) => {
  const group = await groupService.getGroupDetails(req.params.groupId);
  return sendSuccess(res, 200, 'Group details fetched', { group });
});

const updateGroup = asyncHandler(async (req, res) => {
  const updates = { ...req.body };
  if (req.file) {
    updates.coverImage = await uploadBufferToStorage(req.file, 'splitwise-plus/groups');
  }
  const group = await groupService.updateGroup(req.params.groupId, req.user._id, updates);
  return sendSuccess(res, 200, 'Group updated successfully', { group });
});

const archiveGroup = asyncHandler(async (req, res) => {
  const group = await groupService.archiveGroup(req.params.groupId, req.user._id);
  return sendSuccess(res, 200, 'Group archived successfully', { group });
});

const addMember = asyncHandler(async (req, res) => {
  const group = await groupService.addMemberToGroup(req.params.groupId, req.user._id, req.body);
  return sendSuccess(res, 200, 'Member added successfully', { group });
});

const removeMember = asyncHandler(async (req, res) => {
  const group = await groupService.removeMemberFromGroup(
    req.params.groupId,
    req.user._id,
    req.params.userId
  );
  return sendSuccess(res, 200, 'Member removed successfully', { group });
});

const updateMemberRole = asyncHandler(async (req, res) => {
  const group = await groupService.updateMemberRole(
    req.params.groupId,
    req.user._id,
    req.params.userId,
    req.body.role
  );
  return sendSuccess(res, 200, 'Member role updated', { group });
});

const getBalances = asyncHandler(async (req, res) => {
  const balanceSummary = await getGroupBalances(req.params.groupId);
  const simplifiedSettlements = calculateSimplifiedSettlements(balanceSummary.balances);
  return sendSuccess(res, 200, 'Group balances fetched', {
    ...balanceSummary,
    simplifiedSettlements,
  });
});

const getActivity = asyncHandler(async (req, res) => {
  const result = await groupService.getGroupActivity(req.params.groupId, req.query);
  return sendSuccess(res, 200, 'Group activity fetched', result);
});

module.exports = {
  listGroups,
  createGroup,
  getGroup,
  updateGroup,
  archiveGroup,
  addMember,
  removeMember,
  updateMemberRole,
  getBalances,
  getActivity,
};
