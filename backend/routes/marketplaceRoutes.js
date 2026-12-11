const express = require('express');
const {
  getMarketplaceCrops,
  getMarketplaceCropById,
  getPublicStats,
} = require('../controllers/marketplaceController');

const router = express.Router();

router.get('/stats/public', getPublicStats);
router.get('/', getMarketplaceCrops);
router.get('/:id', getMarketplaceCropById);

module.exports = router;
