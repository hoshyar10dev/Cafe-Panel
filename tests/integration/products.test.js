// tests/integration/products.test.js - تست‌های یکپارچگی محصولات
const request = require('supertest');
const { app } = require('../../src/index');
const pool = require('../../src/config/database');
const { testTokens, createAuthHeader } = require('../setup');

describe('Products Integration Tests', () => {
  let createdProductId;

  afterAll(async () => {
    if (createdProductId) {
      await pool.query('DELETE FROM products WHERE id = $1', [createdProductId]);
    }
    await pool.end();
  });

  const testProduct = {
    title: 'قهوه تست',
    description: 'قهوه مخصوص تست',
    price: 45000,
    category: 'hot',
  };

  describe('GET /api/products', () => {
    test('باید لیست محصولات را برگرداند', async () => {
      const res = await request(app)
        .get('/api/products');

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('data');
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  describe('POST /api/products', () => {
    test('باید محصول جدید ایجاد کند (ادمین)', async () => {
      const res = await request(app)
        .post('/api/products')
        .set(createAuthHeader(testTokens.admin))
        .send(testProduct);

      expect(res.statusCode).toBe(201);
      expect(res.body).toHaveProperty('data');
      expect(res.body.data).toHaveProperty('title', testProduct.title);
      createdProductId = res.body.data.id;
    });

    test('باید خطا بدهد برای کاربر عادی', async () => {
      const res = await request(app)
        .post('/api/products')
        .set(createAuthHeader(testTokens.customer))
        .send(testProduct);

      expect(res.statusCode).toBe(403);
    });

    test('باید خطا بدهد برای فیلدهای خالی', async () => {
      const res = await request(app)
        .post('/api/products')
        .set(createAuthHeader(testTokens.admin))
        .send({ title: '', price: -1 });

      expect(res.statusCode).toBe(400);
    });
  });

  describe('GET /api/products/:id', () => {
    test('باید محصول خاص را برگرداند', async () => {
      const res = await request(app)
        .get(`/api/products/${createdProductId}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.data).toHaveProperty('title', testProduct.title);
    });

    test('باید خطا بدهد برای محصول ناموجود', async () => {
      const res = await request(app)
        .get('/api/products/99999');

      expect(res.statusCode).toBe(404);
    });
  });

  describe('PUT /api/products/:id', () => {
    test('باید محصول را ویرایش کند', async () => {
      const res = await request(app)
        .put(`/api/products/${createdProductId}`)
        .set(createAuthHeader(testTokens.admin))
        .send({ title: 'قهوه ویرایش شده', price: 55000 });

      expect(res.statusCode).toBe(200);
      expect(res.body.data).toHaveProperty('title', 'قهوه ویرایش شده');
    });
  });

  describe('DELETE /api/products/:id', () => {
    test('باید محصول را حذف کند (ادمین)', async () => {
      const res = await request(app)
        .delete(`/api/products/${createdProductId}`)
        .set(createAuthHeader(testTokens.admin));

      expect(res.statusCode).toBe(200);
      createdProductId = null;
    });
  });
});