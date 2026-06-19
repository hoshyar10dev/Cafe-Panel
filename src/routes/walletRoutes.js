const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const {
  getWallet,
  depositToWallet,
  payWithWallet,
  getTransactionHistory,
  adminAdjustWallet,
  getAllWallets,
} = require('../controllers/walletController');

// Customer routes
router.get('/my-wallet', authenticateToken, authorizeRoles('customer', 'admin'), getWallet);
router.post('/deposit', authenticateToken, authorizeRoles('customer'), depositToWallet);
router.post('/pay', authenticateToken, authorizeRoles('customer'), payWithWallet);
router.get('/transactions', authenticateToken, authorizeRoles('customer', 'admin'), getTransactionHistory);

// Admin routes
router.post('/admin/adjust', authenticateToken, authorizeRoles('admin'), adminAdjustWallet);
router.get('/admin/all', authenticateToken, authorizeRoles('admin'), getAllWallets);

module.exports = router;