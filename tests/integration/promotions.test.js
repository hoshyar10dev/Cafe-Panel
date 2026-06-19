// tests/integration/promotions.test.js - تست‌های یکپارچگی پروموشن‌ها
const request = require('supertest');
const { app } = require('../../src/index');
const pool = require('../../src/config/database');
const { testTokens, createAuthHeader } = require('../setup');

describe('Promotions Integration Tests', () => {
  let createdPromotionId;
  const testCode = 'TEST50';

  afterAll(async () => {
    if (createdPromotionId) {
      await pool.query('DELETE FROM promotion_usage WHERE promotion_id = $1', [createdPromotionId]);
      await pool.query('DELETE FROM promotions WHERE id = $1', [createdPromotionId]);
    }
    await pool.query('DELETE FROM promotions WHERE code = $1', [testCode]);
    await pool.end();
  });

  describe('POST /api/promotions', () => {
    test('باید پروموشن جدید ایجاد کند (ادمین)', async () => {
      const res = await request(app)
        .post('/api/promotions')
        .set(createAuthHeader(testTokens.admin))
        .send({
          code: testCode,
          description: 'تخفیف ۵۰ درصدی تست',
          discount_type: 'percentage',
          discount_value: 50,
          valid_until: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          min_order_amount: 20000,
          max_discount_amount: 50000,
        });

      expect(res.statusCode).toBe(201);
      expect(res.body).toHaveProperty('data');
      expect(res.body.data).toHaveProperty('code', testCode);
      createdPromotionId = res.body.data.id;
    });

    test('باید خطا بدهد برای کاربر غیر ادمین', async () => {
      const res = await request(app)
        .post('/api/promotions')
        .set(createAuthHeader(testTokens.customer))
        .send({
          code: 'INVALID',
          discount_type: 'percentage',
          discount_value: 10,
        });

      expect(res.statusCode).toBe(403);
    });
  });

  describe('GET /api/promotions', () => {
    test('باید لیست پروموشن‌ها را برگرداند', async () => {
      const res = await request(app)
        .get('/api/promotions')
        .set(createAuthHeader(testTokens.admin));

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('data');
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  describe('POST /api/promotions/validate', () => {
    test('باید کد تخفیف معتبر را تأیید کند', async () => {
      const res = await request(app)
        .post('/api/promotions/validate')
        .send({
          code: testCode,
          order_amount: 100000,
        });

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('valid', true);
      expect(res.body).toHaveProperty('discount_amount');
    });

    test('باید خطا بدهد برای کد نامعتبر', async () => {
      const res = await request(app)
        .post('/api/promotions/validate')
        .send({
          code: 'INVALIDCODE123',
          order_amount: 50000,
        });

      expect(res.statusCode).toBe(404);
    });
  });

  describe('PUT /api/promotions/:id', () => {
    test('باید پروموشن را ویرایش کند', async () => {
      const res = await request(app)
        .put(`/api/promotions/${createdPromotionId}`)
        .set(createAuthHeader(testTokens.admin))
        .send({
          description: 'تخفیف ویرایش شده',
          discount_value: 30,
        });

      expect(res.statusCode).toBe(200);
    });
  });

  describe('DELETE /api/promotions/:id', () => {
    test('باید پروموشن را حذف کند', async () => {
      const res = await request(app)
        .delete(`/api/promotions/${createdPromotionId}`)
        .set(createAuthHeader(testTokens.admin));

      expect(res.statusCode).toBe(200);
      createdPromotionId = null;
    });
  });
});