const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const reportController = require('../controllers/reportController');

// همه مسیرهای گزارشات نیاز به احراز هویت دارند
router.use(authenticateToken);

// آمار فروش کلی
router.get('/sales', authorizeRoles('admin', 'manager'), reportController.getSalesSummary);

// فروش روزانه
router.get('/sales/daily', authorizeRoles('admin', 'manager'), reportController.getDailySales);

// فروش ماهانه
router.get('/sales/monthly', authorizeRoles('admin', 'manager'), reportController.getMonthlySales);

// فروش سالانه
router.get('/sales/yearly', authorizeRoles('admin', 'manager'), reportController.getYearlySales);

// پرفروش‌ترین محصولات
router.get('/products', authorizeRoles('admin', 'manager'), reportController.getTopProducts);

// فروش بر اساس دسته‌بندی
router.get('/categories', authorizeRoles('admin', 'manager'), reportController.getSalesByCategory);

// آمار سفارشات بر اساس وضعیت
router.get('/status', authorizeRoles('admin', 'manager', 'barista', 'waiter'), reportController.getOrdersByStatus);

module.exports = router;