const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const {
  createPromotion,
  getAllPromotions,
  updatePromotion,
  deletePromotion,
  validatePromotion,
  getPromotionStats,
} = require('../controllers/promotionController');

// Public route - validate promotion code
router.post('/validate', validatePromotion);

// Admin only routes
router.post('/', authenticateToken, authorizeRoles('admin'), createPromotion);
router.get('/', authenticateToken, authorizeRoles('admin'), getAllPromotions);
router.put('/:id', authenticateToken, authorizeRoles('admin'), updatePromotion);
router.delete('/:id', authenticateToken, authorizeRoles('admin'), deletePromotion);
router.get('/stats', authenticateToken, authorizeRoles('admin'), getPromotionStats);

module.exports = router;