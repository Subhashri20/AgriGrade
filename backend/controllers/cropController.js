const Crop = require('../models/Crop');
const Category = require('../models/Category');
const QualityReport = require('../models/QualityReport');
const PriceHistory = require('../models/PriceHistory');
const Order = require('../models/Order');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { toKg } = require('../utils/unitConverter');
const { saveCropImages, deleteCropImageFile } = require('../middleware/uploadMiddleware');
const { createNotification, notifyAdmins } = require('../services/notificationService');

// @desc    Farmer: Submit a new crop
// @route   POST /api/crops
// @access  Private (Farmer)
const createCrop = asyncHandler(async (req, res, next) => {
  const {
    cropName,
    category,
    variety,
    description,
    quantity,
    unit = 'kg',
    harvestDate,
    location,
    expectedPrice,
    notes,
  } = req.body;

  if (!cropName || !category || !variety || !description || !quantity || !harvestDate || !location || !expectedPrice) {
    return next(new AppError('Please fill in all required crop submission fields.', 400));
  }

  const totalQuantityKg = toKg(quantity, unit);
  if (totalQuantityKg <= 0) {
    return next(new AppError('Quantity must be greater than zero.', 400));
  }

  const categoryDoc = await Category.findOne({ name: new RegExp(`^${category.trim()}$`, 'i') });
  const uploadedImages = await saveCropImages(req.files || []);

  const crop = await Crop.create({
    farmerId: req.user._id,
    cropName: cropName.trim(),
    category: categoryDoc ? categoryDoc.name : category.trim(),
    categoryId: categoryDoc ? categoryDoc._id : null,
    variety: variety.trim(),
    description: description.trim(),
    images: uploadedImages,
    quantity: Number(quantity),
    unit,
    totalQuantityKg,
    availableQuantityKg: totalQuantityKg,
    harvestDate,
    location: location.trim(),
    expectedPrice: Number(expectedPrice),
    notes: notes ? notes.trim() : '',
    status: 'pending',
    availability: 'unpublished',
    isPublished: false,
  });

  await Promise.all([
    createNotification({
      recipientId: req.user._id,
      recipientRole: 'farmer',
      title: 'Crop Submission Received',
      message: `Your crop "${crop.cropName} (${crop.variety})" has been submitted and is awaiting quality inspection.`,
      type: 'crop',
      relatedId: crop._id,
      link: '/farmer/crops',
    }),
    notifyAdmins({
      title: 'New Crop Submitted for Inspection',
      message: `${req.user.name} submitted ${crop.totalQuantityKg} kg of ${crop.cropName} (${crop.variety}).`,
      type: 'crop',
      relatedId: crop._id,
      link: '/admin/inspections',
    }),
  ]);

  res.status(201).json({
    success: true,
    message: 'Crop submitted successfully for quality inspection.',
    crop,
  });
});

// @desc    Get crops (Admin gets all with filters; Farmer gets own crops)
// @route   GET /api/crops
// @access  Private (Farmer, Admin)
const getCrops = asyncHandler(async (req, res) => {
  const { status, category, grade, search, isPublished } = req.query;
  const query = {};

  if (req.user.role === 'farmer') {
    query.farmerId = req.user._id;
  }

  if (status && ['pending', 'approved', 'rejected'].includes(status)) {
    query.status = status;
  }
  if (category && category !== 'all') {
    query.category = category;
  }
  if (grade && ['A', 'B', 'C'].includes(grade)) {
    query.qualityGrade = grade;
  }
  if (isPublished === 'true') query.isPublished = true;
  if (isPublished === 'false') query.isPublished = false;

  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [
      { cropName: regex },
      { variety: regex },
      { category: regex },
      { location: regex },
    ];
  }

  const crops = await Crop.find(query)
    .populate('farmerId', 'name email phone address')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: crops.length,
    crops,
  });
});

