const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const invitationService = require('../services/invitation.service');

const createInvitation = asyncHandler(async (req, res) => {
  const result = await invitationService.createInvitation(req.user._id, req.body);
  return sendSuccess(res, 201, 'Invitation sent', result);
});

const getMyInvitations = asyncHandler(async (req, res) => {
  const invitations = await invitationService.getMyInvitations(req.user.email);
  return sendSuccess(res, 200, 'Invitations fetched', { invitations });
});

const acceptInvitation = asyncHandler(async (req, res) => {
  const result = await invitationService.respondToInvitation(
    req.params.token,
    req.user,
    'accept'
  );
  return sendSuccess(res, 200, result.message, result);
});

const rejectInvitation = asyncHandler(async (req, res) => {
  const result = await invitationService.respondToInvitation(
    req.params.token,
    req.user,
    'reject'
  );
  return sendSuccess(res, 200, result.message, result);
});

module.exports = {
  createInvitation,
  getMyInvitations,
  acceptInvitation,
  rejectInvitation,
};
