const Crop = require('../models/Crop');
const FarmerProfile = require('../models/FarmerProfile');
const QualityReport = require('../models/QualityReport');
const User = require('../models/User');
const Order = require('../models/Order');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Get all approved & published marketplace crops with filters & sorting
// @route   GET /api/marketplace
// @access  Public
const getMarketplaceCrops = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    grade,
    minPrice,
    maxPrice,
    location,
    sort = 'newest',
    inStockOnly,
  } = req.query;

  const query = {
    status: 'approved',
    isPublished: true,
    approvedPrice: { $gt: 0 },
  };

  if (inStockOnly === 'true') {
    query.availableQuantityKg = { $gt: 0 };
    query.availability = 'available';
  }

  if (category && category !== 'all') {
    query.category = new RegExp(`^${category.trim()}$`, 'i');
  }

  if (grade && ['A', 'B', 'C'].includes(grade.toUpperCase())) {
    query.qualityGrade = grade.toUpperCase();
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    query.approvedPrice = { $gt: 0 };
    if (minPrice !== undefined && minPrice !== '') {
      query.approvedPrice.$gte = Number(minPrice);
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      query.approvedPrice.$lte = Number(maxPrice);
    }
  }

  if (location && location.trim()) {
    query.location = new RegExp(location.trim(), 'i');
  }

  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [
      { cropName: regex },
      { variety: regex },
      { category: regex },
      { location: regex },
    ];
  }

  let sortOption = { createdAt: -1 };
  if (sort === 'price_asc') sortOption = { approvedPrice: 1 };
  if (sort === 'price_desc') sortOption = { approvedPrice: -1 };
  if (sort === 'newest') sortOption = { createdAt: -1 };
  if (sort === 'grade') sortOption = { qualityGrade: 1, qualityScore: -1 };

  const crops = await Crop.find(query)
    .populate('farmerId', 'name address phone')
    .sort(sortOption);

  res.status(200).json({
    success: true,
    count: crops.length,
    crops,
  });
});

// @desc    Get single marketplace crop detail with quality report & farmer info
// @route   GET /api/marketplace/:id
// @access  Public
const getMarketplaceCropById = asyncHandler(async (req, res, next) => {
  const crop = await Crop.findOne({
    _id: req.params.id,
    status: 'approved',
    isPublished: true,
  }).populate('farmerId', 'name email phone address createdAt');

  if (!crop) {
    return next(new AppError('Marketplace crop listing not found or unavailable.', 404));
  }

  const [farmerProfile, qualityReport] = await Promise.all([
    FarmerProfile.findOne({ userId: crop.farmerId._id }),
    QualityReport.findOne({ cropId: crop._id })
      .populate('adminId', 'name')
      .sort({ inspectedAt: -1 }),
  ]);

  res.status(200).json({
    success: true,
    crop,
    farmerProfile,
    qualityReport,
  });
});

// @desc    Get real platform statistics for Landing Page
// @route   GET /api/marketplace/stats/public
// @access  Public
const getPublicStats = asyncHandler(async (req, res) => {
  const [totalFarmers, totalBuyers, approvedCrops, completedOrders] = await Promise.all([
    User.countDocuments({ role: 'farmer', isActive: true }),
    User.countDocuments({ role: 'buyer', isActive: true }),
    Crop.countDocuments({ status: 'approved' }),
    Order.countDocuments({ orderStatus: { $ne: 'Cancelled' } }),
  ]);

  res.status(200).json({
    success: true,
    stats: {
      totalFarmers,
      totalBuyers,
      approvedCrops,
      completedOrders,
    },
  });
});

module.exports = {
  getMarketplaceCrops,
  getMarketplaceCropById,
  getPublicStats,
};
