const express = require('express');
const {
  getPricingOverview,
  updateCropPrice,
  getPriceHistory,
} = require('../controllers/pricingController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', authorize('admin'), getPricingOverview);
router.put('/:cropId', authorize('admin'), updateCropPrice);
router.get('/history/:cropId', authorize('admin', 'farmer'), getPriceHistory);

module.exports = router;
