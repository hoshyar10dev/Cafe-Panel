const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const baristaController = require('../controllers/baristaController');

// دریافت تنظیمات باریستا (همه نقش‌های احراز هویت شده)
router.get('/settings', authenticateToken, baristaController.getSettings);

// تغییر تنظیمات باریستا (فقط باریستا)
router.put('/settings', authenticateToken, baristaController.updateSettings);

// دریافت لاگ تغییرات وضعیت یک سفارش
router.get('/order-logs/:orderId', authenticateToken, baristaController.getOrderStatusLogs);

module.exports = router;