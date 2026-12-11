const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');

process.env.JWT_SECRET = 'test_jwt_secret_for_integration_tests_32chars';
process.env.NODE_ENV = 'test';
process.env.OTP_RESEND_COOLDOWN_SECONDS = '0';

const mockSentOtps = new Map();
jest.mock('../services/email.service', () => ({
  sendEmail: jest.fn(async () => ({ delivered: true })),
  sendVerificationEmail: jest.fn(async ({ to, otp }) => {
    mockSentOtps.set(to.toLowerCase(), otp);
    return { delivered: true };
  }),
  sendWelcomeEmail: jest.fn(async () => ({ delivered: true })),
  sendGroupInvitationEmail: jest.fn(async () => ({ delivered: true })),
  isSmtpConfigured: () => true,
}));

const app = require('../app');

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

describe('SplitWise+ End-to-End Integration & Authorization Tests', () => {
  let rahulToken;
  let rahulId;
  let priyaToken;
  let priyaId;
  let outsiderToken;
  let groupId;
  let expenseId;
  let settlementId;
  let inviteToken;

  test('1. Registers users, verifies via OTP, and rejects duplicate verified email', async () => {
    const reg1 = await request(app).post('/api/auth/register').send({
      name: 'Rahul Sharma',
      email: 'rahul@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    expect(reg1.status).toBe(201);
    expect(reg1.body.data.token).toBeUndefined();
    expect(reg1.body.data.requiresVerification).toBe(true);

    const res1 = await request(app).post('/api/auth/verify-email').send({
      email: 'rahul@example.com',
      otp: mockSentOtps.get('rahul@example.com'),
    });
    expect(res1.status).toBe(200);
    expect(res1.body.data.token).toBeDefined();
    rahulToken = res1.body.data.token;
    rahulId = res1.body.data.user._id;

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Rahul Dup',
      email: 'rahul@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    expect(dup.status).toBe(409);

    await request(app).post('/api/auth/register').send({
      name: 'Priya Patel',
      email: 'priya@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    const res2 = await request(app).post('/api/auth/verify-email').send({
      email: 'priya@example.com',
      otp: mockSentOtps.get('priya@example.com'),
    });
    expect(res2.status).toBe(200);
    priyaToken = res2.body.data.token;
    priyaId = res2.body.data.user._id;

    await request(app).post('/api/auth/register').send({
      name: 'Outsider User',
      email: 'outsider@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    const res3 = await request(app).post('/api/auth/verify-email').send({
      email: 'outsider@example.com',
      otp: mockSentOtps.get('outsider@example.com'),
    });
    expect(res3.status).toBe(200);
    outsiderToken = res3.body.data.token;
  });

  test('2. Protects private routes and logs in with valid credentials', async () => {
    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.status).toBe(401);

    const login = await request(app).post('/api/auth/login').send({
      email: 'rahul@example.com',
      password: 'Password123',
    });
    expect(login.status).toBe(200);
    expect(login.body.data.user.email).toBe('rahul@example.com');
  });

  test('3. Creates group, sends invitation, and accepts invitation', async () => {
    const grpRes = await request(app)
      .post('/api/groups')
      .set('Authorization', `Bearer ${rahulToken}`)
      .send({
        name: 'Goa Trip',
        description: 'Weekend trip expenses',
        category: 'Travel',
      });
    expect(grpRes.status).toBe(201);
    groupId = grpRes.body.data.group._id;

    const invRes = await request(app)
      .post('/api/invitations')
      .set('Authorization', `Bearer ${rahulToken}`)
      .send({ groupId, invitedEmail: 'priya@example.com' });
    expect(invRes.status).toBe(201);
    expect(invRes.body.data.qrCode).toMatch(/^data:image\/png;base64,/);
    inviteToken = invRes.body.data.inviteToken;

    const acceptRes = await request(app)
      .post(`/api/invitations/${inviteToken}/accept`)
      .set('Authorization', `Bearer ${priyaToken}`);
    expect(acceptRes.status).toBe(200);
  });

  test('4. Blocks unauthorized user from accessing group', async () => {
    const res = await request(app)
      .get(`/api/groups/${groupId}`)
      .set('Authorization', `Bearer ${outsiderToken}`);
    expect(res.status).toBe(403);
  });

  test('5. Creates expense with equal split and verifies balances', async () => {
    const expRes = await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${rahulToken}`)
      .send({
        groupId,
        title: 'Dinner at Beach Shack',
        totalAmountPaise: 100001, // ₹1000.01 -> tests 1 paise remainder
        paidBy: rahulId,
        splitType: 'equal',
        category: 'Restaurants',
        participants: [{ userId: rahulId }, { userId: priyaId }],
      });

    expect(expRes.status).toBe(201);
    expenseId = expRes.body.data.expense._id;
    const parts = expRes.body.data.expense.participants;
    expect(parts[0].shareAmountPaise + parts[1].shareAmountPaise).toBe(100001);

    const balRes = await request(app)
      .get(`/api/groups/${groupId}/balances`)
      .set('Authorization', `Bearer ${priyaToken}`);
    expect(balRes.status).toBe(200);
    const priyaBal = balRes.body.data.balances.find((b) => b.userId === priyaId);
    expect(priyaBal.netBalancePaise).toBe(-50000);
  });

  test('6. Updates expense and recalculates balances', async () => {
    const updRes = await request(app)
      .put(`/api/expenses/${expenseId}`)
      .set('Authorization', `Bearer ${rahulToken}`)
      .send({
        totalAmountPaise: 120000,
        splitType: 'equal',
        participants: [{ userId: rahulId }, { userId: priyaId }],
      });
    expect(updRes.status).toBe(200);

    const balRes = await request(app)
      .get(`/api/groups/${groupId}/balances`)
      .set('Authorization', `Bearer ${rahulToken}`);
    const priyaBal = balRes.body.data.balances.find((b) => b.userId === priyaId);
    expect(priyaBal.netBalancePaise).toBe(-60000);
  });

  test('7. Records partial settlement, blocks overpayment, and supports reversal', async () => {
    // Attempt overpayment -> should fail
    const overRes = await request(app)
      .post('/api/settlements')
      .set('Authorization', `Bearer ${priyaToken}`)
      .send({
        groupId,
        paidBy: priyaId,
        paidTo: rahulId,
        amountPaise: 70000,
      });
    expect(overRes.status).toBe(400);

    // Partial settlement ₹400
    const setRes = await request(app)
      .post('/api/settlements')
      .set('Authorization', `Bearer ${priyaToken}`)
      .send({
        groupId,
        paidBy: priyaId,
        paidTo: rahulId,
        amountPaise: 40000,
        notes: 'Partial UPI payment',
        idempotencyKey: 'key-123',
      });
    expect(setRes.status).toBe(201);
    settlementId = setRes.body.data.settlement._id;

    // Duplicate idempotencyKey returns same settlement without double-counting
    const dupSet = await request(app)
      .post('/api/settlements')
      .set('Authorization', `Bearer ${priyaToken}`)
      .send({
        groupId,
        paidBy: priyaId,
        paidTo: rahulId,
        amountPaise: 40000,
        idempotencyKey: 'key-123',
      });
    expect(dupSet.body.data.settlement._id).toBe(settlementId);

    // Check remaining balance (-₹200)
    const balRes = await request(app)
      .get(`/api/groups/${groupId}/balances`)
      .set('Authorization', `Bearer ${priyaToken}`);
    const priyaBal = balRes.body.data.balances.find((b) => b.userId === priyaId);
    expect(priyaBal.netBalancePaise).toBe(-20000);

    // Reverse settlement
    const revRes = await request(app)
      .post(`/api/settlements/${settlementId}/reverse`)
      .set('Authorization', `Bearer ${priyaToken}`)
      .send({ reason: 'Entered wrong amount' });
    expect(revRes.status).toBe(200);
    expect(revRes.body.data.settlement.status).toBe('reversed');

    // Balance restored to -₹600
    const balAfterRev = await request(app)
      .get(`/api/groups/${groupId}/balances`)
      .set('Authorization', `Bearer ${priyaToken}`);
    const priyaBalAfter = balAfterRev.body.data.balances.find((b) => b.userId === priyaId);
    expect(priyaBalAfter.netBalancePaise).toBe(-60000);
  });

  test('8. Fetches dashboard analytics & notifications', async () => {
    const dashRes = await request(app)
      .get('/api/analytics/dashboard')
      .set('Authorization', `Bearer ${priyaToken}`);
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.summary.totalOwedPaise).toBe(60000);
    expect(dashRes.body.data.summary.activeGroupsCount).toBe(1);

    const notifRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${priyaToken}`);
    expect(notifRes.status).toBe(200);
    expect(notifRes.body.data.notifications.length).toBeGreaterThan(0);
  });
});
