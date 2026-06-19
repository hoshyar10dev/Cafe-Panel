const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const {
  createOrder,
  updateOrderStatus,
  getAllOrders,
  getCustomerOrders,
  payOrder
} = require('../controllers/orderController');

// We will inject `io` into the route handlers via a wrapper or by attaching it to req
// For simplicity, we can export a function that takes `io` and returns the router

module.exports = (io) => {
  // Customer's own order history
  router.get('/my-orders', authenticateToken, authorizeRoles('customer', 'admin'), getCustomerOrders);

  // Public or authenticated route to get all orders (maybe restricted to staff)
  router.get('/', authenticateToken, authorizeRoles('admin', 'manager', 'barista', 'waiter'), getAllOrders);

  // Customers or waiters can create orders
  router.post('/', authenticateToken, authorizeRoles('admin', 'manager', 'waiter', 'customer'), (req, res) => {
    createOrder(req, res, io);
  });

  // Public order creation (without authentication)
  router.post('/public', (req, res) => {
    createOrder(req, res, io);
  });

  // Baristas or managers can update order status
  router.patch('/:id/status', authenticateToken, authorizeRoles('admin', 'manager', 'barista'), (req, res) => {
    updateOrderStatus(req, res, io);
  });

  // Customer pays for their own order using wallet
  router.post('/:id/pay', authenticateToken, authorizeRoles('customer', 'admin'), (req, res) => {
    payOrder(req, res);
  });

  return router;
};