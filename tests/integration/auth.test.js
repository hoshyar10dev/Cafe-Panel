// tests/integration/auth.test.js - تست‌های یکپارچگی احراز هویت
const request = require('supertest');
const { app } = require('../../src/index');
const pool = require('../../src/config/database');

describe('Auth Integration Tests', () => {
  const testEmail = 'test-integration@test.com';
  const testPassword = 'testpassword123';

  afterAll(async () => {
    // پاک کردن کاربر تستی
    await pool.query('DELETE FROM users WHERE email = $1', [testEmail]);
    await pool.end();
  });

  describe('POST /api/auth/register', () => {
    test('باید کاربر جدید را ثبت‌نام کند', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'تست کاربر',
          email: testEmail,
          password: testPassword,
        });

      expect(res.statusCode).toBe(201);
      expect(res.body).toHaveProperty('message');
      expect(res.body).toHaveProperty('user');
      expect(res.body.user).toHaveProperty('email', testEmail);
    });

    test('باید خطا بدهد برای ایمیل تکراری', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'تست کاربر 2',
          email: testEmail,
          password: testPassword,
        });

      expect(res.statusCode).toBe(400);
      expect(res.body).toHaveProperty('error');
    });

    test('باید خطا بدهد برای فیلدهای خالی', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: '',
          email: '',
          password: '',
        });

      expect(res.statusCode).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    test('باید با ایمیل و رمز درست لاگین کند', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: testEmail,
          password: testPassword,
        });

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('token');
    });

    test('باید خطا بدهد برای رمز اشتباه', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: testEmail,
          password: 'wrongpassword',
        });

      expect(res.statusCode).toBe(400);
    });

    test('باید خطا بدهد برای ایمیل ناموجود', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@test.com',
          password: testPassword,
        });

      expect(res.statusCode).toBe(400);
    });
  });
});