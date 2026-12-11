const bcrypt = require('bcryptjs');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const { ApiError } = require('../utils/apiResponse');
const {
  generateAccessToken,
  generateRandomToken,
  generateNumericOtp,
  hashToken,
  constantTimeEqual,
} = require('../utils/generateToken');
const {
  sendEmail,
  sendVerificationEmail,
  sendWelcomeEmail,
} = require('./email.service');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const getOtpConfig = () => ({
  expiryMinutes: Math.max(1, Number(process.env.OTP_EXPIRY_MINUTES) || 10),
  maxAttempts: Math.max(1, Number(process.env.OTP_MAX_ATTEMPTS) || 5),
  resendCooldownSeconds: Math.max(1, Number(process.env.OTP_RESEND_COOLDOWN_SECONDS) || 60),
  maxResends: Math.max(1, Number(process.env.OTP_MAX_RESENDS) || 5),
});

const registerUser = async ({ name, email, password }) => {
  const normalizedEmail = email.trim().toLowerCase();
  const { expiryMinutes, resendCooldownSeconds, maxResends } = getOtpConfig();

  const existing = await User.findOne({ email: normalizedEmail }).select(
    '+emailVerificationLastSentAt +emailVerificationResendCount'
  );

  if (existing && existing.isVerified) {
    throw new ApiError(409, 'An account with this email already exists. Please log in.');
  }

  const salt = await bcrypt.genSalt(12);
  const passwordHash = await bcrypt.hash(password, salt);
  const otp = generateNumericOtp();
  const otpHash = hashToken(otp);
  const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);

  let user;
  if (existing && !existing.isVerified) {
    const now = Date.now();
    if (existing.emailVerificationLastSentAt) {
      const elapsedSec = Math.floor((now - existing.emailVerificationLastSentAt.getTime()) / 1000);
      if (elapsedSec < resendCooldownSeconds) {
        const waitSec = resendCooldownSeconds - elapsedSec;
        throw new ApiError(
          429,
          `A verification code was recently sent. Please wait ${waitSec}s or verify your email.`
        );
      }
    }
    if ((existing.emailVerificationResendCount || 0) >= maxResends) {
      throw new ApiError(
        429,
        'Maximum verification email resends reached. Please try again later.'
      );
    }

    existing.name = name.trim();
    existing.passwordHash = passwordHash;
    existing.emailVerificationTokenHash = otpHash;
    existing.emailVerificationExpiresAt = expiresAt;
    existing.emailVerificationAttempts = 0;
    existing.emailVerificationResendCount = (existing.emailVerificationResendCount || 0) + 1;
    existing.emailVerificationLastSentAt = new Date();
    user = await existing.save();
  } else {
    user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      isVerified: false,
      emailVerificationTokenHash: otpHash,
      emailVerificationExpiresAt: expiresAt,
      emailVerificationAttempts: 0,
      emailVerificationResendCount: 0,
      emailVerificationLastSentAt: new Date(),
    });
  }

  await sendVerificationEmail({
    to: user.email,
    name: user.name,
    otp,
    expiryMinutes,
  });

  return {
    user: user.toPublicJSON(),
    requiresVerification: true,
    expiresInMinutes: expiryMinutes,
  };
};

