const express = require('express');
const {
  getGradeSettings,
  updateGradeSettings,
  getPendingInspections,
  inspectCrop,
  getQualityReport,
} = require('../controllers/qualityController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/settings', getGradeSettings);
router.put('/settings', authorize('admin'), updateGradeSettings);
router.get('/pending', authorize('admin'), getPendingInspections);
router.post('/inspect/:cropId', authorize('admin'), inspectCrop);
router.get('/report/:cropId', getQualityReport);

module.exports = router;
