const express = require('express');
const rateLimit = require('express-rate-limit');
const authController = require('../controllers/auth.controller');
const { protect } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const {
  registerValidator,
  verifyEmailValidator,
  resendVerificationValidator,
  loginValidator,
  forgotPasswordValidator,
  resetPasswordValidator,
} = require('../validators/auth.validator');

const router = express.Router();

const createAuthLimiter = (maxRequests, windowMinutes = 15) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    max: process.env.NODE_ENV === 'test' ? 10000 : maxRequests,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Too many authentication attempts. Please try again later.',
    },
  });

const registerLimiter = createAuthLimiter(20, 15);
const verifyLimiter = createAuthLimiter(25, 15);
const resendLimiter = createAuthLimiter(15, 15);
const loginLimiter = createAuthLimiter(30, 15);

router.post('/register', registerLimiter, registerValidator, validate, authController.register);
router.post('/verify-email', verifyLimiter, verifyEmailValidator, validate, authController.verifyEmail);
router.post(
  '/resend-verification',
  resendLimiter,
  resendVerificationValidator,
  validate,
  authController.resendVerification
);
router.post('/login', loginLimiter, loginValidator, validate, authController.login);
router.post('/google', loginLimiter, authController.googleAuth);
router.post('/logout', protect, authController.logout);
router.get('/me', protect, authController.getMe);
router.post('/forgot-password', forgotPasswordValidator, validate, authController.forgotPassword);
router.post('/reset-password', resetPasswordValidator, validate, authController.resetPassword);

module.exports = router;
