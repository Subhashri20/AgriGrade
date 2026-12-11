const Crop = require('../models/Crop');
const QualityReport = require('../models/QualityReport');
const GradeSetting = require('../models/GradeSetting');
const PriceHistory = require('../models/PriceHistory');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../services/notificationService');

const getOrCreateGradeSettings = async () => {
  let settings = await GradeSetting.findOne({ key: 'default' });
  if (!settings) {
    settings = await GradeSetting.create({ key: 'default' });
  }
  return settings;
};

const determineGradeFromScore = (score, settings) => {
  if (score >= settings.gradeAMin) return 'A';
  if (score >= settings.gradeBMin) return 'B';
  if (score >= settings.gradeCMin) return 'C';
  return 'Rejected';
};

// @desc    Get configurable grade thresholds
// @route   GET /api/quality/settings
// @access  Private
const getGradeSettings = asyncHandler(async (req, res) => {
  const settings = await getOrCreateGradeSettings();
  res.status(200).json({
    success: true,
    settings,
  });
});

// @desc    Admin: Update configurable grade thresholds
// @route   PUT /api/quality/settings
// @access  Private (Admin)
const updateGradeSettings = asyncHandler(async (req, res, next) => {
  const {
    gradeAMin,
    gradeBMin,
    gradeCMin,
    gradeAMultiplier,
    gradeBMultiplier,
    gradeCMultiplier,
  } = req.body;

  const a = Number(gradeAMin);
  const b = Number(gradeBMin);
  const c = Number(gradeCMin);

  if (Number.isNaN(a) || Number.isNaN(b) || Number.isNaN(c) || !(a > b && b > c && c >= 1 && a <= 10)) {
    return next(
      new AppError(
        'Thresholds must satisfy 10 >= Grade A > Grade B > Grade C >= 1.',
        400
      )
    );
  }

  const settings = await getOrCreateGradeSettings();
  settings.gradeAMin = a;
  settings.gradeBMin = b;
  settings.gradeCMin = c;
  if (gradeAMultiplier !== undefined) settings.gradeAMultiplier = Number(gradeAMultiplier);
  if (gradeBMultiplier !== undefined) settings.gradeBMultiplier = Number(gradeBMultiplier);
  if (gradeCMultiplier !== undefined) settings.gradeCMultiplier = Number(gradeCMultiplier);
  settings.updatedBy = req.user._id;
  await settings.save();

  res.status(200).json({
    success: true,
    message: 'Grade threshold configuration updated successfully.',
    settings,
  });
});

// @desc    Admin: Get pending crops for quality inspection
// @route   GET /api/quality/pending
// @access  Private (Admin)
const getPendingInspections = asyncHandler(async (req, res) => {
  const crops = await Crop.find({ status: 'pending' })
    .populate('farmerId', 'name email phone address')
    .sort({ createdAt: 1 });

  res.status(200).json({
    success: true,
    count: crops.length,
    crops,
  });
});

