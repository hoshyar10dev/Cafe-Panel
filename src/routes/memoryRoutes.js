const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { createMemory, getMemories, deleteMemory } = require('../controllers/memoryController');

// فقط مشتریان ثبت‌نام شده می‌توانند به این مسیرها دسترسی داشته باشند
router.post('/', authenticateToken, authorizeRoles('customer', 'admin'), createMemory);
router.get('/', authenticateToken, authorizeRoles('customer', 'admin'), getMemories);
router.delete('/:id', authenticateToken, authorizeRoles('customer', 'admin'), deleteMemory);

module.exports = router;
