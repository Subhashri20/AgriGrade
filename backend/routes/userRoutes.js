const express = require('express');
const {
  getProfile,
  updateProfile,
  addDeliveryAddress,
  deleteDeliveryAddress,
  getAllUsers,
  getUserById,
  toggleUserStatus,
} = require('../controllers/userController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.post('/addresses', authorize('buyer'), addDeliveryAddress);
router.delete('/addresses/:addressId', authorize('buyer'), deleteDeliveryAddress);

// Admin user management routes
router.get('/', authorize('admin'), getAllUsers);
router.get('/:id', authorize('admin'), getUserById);
router.put('/:id/status', authorize('admin'), toggleUserStatus);

module.exports = router;
