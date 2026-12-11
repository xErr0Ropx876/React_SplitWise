const { Group } = require('../models/Group');
const { ApiError } = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');

const requireGroupMember = (paramName = 'groupId') =>
  asyncHandler(async (req, _res, next) => {
    const groupId = req.params[paramName] || req.body.groupId;
    if (!groupId) {
      throw new ApiError(400, 'Group ID is required');
    }

    const group = await Group.findById(groupId);
    if (!group) {
      throw new ApiError(404, 'Group not found');
    }

    const memberEntry = group.members.find(
      (m) => String(m.userId) === String(req.user._id)
    );
    if (!memberEntry) {
      throw new ApiError(403, 'You are not a member of this group');
    }

    req.group = group;
    req.groupMember = memberEntry;
    next();
  });

const requireGroupAdmin = (paramName = 'groupId') =>
  asyncHandler(async (req, _res, next) => {
    const groupId = req.params[paramName] || req.body.groupId;
    if (!groupId) {
      throw new ApiError(400, 'Group ID is required');
    }

    const group = await Group.findById(groupId);
    if (!group) {
      throw new ApiError(404, 'Group not found');
    }

    const memberEntry = group.members.find(
      (m) => String(m.userId) === String(req.user._id)
    );
    if (!memberEntry) {
      throw new ApiError(403, 'You are not a member of this group');
    }
    if (memberEntry.role !== 'admin') {
      throw new ApiError(403, 'Admin privileges are required for this action');
    }

    req.group = group;
    req.groupMember = memberEntry;
    next();
  });

module.exports = {
  requireGroupMember,
  requireGroupAdmin,
};