const verifyEmail = async ({ email, otp }) => {
  const normalizedEmail = email.trim().toLowerCase();
  const { maxAttempts } = getOtpConfig();

  const user = await User.findOne({ email: normalizedEmail }).select(
    '+emailVerificationTokenHash +emailVerificationExpiresAt +emailVerificationAttempts'
  );

  if (!user) {
    throw new ApiError(400, 'Invalid or expired verification code');
  }

  if (user.isVerified) {
    throw new ApiError(400, 'Email is already verified. Please log in.');
  }

  if ((user.emailVerificationAttempts || 0) >= maxAttempts) {
    throw new ApiError(
      429,
      'Too many incorrect verification attempts. Please request a new verification code.'
    );
  }

  if (
    !user.emailVerificationTokenHash ||
    !user.emailVerificationExpiresAt ||
    user.emailVerificationExpiresAt <= new Date()
  ) {
    throw new ApiError(400, 'Verification code has expired. Please request a new one.');
  }

  const candidateHash = hashToken(otp.trim());
  const isValid = constantTimeEqual(candidateHash, user.emailVerificationTokenHash);

  if (!isValid) {
    const nextAttempts = (user.emailVerificationAttempts || 0) + 1;
    const updateOps = { $inc: { emailVerificationAttempts: 1 } };
    if (nextAttempts >= maxAttempts) {
      updateOps.$set = {
        emailVerificationTokenHash: null,
        emailVerificationExpiresAt: null,
      };
    }
    await User.updateOne({ _id: user._id }, updateOps);

    if (nextAttempts >= maxAttempts) {
      throw new ApiError(
        429,
        'Maximum verification attempts exceeded. Please request a new verification code.'
      );
    }
    throw new ApiError(400, 'Invalid verification code');
  }

  // Atomic activation prevents concurrent requests from activating twice with the same OTP
  const activatedUser = await User.findOneAndUpdate(
    {
      _id: user._id,
      isVerified: false,
      emailVerificationTokenHash: user.emailVerificationTokenHash,
    },
    {
      $set: {
        isVerified: true,
        emailVerificationTokenHash: null,
        emailVerificationExpiresAt: null,
        emailVerificationAttempts: 0,
        emailVerificationResendCount: 0,
        emailVerificationLastSentAt: null,
      },
    },
    { new: true }
  );

  if (!activatedUser) {
    throw new ApiError(400, 'Verification code has already been used');
  }

  // Welcome email failure must not reverse successful verification
  await sendWelcomeEmail({ to: activatedUser.email, name: activatedUser.name });

  const token = generateAccessToken(activatedUser._id);
  return { user: activatedUser.toPublicJSON(), token };
};

const resendVerification = async ({ email }) => {
  const normalizedEmail = email.trim().toLowerCase();
  const { expiryMinutes, resendCooldownSeconds, maxResends } = getOtpConfig();

  const user = await User.findOne({ email: normalizedEmail }).select(
    '+emailVerificationLastSentAt +emailVerificationResendCount'
  );

  if (!user) {
    return {
      message: 'If an unverified account exists for this email, a new verification code has been sent.',
    };
  }

  if (user.isVerified) {
    throw new ApiError(400, 'This email is already verified. Please log in.');
  }

  const now = Date.now();
  if (user.emailVerificationLastSentAt) {
    const elapsedSec = Math.floor((now - user.emailVerificationLastSentAt.getTime()) / 1000);
    if (elapsedSec < resendCooldownSeconds) {
      const waitSec = resendCooldownSeconds - elapsedSec;
      throw new ApiError(
        429,
        `Please wait ${waitSec} seconds before requesting another verification code.`
      );
    }
  }

  if ((user.emailVerificationResendCount || 0) >= maxResends) {
    throw new ApiError(
      429,
      'Maximum resend limit reached. Please contact support or try again later.'
    );
  }

  const otp = generateNumericOtp();
  user.emailVerificationTokenHash = hashToken(otp);
  user.emailVerificationExpiresAt = new Date(now + expiryMinutes * 60 * 1000);
  user.emailVerificationAttempts = 0;
  user.emailVerificationResendCount = (user.emailVerificationResendCount || 0) + 1;
  user.emailVerificationLastSentAt = new Date();
  await user.save();

  await sendVerificationEmail({
    to: user.email,
    name: user.name,
    otp,
    expiryMinutes,
  });

  return {
    message: 'A new verification code has been sent to your email.',
    cooldownSeconds: resendCooldownSeconds,
    expiresInMinutes: expiryMinutes,
  };
};

