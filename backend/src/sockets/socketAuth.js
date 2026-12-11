const jwt = require('jsonwebtoken');
const User = require('../models/User');

const socketAuthMiddleware = async (socket, next) => {
  try {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.replace('Bearer ', '');

    if (!token) {
      return next(new Error('Authentication error: token missing'));
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return next(new Error('Server configuration error'));
    }

    const decoded = jwt.verify(token, secret);
    const user = await User.findById(decoded.id);
    if (!user) {
      return next(new Error('Authentication error: user not found'));
    }
    if (!user.isVerified) {
      return next(new Error('Authentication error: email not verified'));
    }

    socket.user = user;
    return next();
  } catch (err) {
    return next(new Error('Authentication error: invalid token'));
  }
};

module.exports = socketAuthMiddleware;
