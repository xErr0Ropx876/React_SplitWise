const { Server } = require('socket.io');
const socketAuthMiddleware = require('./socketAuth');
const { Group } = require('../models/Group');

let ioInstance = null;

const initSocket = (httpServer) => {
  const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim());

  ioInstance = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
    },
  });

  ioInstance.use(socketAuthMiddleware);

  ioInstance.on('connection', async (socket) => {
    const userId = String(socket.user._id);
    socket.join(`user:${userId}`);

    // Automatically join all groups the authenticated user belongs to
    try {
      const groups = await Group.find({ 'members.userId': userId, isArchived: false })
        .select('_id')
        .lean();
      for (const g of groups) {
        socket.join(`group:${String(g._id)}`);
      }
    } catch (_err) {
      // Ignore room pre-join failure
    }

    socket.on('group:join', async (groupId) => {
      if (!groupId) return;
      const isMember = await Group.exists({ _id: groupId, 'members.userId': userId });
      if (isMember) {
        socket.join(`group:${groupId}`);
      }
    });

    socket.on('group:leave', (groupId) => {
      if (groupId) {
        socket.leave(`group:${groupId}`);
      }
    });
  });

  return ioInstance;
};

const getIO = () => ioInstance;

const emitToGroup = (groupId, event, payload) => {
  if (!ioInstance || !groupId) return;
  ioInstance.to(`group:${String(groupId)}`).emit(event, payload);
};

const emitToUser = (userId, event, payload) => {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${String(userId)}`).emit(event, payload);
};

module.exports = {
  initSocket,
  getIO,
  emitToGroup,
  emitToUser,
};
