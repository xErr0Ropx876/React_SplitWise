const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const authService = require('../services/auth.service');

const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.body);
  return sendSuccess(
    res,
    201,
    'Registration successful. Please check your email for the 6-digit verification code.',
    result
  );
});

const verifyEmail = asyncHandler(async (req, res) => {
  const result = await authService.verifyEmail(req.body);
  return sendSuccess(res, 200, 'Email verified successfully', result);
});

const resendVerification = asyncHandler(async (req, res) => {
  const result = await authService.resendVerification(req.body);
  return sendSuccess(res, 200, result.message, result);
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body);
  return sendSuccess(res, 200, 'Login successful', result);
});

const logout = asyncHandler(async (_req, res) => {
  return sendSuccess(res, 200, 'Logged out successfully');
});

const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, 200, 'Authenticated user fetched', {
    user: req.user.toPublicJSON(),
  });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.requestPasswordReset(req.body.email);
  return sendSuccess(res, 200, result.message, result);
});

const resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.resetPassword(req.body);
  return sendSuccess(res, 200, result.message);
});

const googleAuth = asyncHandler(async (req, res) => {
  const result = await authService.googleLogin(req.body.credential);
  return sendSuccess(res, 200, 'Google login successful', result);
});

module.exports = {
  register,
  verifyEmail,
  resendVerification,
  login,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
  googleAuth,
};