// @desc    Farmer: Get my crops and summary statistics
// @route   GET /api/crops/farmer/my-crops
// @access  Private (Farmer)
const getMyCrops = asyncHandler(async (req, res) => {
  const crops = await Crop.find({ farmerId: req.user._id }).sort({ createdAt: -1 });
  const cropIds = crops.map((c) => c._id);

  const reports = await QualityReport.find({ cropId: { $in: cropIds } })
    .sort({ inspectedAt: -1 })
    .lean();

  const reportByCrop = {};
  for (const r of reports) {
    const key = String(r.cropId);
    if (!reportByCrop[key]) reportByCrop[key] = r;
  }

  const enriched = crops.map((c) => ({
    ...c.toObject(),
    latestQualityReport: reportByCrop[String(c._id)] || null,
  }));

  const orders = await Order.find({
    farmerId: req.user._id,
    orderStatus: { $ne: 'Cancelled' },
  }).sort({ createdAt: 1 });

  let totalQuantitySoldKg = 0;
  let totalEarnings = 0;
  const monthlyMap = {};

  for (const order of orders) {
    const qty = order.items.reduce((s, item) => s + item.quantityKg, 0);
    totalQuantitySoldKg += qty;
    totalEarnings += order.subtotal;

    const dt = new Date(order.createdAt);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    const label = dt.toLocaleString('en-US', { month: 'short', year: '2-digit' });
    if (!monthlyMap[key]) {
      monthlyMap[key] = { month: label, earnings: 0, quantityKg: 0, orders: 0 };
    }
    monthlyMap[key].earnings += order.subtotal;
    monthlyMap[key].quantityKg += qty;
    monthlyMap[key].orders += 1;
  }

  const stats = {
    totalSubmitted: crops.length,
    pendingInspections: crops.filter((c) => c.status === 'pending').length,
    approvedCrops: crops.filter((c) => c.status === 'approved').length,
    rejectedCrops: crops.filter((c) => c.status === 'rejected').length,
    totalQuantitySoldKg: Number(totalQuantitySoldKg.toFixed(2)),
    totalEarnings: Number(totalEarnings.toFixed(2)),
    salesOverview: Object.values(monthlyMap),
  };

  res.status(200).json({
    success: true,
    stats,
    crops: enriched,
  });
});

// @desc    Get single crop details with quality report & price history
// @route   GET /api/crops/:id
// @access  Private
const getCropById = asyncHandler(async (req, res, next) => {
  const crop = await Crop.findById(req.params.id).populate(
    'farmerId',
    'name email phone address'
  );

  if (!crop) {
    return next(new AppError('Crop not found.', 404));
  }

  const isOwner = String(crop.farmerId._id) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';
  const isVisibleToBuyer =
    req.user.role === 'buyer' && crop.status === 'approved' && crop.isPublished;

  if (!isOwner && !isAdmin && !isVisibleToBuyer) {
    return next(new AppError('You are not authorized to view this crop.', 403));
  }

  const [qualityReports, priceHistory] = await Promise.all([
    QualityReport.find({ cropId: crop._id })
      .populate('adminId', 'name')
      .sort({ inspectedAt: -1 }),
    PriceHistory.find({ cropId: crop._id })
      .populate('adminId', 'name')
      .sort({ changedAt: -1 }),
  ]);

  res.status(200).json({
    success: true,
    crop,
    latestQualityReport: qualityReports[0] || null,
    qualityReports,
    priceHistory,
  });
});

