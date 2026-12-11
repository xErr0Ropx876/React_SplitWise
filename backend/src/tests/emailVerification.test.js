const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test_jwt_secret_for_otp_tests_32chars';
process.env.NODE_ENV = 'test';
process.env.OTP_EXPIRY_MINUTES = '10';
process.env.OTP_MAX_ATTEMPTS = '5';
process.env.OTP_RESEND_COOLDOWN_SECONDS = '60';
process.env.OTP_MAX_RESENDS = '5';

const mockSentOtps = new Map();
let mockSimulateSmtpFailure = false;
const mockWelcomeEmails = [];

jest.mock('../services/email.service', () => {
  const { ApiError } = require('../utils/apiResponse');
  return {
    sendEmail: jest.fn(async () => ({ delivered: true })),
    sendVerificationEmail: jest.fn(async ({ to, otp }) => {
      if (mockSimulateSmtpFailure) {
        throw new ApiError(502, 'Failed to send verification email.');
      }
      mockSentOtps.set(to.toLowerCase(), otp);
      return { delivered: true };
    }),
    sendWelcomeEmail: jest.fn(async ({ to, name }) => {
      mockWelcomeEmails.push({ to, name });
      return { delivered: true };
    }),
    sendGroupInvitationEmail: jest.fn(async () => ({ delivered: true })),
    isSmtpConfigured: () => true,
  };
});

const app = require('../app');
const User = require('../models/User');
const socketAuthMiddleware = require('../sockets/socketAuth');

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  mockSimulateSmtpFailure = false;
  mockSentOtps.clear();
  mockWelcomeEmails.length = 0;
  await User.deleteMany({});
});