const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (!user.isVerified) {
    throw new ApiError(
      403,
      'Please verify your email address before logging in.',
      [{ code: 'EMAIL_NOT_VERIFIED', email: user.email }]
    );
  }

  const token = generateAccessToken(user._id);
  return { user: user.toPublicJSON(), token };
};

const requestPasswordReset = async (email) => {
  const user = await User.findOne({ email: email.trim().toLowerCase() });
  if (!user) {
    return { message: 'If an account exists with that email, a reset link has been sent.' };
  }

  const rawToken = generateRandomToken(32);
  user.resetPasswordTokenHash = hashToken(rawToken);
  user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
  await user.save();

  const clientUrl = process.env.FRONTEND_URL || process.env.CLIENT_URL || 'http://localhost:5173';
  const resetUrl = `${clientUrl}/reset-password?token=${rawToken}`;

  await sendEmail({
    to: user.email,
    subject: 'SplitWise+ Password Reset',
    text: `Reset your SplitWise+ password using this link (valid for 30 minutes): ${resetUrl}`,
    html: `<p>You requested a password reset for SplitWise+.</p><p><a href="${resetUrl}">Click here to reset your password</a> (valid for 30 minutes).</p>`,
  });

  return {
    message: 'If an account exists with that email, a reset link has been sent.',
    ...(process.env.NODE_ENV !== 'production' ? { devResetToken: rawToken } : {}),
  };
};

const resetPassword = async ({ token, password }) => {
  const tokenHash = hashToken(token);
  const user = await User.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+passwordHash +resetPasswordTokenHash +resetPasswordExpires');

  if (!user) {
    throw new ApiError(400, 'Invalid or expired password reset token');
  }

  const salt = await bcrypt.genSalt(12);
  user.passwordHash = await bcrypt.hash(password, salt);
  user.resetPasswordTokenHash = undefined;
  user.resetPasswordExpires = undefined;
  user.tokenVersion += 1;
  await user.save();

  return { message: 'Password has been reset successfully' };
};

const changePassword = async (userId, { currentPassword, newPassword }) => {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect');
  }

  const salt = await bcrypt.genSalt(12);
  user.passwordHash = await bcrypt.hash(newPassword, salt);
  user.tokenVersion += 1;
  await user.save();

  return { message: 'Password updated successfully' };
};

const googleLogin = async (credential) => {
  if (!credential) {
    throw new ApiError(400, 'Google credential is required');
  }
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    throw new ApiError(500, 'Google OAuth is not configured on the server');
  }

  const ticket = await googleClient.verifyIdToken({
    idToken: credential,
    audience: clientId,
  });

  const payload = ticket.getPayload();
  if (!payload || !payload.email) {
    throw new ApiError(401, 'Invalid Google token');
  }

  const email = payload.email.toLowerCase();
  let user = await User.findOne({ $or: [{ googleId: payload.sub }, { email }] });

  if (!user) {
    user = await User.create({
      name: payload.name || email.split('@')[0],
      email,
      googleId: payload.sub,
      authProvider: 'google',
      profileImage: payload.picture || '',
      isVerified: Boolean(payload.email_verified),
    });
  } else {
    let changed = false;
    if (!user.googleId) {
      user.googleId = payload.sub;
      changed = true;
    }
    if (!user.profileImage && payload.picture) {
      user.profileImage = payload.picture;
      changed = true;
    }
    if (payload.email_verified && !user.isVerified) {
      user.isVerified = true;
      changed = true;
    }
    if (changed) await user.save();
  }

  if (!user.isVerified) {
    throw new ApiError(403, 'Google account email is not verified');
  }

  const token = generateAccessToken(user._id);
  return { user: user.toPublicJSON(), token };
};

module.exports = {
  registerUser,
  verifyEmail,
  resendVerification,
  loginUser,
  requestPasswordReset,
  resetPassword,
  changePassword,
  googleLogin,
};