// @desc    Farmer: Update crop before approval
// @route   PUT /api/crops/:id
// @access  Private (Farmer)
const updateCrop = asyncHandler(async (req, res, next) => {
  const crop = await Crop.findById(req.params.id);
  if (!crop) {
    return next(new AppError('Crop not found.', 404));
  }

  if (String(crop.farmerId) !== String(req.user._id)) {
    return next(new AppError('You can only edit your own crop submissions.', 403));
  }

  if (crop.status === 'approved') {
    return next(
      new AppError('Approved crops cannot be modified. Contact Admin for updates.', 400)
    );
  }

  const {
    cropName,
    category,
    variety,
    description,
    quantity,
    unit,
    harvestDate,
    location,
    expectedPrice,
    notes,
    removeImageIds,
  } = req.body;

  if (cropName !== undefined) crop.cropName = cropName.trim();
  if (category !== undefined) {
    const categoryDoc = await Category.findOne({ name: new RegExp(`^${category.trim()}$`, 'i') });
    crop.category = categoryDoc ? categoryDoc.name : category.trim();
    crop.categoryId = categoryDoc ? categoryDoc._id : null;
  }
  if (variety !== undefined) crop.variety = variety.trim();
  if (description !== undefined) crop.description = description.trim();
  if (harvestDate !== undefined) crop.harvestDate = harvestDate;
  if (location !== undefined) crop.location = location.trim();
  if (expectedPrice !== undefined) crop.expectedPrice = Number(expectedPrice);
  if (notes !== undefined) crop.notes = notes.trim();

  if (quantity !== undefined || unit !== undefined) {
    const nextQty = quantity !== undefined ? Number(quantity) : crop.quantity;
    const nextUnit = unit !== undefined ? unit : crop.unit;
    const nextKg = toKg(nextQty, nextUnit);
    if (nextKg <= 0) {
      return next(new AppError('Quantity must be greater than zero.', 400));
    }
    crop.quantity = nextQty;
    crop.unit = nextUnit;
    crop.totalQuantityKg = nextKg;
    crop.availableQuantityKg = nextKg;
  }

  // Handle removing selected images
  if (removeImageIds) {
    const idsToRemove = Array.isArray(removeImageIds)
      ? removeImageIds
      : String(removeImageIds).split(',').map((s) => s.trim()).filter(Boolean);

    const remaining = [];
    for (const img of crop.images) {
      if (idsToRemove.includes(String(img._id))) {
        await deleteCropImageFile(img);
      } else {
        remaining.push(img);
      }
    }
    crop.images = remaining;
  }

  // Add newly uploaded images
  if (req.files && req.files.length > 0) {
    const newImages = await saveCropImages(req.files);
    crop.images = [...crop.images, ...newImages].slice(0, 5);
  }

  // If previously rejected, editing resubmits it for inspection
  if (crop.status === 'rejected') {
    crop.status = 'pending';
    crop.rejectionReason = '';
    crop.qualityGrade = null;
    crop.qualityScore = null;
  }

  await crop.save();

  res.status(200).json({
    success: true,
    message: 'Crop updated successfully.',
    crop,
  });
});

// @desc    Delete eligible crop submission
// @route   DELETE /api/crops/:id
// @access  Private (Farmer, Admin)
const deleteCrop = asyncHandler(async (req, res, next) => {
  const crop = await Crop.findById(req.params.id);
  if (!crop) {
    return next(new AppError('Crop not found.', 404));
  }

  const isOwner = String(crop.farmerId) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';

  if (!isOwner && !isAdmin) {
    return next(new AppError('Not authorized to delete this crop.', 403));
  }

  if (isOwner && !isAdmin && crop.status === 'approved') {
    return next(
      new AppError('Approved crops cannot be deleted by farmer. Contact Admin.', 400)
    );
  }

  const existingOrder = await Order.findOne({ 'items.cropId': crop._id });
  if (existingOrder) {
    return next(
      new AppError('This crop has associated orders and cannot be deleted. Unpublish it instead.', 400)
    );
  }

  for (const img of crop.images) {
    await deleteCropImageFile(img);
  }

  await QualityReport.deleteMany({ cropId: crop._id });
  await PriceHistory.deleteMany({ cropId: crop._id });
  await crop.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Crop submission deleted successfully.',
  });
});

// @desc    Admin: Publish or unpublish approved crop on marketplace
// @route   PUT /api/crops/:id/publish
// @access  Private (Admin)
const togglePublishCrop = asyncHandler(async (req, res, next) => {
  const crop = await Crop.findById(req.params.id);
  if (!crop) {
    return next(new AppError('Crop not found.', 404));
  }

  if (crop.status !== 'approved') {
    return next(new AppError('Only quality-approved crops can be published to the marketplace.', 400));
  }

  if (!crop.approvedPrice || crop.approvedPrice <= 0) {
    return next(new AppError('Please set an approved selling price before publishing.', 400));
  }

  const nextPublished =
    typeof req.body.isPublished === 'boolean' ? req.body.isPublished : !crop.isPublished;

  crop.isPublished = nextPublished;
  if (!nextPublished) {
    crop.availability = 'unpublished';
  } else {
    crop.availability = crop.availableQuantityKg > 0 ? 'available' : 'out_of_stock';
  }

  await crop.save();

  res.status(200).json({
    success: true,
    message: `Crop ${crop.isPublished ? 'published to' : 'removed from'} marketplace.`,
    crop,
  });
});

module.exports = {
  createCrop,
  getCrops,
  getMyCrops,
  getCropById,
  updateCrop,
  deleteCrop,
  togglePublishCrop,
};