describe('Email Verification (6-Digit OTP) Security & Workflow Tests', () => {
  test('Registration validates email & password strength and does not issue JWT', async () => {
    const badEmail = await request(app).post('/api/auth/register').send({
      name: 'User',
      email: 'not-an-email',
      password: 'Password123',
    });
    expect(badEmail.status).toBe(400);

    const weakPwd = await request(app).post('/api/auth/register').send({
      name: 'User',
      email: 'user@example.com',
      password: 'weak',
    });
    expect(weakPwd.status).toBe(400);

    const ok = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: '  Alice@Example.com ',
      password: 'Password123',
    });
    expect(ok.status).toBe(201);
    expect(ok.body.data.token).toBeUndefined();
    expect(ok.body.data.requiresVerification).toBe(true);
    expect(ok.body.data.user.email).toBe('alice@example.com');
    expect(ok.body.data.user.isVerified).toBe(false);
    // Internal OTP hash & fields must never be exposed
    expect(ok.body.data.user.emailVerificationTokenHash).toBeUndefined();
    expect(mockSentOtps.get('alice@example.com')).toMatch(/^\d{6}$/);
  });

  test('SMTP delivery failure returns error and does not fake success', async () => {
    mockSimulateSmtpFailure = true;
    const res = await request(app).post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'Password123',
    });
    expect(res.status).toBe(502);
    expect(res.body.success).toBe(false);
  });

  test('Unverified user cannot log in, access protected APIs, or connect Socket.IO', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Charlie',
      email: 'charlie@example.com',
      password: 'Password123',
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'charlie@example.com',
      password: 'Password123',
    });
    expect(loginRes.status).toBe(403);
    expect(loginRes.body.errors?.[0]?.code).toBe('EMAIL_NOT_VERIFIED');

    // Even with a forged/pre-issued JWT, middleware & socketAuth block unverified users
    const user = await User.findOne({ email: 'charlie@example.com' });
    const forgedToken = jwt.sign({ id: user._id }, process.env.JWT_SECRET);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${forgedToken}`);
    expect(meRes.status).toBe(403);

    await new Promise((resolve) => {
      const fakeSocket = { handshake: { auth: { token: forgedToken }, headers: {} } };
      socketAuthMiddleware(fakeSocket, (err) => {
        expect(err).toBeInstanceOf(Error);
        expect(err.message).toMatch(/not verified/i);
        resolve();
      });
    });
  });

  test('Correct OTP activates account, sends welcome email, issues JWT, and prevents reuse', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Dana',
      email: 'dana@example.com',
      password: 'Password123',
    });
    const otp = mockSentOtps.get('dana@example.com');

    // Concurrent verification requests: only one succeeds
    const [r1, r2] = await Promise.all([
      request(app).post('/api/auth/verify-email').send({ email: 'dana@example.com', otp }),
      request(app).post('/api/auth/verify-email').send({ email: 'dana@example.com', otp }),
    ]);

    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([200, 400]);

    const successRes = r1.status === 200 ? r1 : r2;
    expect(successRes.body.data.token).toBeDefined();
    expect(successRes.body.data.user.isVerified).toBe(true);
    expect(mockWelcomeEmails).toHaveLength(1);

    // Verified user can now log in
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'dana@example.com',
      password: 'Password123',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.token).toBeDefined();
  });

  test('Rejects expired OTP and enforces max 5 incorrect attempts', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Eve',
      email: 'eve@example.com',
      password: 'Password123',
    });
    const otp = mockSentOtps.get('eve@example.com');
    const wrongOtp = otp === '000000' ? '111111' : '000000';

    for (let i = 0; i < 4; i += 1) {
      const bad = await request(app)
        .post('/api/auth/verify-email')
        .send({ email: 'eve@example.com', otp: wrongOtp });
      expect(bad.status).toBe(400);
    }

    // 5th wrong attempt invalidates OTP and returns 429
    const fifth = await request(app)
      .post('/api/auth/verify-email')
      .send({ email: 'eve@example.com', otp: wrongOtp });
    expect(fifth.status).toBe(429);

    // Expired OTP check
    await User.updateOne(
      { email: 'eve@example.com' },
      {
        emailVerificationAttempts: 0,
        emailVerificationTokenHash: 'dummy',
        emailVerificationExpiresAt: new Date(Date.now() - 1000),
      }
    );
    const expRes = await request(app)
      .post('/api/auth/verify-email')
      .send({ email: 'eve@example.com', otp });
    expect(expRes.status).toBe(400);
    expect(expRes.body.message).toMatch(/expired/i);
  });

  test('Resend enforces cooldown, invalidates old OTP, and enforces max resend limit', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Frank',
      email: 'frank@example.com',
      password: 'Password123',
    });
    const firstOtp = mockSentOtps.get('frank@example.com');

    // Immediate resend blocked by 60s cooldown
    const tooSoon = await request(app)
      .post('/api/auth/resend-verification')
      .send({ email: 'frank@example.com' });
    expect(tooSoon.status).toBe(429);

    // Backdate lastSentAt to bypass cooldown and resend
    await User.updateOne(
      { email: 'frank@example.com' },
      { emailVerificationLastSentAt: new Date(Date.now() - 120 * 1000) }
    );

    const resendOk = await request(app)
      .post('/api/auth/resend-verification')
      .send({ email: 'frank@example.com' });
    expect(resendOk.status).toBe(200);
    const secondOtp = mockSentOtps.get('frank@example.com');
    expect(secondOtp).toMatch(/^\d{6}$/);

    // Old OTP is invalid if different from new OTP
    if (firstOtp !== secondOtp) {
      const oldRes = await request(app)
        .post('/api/auth/verify-email')
        .send({ email: 'frank@example.com', otp: firstOtp });
      expect(oldRes.status).toBe(400);
    }

    // Max resends exceeded
    await User.updateOne(
      { email: 'frank@example.com' },
      {
        emailVerificationResendCount: 5,
        emailVerificationLastSentAt: new Date(Date.now() - 120 * 1000),
      }
    );
    const maxRes = await request(app)
      .post('/api/auth/resend-verification')
      .send({ email: 'frank@example.com' });
    expect(maxRes.status).toBe(429);
  });
});
