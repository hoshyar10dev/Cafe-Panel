// tests/unit/middleware/auth.test.js - تست‌های واحد برای middleware احراز هویت
const { authenticateToken, authorizeRoles, JWT_SECRET } = require('../../../src/middleware/auth');
const jwt = require('jsonwebtoken');

describe('Auth Middleware', () => {
  let req, res, next;

  beforeEach(() => {
    req = { headers: {} };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    next = jest.fn();
  });

  describe('authenticateToken', () => {
    test('باید خطای 401 بدهد وقتی توکن وجود ندارد', () => {
      authenticateToken(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Access denied. No token provided.',
      });
      expect(next).not.toHaveBeenCalled();
    });

    test('باید خطای 403 بدهد وقتی توکن نامعتبر است', () => {
      req.headers.authorization = 'Bearer invalid-token';

      authenticateToken(req, res, next);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Invalid or expired token.',
      });
      expect(next).not.toHaveBeenCalled();
    });

    test('باید توکن معتبر را تأیید کند و req.user را تنظیم کند', () => {
      const userPayload = { id: 1, email: 'test@test.com', role: 'admin' };
      const validToken = jwt.sign(userPayload, JWT_SECRET);
      req.headers.authorization = `Bearer ${validToken}`;

      authenticateToken(req, res, next);

      // توکن به صورت async verify می‌شود، پس باید صبر کنیم
      return new Promise((resolve) => {
        setTimeout(() => {
          expect(next).toHaveBeenCalled();
          expect(req.user).toEqual(expect.objectContaining(userPayload));
          resolve();
        }, 100);
      });
    });
  });

  describe('authorizeRoles', () => {
    test('باید خطای 401 بدهد وقتی req.user وجود ندارد', () => {
      const middleware = authorizeRoles('admin');
      middleware(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Access denied. No role information.',
      });
      expect(next).not.toHaveBeenCalled();
    });

    test('باید خطای 403 بدهد وقتی نقش کاربر مجاز نیست', () => {
      req.user = { id: 1, role: 'customer' };
      const middleware = authorizeRoles('admin', 'barista');
      middleware(req, res, next);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Forbidden. You do not have the required permissions.',
      });
      expect(next).not.toHaveBeenCalled();
    });

    test('باید اجازه دسترسی بدهد وقتی نقش کاربر مجاز است', () => {
      req.user = { id: 1, role: 'admin' };
      const middleware = authorizeRoles('admin', 'barista');
      middleware(req, res, next);

      expect(next).toHaveBeenCalled();
      expect(res.status).not.toHaveBeenCalled();
    });

    test('باید اجازه دسترسی بدهد وقتی یکی از نقش‌های مجاز مطابقت دارد', () => {
      req.user = { id: 1, role: 'barista' };
      const middleware = authorizeRoles('admin', 'barista', 'waiter');
      middleware(req, res, next);

      expect(next).toHaveBeenCalled();
    });
  });
});