// @desc    Admin: Inspect crop quality, assign grade, approve or reject
// @route   POST /api/quality/inspect/:cropId
// @access  Private (Admin)
const inspectCrop = asyncHandler(async (req, res, next) => {
  const crop = await Crop.findById(req.params.cropId);
  if (!crop) {
    return next(new AppError('Crop not found.', 404));
  }

  const {
    freshnessScore,
    appearanceScore,
    sizeScore,
    damageScore,
    cleanlinessScore,
    decision,
    assignedGrade,
    comments = '',
    rejectionReason = '',
    approvedPrice,
    publishImmediately = false,
  } = req.body;

  const scores = [
    Number(freshnessScore),
    Number(appearanceScore),
    Number(sizeScore),
    Number(damageScore),
    Number(cleanlinessScore),
  ];

  if (scores.some((s) => Number.isNaN(s) || s < 1 || s > 10)) {
    return next(new AppError('All 5 quality parameters must be scored between 1 and 10.', 400));
  }

  if (!['approved', 'rejected'].includes(decision)) {
    return next(new AppError('Inspection decision must be approved or rejected.', 400));
  }

  const overallScore = Number((scores.reduce((sum, s) => sum + s, 0) / 5).toFixed(2));
  const settings = await getOrCreateGradeSettings();
  const calculatedGrade = determineGradeFromScore(overallScore, settings);

  let finalGrade = assignedGrade || calculatedGrade;
  if (decision === 'rejected') {
    finalGrade = 'Rejected';
    if (!rejectionReason || !rejectionReason.trim()) {
      return next(new AppError('Please provide a rejection reason when rejecting a crop.', 400));
    }
  } else {
    if (!['A', 'B', 'C'].includes(finalGrade)) {
      finalGrade = calculatedGrade === 'Rejected' ? 'C' : calculatedGrade;
    }
  }

  const report = await QualityReport.create({
    cropId: crop._id,
    adminId: req.user._id,
    freshnessScore: scores[0],
    appearanceScore: scores[1],
    sizeScore: scores[2],
    damageScore: scores[3],
    cleanlinessScore: scores[4],
    overallScore,
    assignedGrade: finalGrade,
    decision,
    comments: comments.trim(),
    rejectionReason: decision === 'rejected' ? rejectionReason.trim() : '',
    thresholdsSnapshot: {
      gradeAMin: settings.gradeAMin,
      gradeBMin: settings.gradeBMin,
      gradeCMin: settings.gradeCMin,
    },
    inspectedAt: new Date(),
  });

  crop.qualityScore = overallScore;
  crop.status = decision;

  if (decision === 'approved') {
    crop.qualityGrade = finalGrade;
    crop.rejectionReason = '';

    // Apply approved price if provided during inspection
    if (approvedPrice !== undefined && Number(approvedPrice) > 0) {
      const prevPrice = crop.approvedPrice;
      const nextPrice = Number(approvedPrice);
      crop.approvedPrice = nextPrice;
      crop.pricingComments = comments.trim();

      await PriceHistory.create({
        cropId: crop._id,
        adminId: req.user._id,
        expectedPrice: crop.expectedPrice,
        previousApprovedPrice: prevPrice,
        approvedPrice: nextPrice,
        priceDifference: Number((nextPrice - crop.expectedPrice).toFixed(2)),
        totalCropValue: Number((crop.totalQuantityKg * nextPrice).toFixed(2)),
        qualityGrade: finalGrade,
        comments: comments.trim() || 'Initial price set during quality inspection',
      });

      if (publishImmediately) {
        crop.isPublished = true;
        crop.availability = crop.availableQuantityKg > 0 ? 'available' : 'out_of_stock';
      }
    }
  } else {
    crop.qualityGrade = null;
    crop.rejectionReason = rejectionReason.trim();
    crop.isPublished = false;
    crop.availability = 'unpublished';
  }

  await crop.save();

  // Notify Farmer about inspection completion and outcome
  await createNotification({
    recipientId: crop.farmerId,
    recipientRole: 'farmer',
    title:
      decision === 'approved'
        ? `Crop Approved - Grade ${finalGrade}`
        : 'Crop Inspection Rejected',
    message:
      decision === 'approved'
        ? `Your crop "${crop.cropName}" passed inspection with an overall score of ${overallScore}/10 and was assigned Grade ${finalGrade}.${crop.approvedPrice ? ` Approved price: Rs ${crop.approvedPrice}/kg.` : ''}`
        : `Your crop "${crop.cropName}" was rejected during inspection (Score: ${overallScore}/10). Reason: ${crop.rejectionReason}`,
    type: 'inspection',
    relatedId: crop._id,
    link: '/farmer/crops',
  });

  res.status(200).json({
    success: true,
    message: `Crop inspection completed (${decision.toUpperCase()}).`,
    crop,
    report,
  });
});

// @desc    Get quality report(s) for a crop
// @route   GET /api/quality/report/:cropId
// @access  Private
const getQualityReport = asyncHandler(async (req, res, next) => {
  const crop = await Crop.findById(req.params.cropId);
  if (!crop) {
    return next(new AppError('Crop not found.', 404));
  }

  const isOwner = String(crop.farmerId) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';
  const isApprovedPublic = crop.status === 'approved' && crop.isPublished;

  if (!isOwner && !isAdmin && !isApprovedPublic) {
    return next(new AppError('Not authorized to view this quality report.', 403));
  }

  const reports = await QualityReport.find({ cropId: crop._id })
    .populate('adminId', 'name email')
    .sort({ inspectedAt: -1 });

  res.status(200).json({
    success: true,
    latestReport: reports[0] || null,
    reports,
  });
});

module.exports = {
  getGradeSettings,
  updateGradeSettings,
  getPendingInspections,
  inspectCrop,
  getQualityReport,
};
