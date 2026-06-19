// tests/setup.js - تنظیمات مشترک برای تمام تست‌ها
const jwt = require('jsonwebtoken');

// توکن‌های تست برای نقش‌های مختلف
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key';

const createTestToken = (payload) => {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' });
};

const testTokens = {
  admin: createTestToken({ id: 40, email: 'admin@cafe.com', role: 'admin', name: 'ادمین' }),
  barista: createTestToken({ id: 41, email: 'barista@cafe.com', role: 'barista', name: 'باریستا' }),
  waiter: createTestToken({ id: 42, email: 'waiter@cafe.com', role: 'waiter', name: 'ویتر' }),
  customer: createTestToken({ id: 43, email: 'customer@cafe.com', role: 'customer', name: 'مشتری' }),
};

const createAuthHeader = (token) => ({
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
});

module.exports = {
  testTokens,
  createAuthHeader,
  JWT_SECRET,
  createTestToken,
};