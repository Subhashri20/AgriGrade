const express = require('express');
const {
  createCrop,
  getCrops,
  getMyCrops,
  getCropById,
  updateCrop,
  deleteCrop,
  togglePublishCrop,
} = require('../controllers/cropController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect);

router.get('/farmer/my-crops', authorize('farmer'), getMyCrops);
router.post('/', authorize('farmer'), upload.array('images', 5), createCrop);
router.get('/', authorize('farmer', 'admin'), getCrops);
router.get('/:id', getCropById);
router.put('/:id', authorize('farmer'), upload.array('images', 5), updateCrop);
router.delete('/:id', authorize('farmer', 'admin'), deleteCrop);
router.put('/:id/publish', authorize('admin'), togglePublishCrop);

module.exports = router;
