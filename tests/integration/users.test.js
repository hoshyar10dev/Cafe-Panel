// tests/integration/users.test.js - تست‌های یکپارچگی کاربران
const request = require('supertest');
const { app } = require('../../src/index');
const pool = require('../../src/config/database');
const { testTokens, createAuthHeader } = require('../setup');

describe('Users Integration Tests', () => {
  let createdUserId;
  const testEmail = 'test-user-crud@test.com';

  afterAll(async () => {
    // پاک کردن کاربر تستی
    if (createdUserId) {
      await pool.query('DELETE FROM wallet_transactions WHERE wallet_id IN (SELECT id FROM customer_wallets WHERE customer_id = $1)', [createdUserId]);
      await pool.query('DELETE FROM customer_wallets WHERE customer_id = $1', [createdUserId]);
      await pool.query('DELETE FROM users WHERE id = $1', [createdUserId]);
    }
    await pool.query('DELETE FROM users WHERE email = $1', [testEmail]);
    await pool.end();
  });

  describe('GET /api/users', () => {
    test('باید لیست کاربران را برگرداند (فقط ادمین)', async () => {
      const res = await request(app)
        .get('/api/users')
        .set(createAuthHeader(testTokens.admin));

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('data');
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    test('باید خطا بدهد برای کاربر غیر ادمین', async () => {
      const res = await request(app)
        .get('/api/users')
        .set(createAuthHeader(testTokens.customer));

      expect(res.statusCode).toBe(403);
    });

    test('باید خطا بدهد بدون توکن', async () => {
      const res = await request(app)
        .get('/api/users');

      expect(res.statusCode).toBe(401);
    });
  });

  describe('POST /api/users', () => {
    test('باید کاربر جدید ایجاد کند (ادمین)', async () => {
      const res = await request(app)
        .post('/api/users')
        .set(createAuthHeader(testTokens.admin))
        .send({
          name: 'کاربر تست CRUD',
          email: testEmail,
          password: 'testpassword123',
          role: 'customer',
        });

      expect(res.statusCode).toBe(201);
      expect(res.body).toHaveProperty('data');
      expect(res.body.data).toHaveProperty('email', testEmail);
      createdUserId = res.body.data.id;
    });

    test('باید خطا بدهد برای ایمیل تکراری', async () => {
      const res = await request(app)
        .post('/api/users')
        .set(createAuthHeader(testTokens.admin))
        .send({
          name: 'کاربر تست 2',
          email: testEmail,
          password: 'testpassword123',
          role: 'customer',
        });

      expect(res.statusCode).toBe(400);
    });
  });

  describe('PUT /api/users/:id', () => {
    test('باید کاربر را ویرایش کند', async () => {
      const res = await request(app)
        .put(`/api/users/${createdUserId}`)
        .set(createAuthHeader(testTokens.admin))
        .send({
          name: 'کاربر ویرایش شده',
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.data).toHaveProperty('name', 'کاربر ویرایش شده');
    });
  });

  describe('DELETE /api/users/:id', () => {
    test('باید کاربر را حذف کند (ادمین)', async () => {
      const res = await request(app)
        .delete(`/api/users/${createdUserId}`)
        .set(createAuthHeader(testTokens.admin));

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('message');
      createdUserId = null; // جلوگیری از حذف مجدد در afterAll
    });

    test('باید خطا بدهد برای حذف خود', async () => {
      const res = await request(app)
        .delete(`/api/users/40`)
        .set(createAuthHeader(testTokens.admin));

      expect(res.statusCode).toBe(400);
    });
  });
});