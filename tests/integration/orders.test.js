// tests/integration/orders.test.js - تست‌های یکپارچگی سفارشات
const request = require('supertest');
const { app } = require('../../src/index');
const pool = require('../../src/config/database');
const { testTokens, createAuthHeader } = require('../setup');

describe('Orders Integration Tests', () => {
  let createdOrderId;
  let testProductId;

  beforeAll(async () => {
    const productRes = await pool.query(
      'INSERT INTO products (title, price, category) VALUES ($1, $2, $3) RETURNING id',
      ['تست محصول', 35000, 'hot']
    );
    testProductId = productRes.rows[0].id;
  });

  describe('POST /api/orders', () => {
    test('باید سفارش جدید ثبت کند (مشتری)', async () => {
      const res = await request(app)
        .post('/api/orders')
        .set(createAuthHeader(testTokens.customer))
        .send({
          items: [
            { product_id: testProductId, quantity: 2 },
          ],
          table_number: 5,
        });

      expect(res.statusCode).toBe(201);
      expect(res.body).toHaveProperty('data');
      expect(res.body.data).toHaveProperty('status', 'pending');
      createdOrderId = res.body.data.id;
    });

    test('باید خطا بدهد بدون آیتم', async () => {
      const res = await request(app)
        .post('/api/orders')
        .set(createAuthHeader(testTokens.customer))
        .send({ items: [], table_number: 1 });

      expect(res.statusCode).toBe(400);
    });

    test('باید خطا بدهد بدون توکن', async () => {
      const res = await request(app)
        .post('/api/orders')
        .send({
          items: [{ product_id: testProductId, quantity: 1 }],
          table_number: 1,
        });

      expect(res.statusCode).toBe(401);
    });
  });

  describe('GET /api/orders', () => {
    test('باید لیست سفارشات را برگرداند', async () => {
      const res = await request(app)
        .get('/api/orders')
        .set(createAuthHeader(testTokens.admin));

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('data');
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  describe('PATCH /api/orders/:id/status', () => {
    test('باید وضعیت سفارش را تغییر دهد', async () => {
      const res = await request(app)
        .patch(`/api/orders/${createdOrderId}/status`)
        .set(createAuthHeader(testTokens.admin))
        .send({ status: 'preparing' });

      expect(res.statusCode).toBe(200);
    });

    test('باید خطا بدهد برای وضعیت نامعتبر', async () => {
      const res = await request(app)
        .patch(`/api/orders/${createdOrderId}/status`)
        .set(createAuthHeader(testTokens.admin))
        .send({ status: 'invalid_status' });

      expect(res.statusCode).toBe(400);
    });
  });

  // پاک کردن
  afterAll(async () => {
    if (createdOrderId) {
      await pool.query('DELETE FROM order_items WHERE order_id = $1', [createdOrderId]);
    }
    await pool.query('DELETE FROM orders WHERE id = $1', [createdOrderId]);
    await pool.query('DELETE FROM products WHERE id = $1', [testProductId]);
    await pool.end();
  });
});