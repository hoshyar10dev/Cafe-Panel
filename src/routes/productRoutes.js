const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const upload = require('../middleware/upload');
const processImage = require('../middleware/imageProcessor');
const {
  getAllProducts,
  createProduct,
  updateProduct,
  deleteProduct
} = require('../controllers/productController');

// Public route to get all products (uses Cache-Aside)
router.get('/', getAllProducts);

// Protected routes for creating, updating, and deleting products
// Only users with 'admin' role can create products (as per instructions.md)
router.post('/', authenticateToken, authorizeRoles('admin'), upload.single('image'), processImage, createProduct);
router.put('/:id', authenticateToken, authorizeRoles('admin'), upload.single('image'), processImage, updateProduct);
router.delete('/:id', authenticateToken, authorizeRoles('admin'), deleteProduct);

module.exports = router;
