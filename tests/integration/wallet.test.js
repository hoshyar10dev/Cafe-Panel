// tests/integration/wallet.test.js - تست‌های یکپارچگی کیف پول
const request = require('supertest');
const { app } = require('../../src/index');
const pool = require('../../src/config/database');
const { testTokens, createAuthHeader } = require('../setup');

describe('Wallet Integration Tests', () => {
  const customerToken = testTokens.customer;

  afterAll(async () => {
    await pool.end();
  });

  describe('GET /api/wallet/my-wallet', () => {
    test('باید اطلاعات کیف پول را برگرداند', async () => {
      const res = await request(app)
        .get('/api/wallet/my-wallet')
        .set(createAuthHeader(customerToken));

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('data');
      expect(res.body.data).toHaveProperty('balance');
    });

    test('باید خطا بدهد بدون توکن', async () => {
      const res = await request(app)
        .get('/api/wallet/my-wallet');

      expect(res.statusCode).toBe(401);
    });
  });

  describe('POST /api/wallet/deposit', () => {
    test('باید شارژ کیف پول انجام شود', async () => {
      const res = await request(app)
        .post('/api/wallet/deposit')
        .set(createAuthHeader(customerToken))
        .send({
          amount: 50000,
          description: 'شارژ تستی',
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.data).toHaveProperty('balance');
    });

    test('باید خطا بدهد برای مبلغ نامعتبر', async () => {
      const res = await request(app)
        .post('/api/wallet/deposit')
        .set(createAuthHeader(customerToken))
        .send({
          amount: -1000,
        });

      expect(res.statusCode).toBe(400);
    });
  });

  describe('GET /api/wallet/transactions', () => {
    test('باید تراکنش‌ها را برگرداند', async () => {
      const res = await request(app)
        .get('/api/wallet/transactions?page=1&limit=10')
        .set(createAuthHeader(customerToken));

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('data');
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });
});