const express = require('express');
const {
  getAdminDashboard,
  getSalesReport,
  getCropsReport,
  getQualityReportAnalytics,
  getUsersReport,
} = require('../controllers/reportController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/dashboard', getAdminDashboard);
router.get('/sales', getSalesReport);
router.get('/crops', getCropsReport);
router.get('/quality', getQualityReportAnalytics);
router.get('/users', getUsersReport);

module.exports = router;
