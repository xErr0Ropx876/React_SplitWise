const { Notification } = require('../models/Notification');
const { emitToUser } = require('../sockets/socket');
const SOCKET_EVENTS = require('../sockets/socketEvents');

const createNotification = async ({
  userId,
  type,
  message,
  relatedGroupId = null,
  relatedEntityId = null,
}) => {
  const notification = await Notification.create({
    userId,
    type,
    message,
    relatedGroupId,
    relatedEntityId,
  });

  emitToUser(userId, SOCKET_EVENTS.NOTIFICATION_NEW, notification);
  return notification;
};

const notifyUsers = async (userIds, payloadBuilder) => {
  const uniqueIds = [...new Set(userIds.map((id) => String(id)))];
  const results = await Promise.all(
    uniqueIds.map((uid) => createNotification({ userId: uid, ...payloadBuilder(uid) }))
  );
  return results;
};

module.exports = {
  createNotification,
  notifyUsers,
};
