const express = require('express');
const {
  placeOrder,
  simulateTestPayment,
  verifyOrderPayment,
  getOrders,
  getBuyerDashboardStats,
  getOrderById,
  updateOrderStatus,
  cancelOrder,
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.post('/', authorize('buyer'), placeOrder);
router.post('/payment/test-complete', authorize('buyer'), simulateTestPayment);
router.post('/payment/verify', authorize('buyer'), verifyOrderPayment);
router.get('/buyer/dashboard', authorize('buyer'), getBuyerDashboardStats);
router.get('/', getOrders);
router.get('/:id', getOrderById);
router.put('/:id/status', authorize('admin'), updateOrderStatus);
router.put('/:id/cancel', authorize('buyer', 'admin'), cancelOrder);

module.exports = router;
