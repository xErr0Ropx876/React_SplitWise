const QRCode = require('qrcode');
const Invitation = require('../models/Invitation');
const { Group } = require('../models/Group');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');
const { ApiError } = require('../utils/apiResponse');
const { generateRandomToken, hashToken } = require('../utils/generateToken');
const { sendGroupInvitationEmail } = require('./email.service');
const { createNotification } = require('./notification.service');
const { emitToGroup } = require('../sockets/socket');
const SOCKET_EVENTS = require('../sockets/socketEvents');

const createInvitation = async (actorId, { groupId, invitedEmail }) => {
  const normalizedEmail = invitedEmail.toLowerCase().trim();
  const group = await Group.findById(groupId);
  if (!group) {
    throw new ApiError(404, 'Group not found');
  }

  const actorMember = group.members.find((m) => String(m.userId) === String(actorId));
  if (!actorMember || actorMember.role !== 'admin') {
    throw new ApiError(403, 'Only group admins can send invitations');
  }

  // Check if user is already a member
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    const alreadyMember = group.members.some(
      (m) => String(m.userId) === String(existingUser._id)
    );
    if (alreadyMember) {
      throw new ApiError(409, 'This user is already a member of the group');
    }
  }

  // Expire older pending invitations for same group+email
  await Invitation.updateMany(
    { groupId, invitedEmail: normalizedEmail, status: 'pending' },
    { status: 'expired' }
  );

  const rawToken = generateRandomToken(24);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  const invitation = await Invitation.create({
    groupId,
    invitedEmail: normalizedEmail,
    invitedBy: actorId,
    tokenHash,
    status: 'pending',
    expiresAt,
  });

  const clientUrl = process.env.FRONTEND_URL || process.env.CLIENT_URL || 'http://localhost:5173';
  const inviteUrl = `${clientUrl}/invitations/${rawToken}`;
  const qrDataUrl = await QRCode.toDataURL(inviteUrl);

  const inviter = await User.findById(actorId).select('name').lean();
  let emailDelivered = false;
  try {
    const emailRes = await sendGroupInvitationEmail({
      to: normalizedEmail,
      groupName: group.name,
      inviterName: inviter?.name || 'A friend',
      inviteUrl,
    });
    emailDelivered = Boolean(emailRes?.delivered);
  } catch (err) {
    if (process.env.NODE_ENV !== 'test') {
      console.error('[Invitation Email Error]', err.message);
    }
  }

  if (existingUser) {
    await createNotification({
      userId: existingUser._id,
      type: 'group_invitation',
      message: `You were invited to join "${group.name}"`,
      relatedGroupId: group._id,
      relatedEntityId: invitation._id,
    });
  }

  await ActivityLog.create({
    groupId: group._id,
    actorId,
    action: 'INVITATION_SENT',
    entityType: 'invitation',
    entityId: invitation._id,
    metadata: { invitedEmail: normalizedEmail },
  });

  return {
    invitation: {
      _id: invitation._id,
      groupId: invitation.groupId,
      invitedEmail: invitation.invitedEmail,
      status: invitation.status,
      expiresAt: invitation.expiresAt,
    },
    inviteToken: rawToken,
    inviteUrl,
    qrCode: qrDataUrl,
    emailDelivered,
  };
};

const getMyInvitations = async (userEmail) => {
  const now = new Date();
  // Mark expired invitations
  await Invitation.updateMany(
    { invitedEmail: userEmail.toLowerCase(), status: 'pending', expiresAt: { $lte: now } },
    { status: 'expired' }
  );

  return Invitation.find({ invitedEmail: userEmail.toLowerCase(), status: 'pending' })
    .populate('groupId', 'name description category currency')
    .populate('invitedBy', 'name email')
    .sort({ createdAt: -1 })
    .lean();
};

const respondToInvitation = async (rawToken, user, action) => {
  const tokenHash = hashToken(rawToken);
  const invitation = await Invitation.findOne({ tokenHash });

  if (!invitation) {
    throw new ApiError(404, 'Invitation not found');
  }

  if (invitation.status !== 'pending') {
    throw new ApiError(400, `Invitation has already been ${invitation.status}`);
  }

  if (invitation.expiresAt <= new Date()) {
    invitation.status = 'expired';
    await invitation.save();
    throw new ApiError(400, 'Invitation has expired');
  }

  if (invitation.invitedEmail !== user.email.toLowerCase()) {
    throw new ApiError(403, 'This invitation was sent to a different email address');
  }

  if (action === 'reject') {
    invitation.status = 'rejected';
    await invitation.save();
    return { status: 'rejected', message: 'Invitation declined' };
  }

  const group = await Group.findById(invitation.groupId);
  if (!group) {
    throw new ApiError(404, 'Group no longer exists');
  }

  const alreadyMember = group.members.some(
    (m) => String(m.userId) === String(user._id)
  );
  if (!alreadyMember) {
    group.members.push({ userId: user._id, role: 'member', joinedAt: new Date() });
    await group.save();
  }

  invitation.status = 'accepted';
  await invitation.save();

  await ActivityLog.create({
    groupId: group._id,
    actorId: user._id,
    action: 'INVITATION_ACCEPTED',
    entityType: 'invitation',
    entityId: invitation._id,
  });

  await createNotification({
    userId: invitation.invitedBy,
    type: 'invitation_accepted',
    message: `${user.name} accepted your invitation to join "${group.name}"`,
    relatedGroupId: group._id,
    relatedEntityId: invitation._id,
  });

  emitToGroup(group._id, SOCKET_EVENTS.GROUP_MEMBER_ADDED, {
    groupId: String(group._id),
    member: user.toPublicJSON(),
  });

  return {
    status: 'accepted',
    message: `Joined group "${group.name}"`,
    groupId: String(group._id),
  };
};

module.exports = {
  createInvitation,
  getMyInvitations,
  respondToInvitation,
};
