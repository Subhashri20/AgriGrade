const Crop = require('../models/Crop');
const PriceHistory = require('../models/PriceHistory');
const GradeSetting = require('../models/GradeSetting');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../services/notificationService');

// @desc    Admin: Get all approved crops with pricing analytics
// @route   GET /api/pricing
// @access  Private (Admin)
const getPricingOverview = asyncHandler(async (req, res) => {
  const crops = await Crop.find({ status: 'approved' })
    .populate('farmerId', 'name email phone')
    .sort({ updatedAt: -1 });

  const settings = await GradeSetting.findOne({ key: 'default' });

  const items = crops.map((c) => {
    const approved = c.approvedPrice || 0;
    const totalCropValue = Number((c.totalQuantityKg * approved).toFixed(2));
    const priceDifference = approved ? Number((approved - c.expectedPrice).toFixed(2)) : 0;

    return {
      ...c.toObject(),
      totalCropValue,
      estimatedFarmerEarnings: totalCropValue,
      priceDifference,
    };
  });

  res.status(200).json({
    success: true,
    count: items.length,
    gradeMultipliers: settings
      ? {
          A: settings.gradeAMultiplier,
          B: settings.gradeBMultiplier,
          C: settings.gradeCMultiplier,
        }
      : { A: 1.15, B: 1.0, C: 0.85 },
    crops: items,
  });
});

// @desc    Admin: Set or update approved selling price for a crop
// @route   PUT /api/pricing/:cropId
// @access  Private (Admin)
const updateCropPrice = asyncHandler(async (req, res, next) => {
  const crop = await Crop.findById(req.params.cropId);
  if (!crop) {
    return next(new AppError('Crop not found.', 404));
  }

  if (crop.status !== 'approved') {
    return next(
      new AppError('Quality inspection must be approved before setting an approved selling price.', 400)
    );
  }

  const { approvedPrice, comments = '', publish = true } = req.body;
  const nextPrice = Number(approvedPrice);

  if (Number.isNaN(nextPrice) || nextPrice <= 0) {
    return next(new AppError('Approved price must be a valid positive number.', 400));
  }

  const previousApprovedPrice = crop.approvedPrice;
  const priceDifference = Number((nextPrice - crop.expectedPrice).toFixed(2));
  const totalCropValue = Number((crop.totalQuantityKg * nextPrice).toFixed(2));

  crop.approvedPrice = nextPrice;
  crop.pricingComments = comments.trim();

  if (publish === true) {
    crop.isPublished = true;
    crop.availability = crop.availableQuantityKg > 0 ? 'available' : 'out_of_stock';
  } else if (publish === false) {
    crop.isPublished = false;
    crop.availability = 'unpublished';
  }

  await crop.save();

  const historyEntry = await PriceHistory.create({
    cropId: crop._id,
    adminId: req.user._id,
    expectedPrice: crop.expectedPrice,
    previousApprovedPrice,
    approvedPrice: nextPrice,
    priceDifference,
    totalCropValue,
    qualityGrade: crop.qualityGrade,
    comments: comments.trim(),
    changedAt: new Date(),
  });

  await createNotification({
    recipientId: crop.farmerId,
    recipientRole: 'farmer',
    title: `Approved Price Set for ${crop.cropName}`,
    message: `Selling price for "${crop.cropName} (Grade ${crop.qualityGrade})" is set to Rs ${nextPrice}/kg. Total lot value: Rs ${totalCropValue.toLocaleString('en-IN')}.`,
    type: 'pricing',
    relatedId: crop._id,
    link: '/farmer/crops',
  });

  res.status(200).json({
    success: true,
    message: 'Approved price updated successfully.',
    crop,
    pricingSummary: {
      expectedPrice: crop.expectedPrice,
      approvedPrice: crop.approvedPrice,
      priceDifference,
      totalCropValue,
      estimatedFarmerEarnings: totalCropValue,
    },
    historyEntry,
  });
});

// @desc    Get price history for a crop
// @route   GET /api/pricing/history/:cropId
// @access  Private (Admin, Farmer owner)
const getPriceHistory = asyncHandler(async (req, res, next) => {
  const crop = await Crop.findById(req.params.cropId);
  if (!crop) {
    return next(new AppError('Crop not found.', 404));
  }

  const isOwner = String(crop.farmerId) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    return next(new AppError('Not authorized to view pricing history.', 403));
  }

  const history = await PriceHistory.find({ cropId: crop._id })
    .populate('adminId', 'name email')
    .sort({ changedAt: -1 });

  const approved = crop.approvedPrice || 0;
  const totalCropValue = Number((crop.totalQuantityKg * approved).toFixed(2));
  const priceDifference = approved ? Number((approved - crop.expectedPrice).toFixed(2)) : 0;

  res.status(200).json({
    success: true,
    summary: {
      expectedPrice: crop.expectedPrice,
      approvedPrice: crop.approvedPrice,
      totalQuantityKg: crop.totalQuantityKg,
      totalCropValue,
      estimatedFarmerEarnings: totalCropValue,
      priceDifference,
    },
    history,
  });
});

module.exports = {
  getPricingOverview,
  updateCropPrice,
  getPriceHistory,
};
