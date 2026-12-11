const User = require('../models/User');
const Crop = require('../models/Crop');
const Order = require('../models/Order');
const QualityReport = require('../models/QualityReport');
const asyncHandler = require('../utils/asyncHandler');

const buildDateFilter = (startDate, endDate, field = 'createdAt') => {
  if (!startDate && !endDate) return {};
  const range = {};
  if (startDate) range.$gte = new Date(startDate);
  if (endDate) {
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);
    range.$lte = end;
  }
  return { [field]: range };
};

// @desc    Admin Dashboard overview stats & charts
// @route   GET /api/reports/dashboard
// @access  Private (Admin)
const getAdminDashboard = asyncHandler(async (req, res) => {
  const [
    totalFarmers,
    totalBuyers,
    crops,
    orders,
  ] = await Promise.all([
    User.countDocuments({ role: 'farmer' }),
    User.countDocuments({ role: 'buyer' }),
    Crop.find().select('category qualityGrade status approvedPrice totalQuantityKg'),
    Order.find().select('totalAmount subtotal orderStatus paymentStatus createdAt items'),
  ]);

  const totalCrops = crops.length;
  const pendingInspections = crops.filter((c) => c.status === 'pending').length;
  const approvedCrops = crops.filter((c) => c.status === 'approved').length;
  const rejectedCrops = crops.filter((c) => c.status === 'rejected').length;

  const totalOrders = orders.length;
  const nonCancelledOrders = orders.filter((o) => o.orderStatus !== 'Cancelled');
  const totalSalesAmount = nonCancelledOrders.reduce((s, o) => s + o.totalAmount, 0);
  const deliveredRevenue = orders
    .filter((o) => o.orderStatus === 'Delivered')
    .reduce((s, o) => s + o.totalAmount, 0);

  // Chart 1: Crop submissions by category
  const catMap = {};
  for (const c of crops) {
    catMap[c.category] = (catMap[c.category] || 0) + 1;
  }
  const cropsByCategory = Object.entries(catMap).map(([category, count]) => ({
    category,
    count,
  }));

  // Chart 2: Crop quality distribution
  const gradeCounts = { A: 0, B: 0, C: 0, Pending: 0, Rejected: 0 };
  for (const c of crops) {
    if (c.status === 'pending') gradeCounts.Pending += 1;
    else if (c.status === 'rejected') gradeCounts.Rejected += 1;
    else if (c.qualityGrade && gradeCounts[c.qualityGrade] !== undefined) {
      gradeCounts[c.qualityGrade] += 1;
    }
  }
  const qualityDistribution = Object.entries(gradeCounts).map(([grade, count]) => ({
    grade: grade.length === 1 ? `Grade ${grade}` : grade,
    count,
  }));

  // Chart 3: Monthly sales
  const monthMap = {};
  for (const o of nonCancelledOrders) {
    const dt = new Date(o.createdAt);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    const label = dt.toLocaleString('en-US', { month: 'short', year: '2-digit' });
    if (!monthMap[key]) {
      monthMap[key] = { key, month: label, revenue: 0, orders: 0 };
    }
    monthMap[key].revenue += o.totalAmount;
    monthMap[key].orders += 1;
  }
  const monthlySales = Object.values(monthMap)
    .sort((a, b) => a.key.localeCompare(b.key))
    .map(({ month, revenue, orders: ordCount }) => ({
      month,
      revenue: Number(revenue.toFixed(2)),
      orders: ordCount,
    }));

  // Chart 4: Order status distribution
  const statusMap = {};
  for (const o of orders) {
    statusMap[o.orderStatus] = (statusMap[o.orderStatus] || 0) + 1;
  }
  const orderStatusDistribution = Object.entries(statusMap).map(([status, count]) => ({
    status,
    count,
  }));

  res.status(200).json({
    success: true,
    stats: {
      totalFarmers,
      totalBuyers,
      totalCrops,
      pendingInspections,
      approvedCrops,
      rejectedCrops,
      totalOrders,
      totalSales: Number(totalSalesAmount.toFixed(2)),
      deliveredRevenue: Number(deliveredRevenue.toFixed(2)),
    },
    charts: {
      cropsByCategory,
      qualityDistribution,
      monthlySales,
      orderStatusDistribution,
    },
  });
});

// @desc    Admin: Sales, Order & Monthly Revenue Report
// @route   GET /api/reports/sales
// @access  Private (Admin)
const getSalesReport = asyncHandler(async (req, res) => {
  const { startDate, endDate, status, search } = req.query;
  const query = { ...buildDateFilter(startDate, endDate) };

  if (status && status !== 'all') {
    query.orderStatus = status;
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ orderId: regex }, { 'items.cropName': regex }];
  }

  const orders = await Order.find(query)
    .populate('buyerId', 'name email')
    .populate('farmerId', 'name email')
    .sort({ createdAt: -1 });

  const nonCancelled = orders.filter((o) => o.orderStatus !== 'Cancelled');
  const totalRevenue = nonCancelled.reduce((s, o) => s + o.totalAmount, 0);
  const totalQuantityKg = nonCancelled.reduce(
    (s, o) => s + o.items.reduce((is, item) => is + item.quantityKg, 0),
    0
  );

  const monthlyRevenueMap = {};
  for (const o of nonCancelled) {
    const dt = new Date(o.createdAt);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    const label = dt.toLocaleString('en-US', { month: 'short', year: 'numeric' });
    if (!monthlyRevenueMap[key]) {
      monthlyRevenueMap[key] = { key, month: label, ordersCount: 0, revenue: 0 };
    }
    monthlyRevenueMap[key].ordersCount += 1;
    monthlyRevenueMap[key].revenue += o.totalAmount;
  }

  res.status(200).json({
    success: true,
    summary: {
      totalOrders: orders.length,
      activeOrCompletedOrders: nonCancelled.length,
      cancelledOrders: orders.length - nonCancelled.length,
      totalQuantityKg: Number(totalQuantityKg.toFixed(2)),
      totalRevenue: Number(totalRevenue.toFixed(2)),
    },
    monthlyRevenue: Object.values(monthlyRevenueMap).sort((a, b) => a.key.localeCompare(b.key)),
    orders,
  });
});

// @desc    Admin: Crop submission & Crop-wise pricing report
// @route   GET /api/reports/crops
// @access  Private (Admin)
const getCropsReport = asyncHandler(async (req, res) => {
  const { startDate, endDate, category, status, search } = req.query;
  const query = { ...buildDateFilter(startDate, endDate) };

  if (category && category !== 'all') query.category = category;
  if (status && status !== 'all') query.status = status;
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ cropName: regex }, { variety: regex }, { location: regex }];
  }

  const crops = await Crop.find(query)
    .populate('farmerId', 'name email phone')
    .sort({ createdAt: -1 });

  const cropPricing = crops.map((c) => {
    const approved = c.approvedPrice || 0;
    const totalValue = Number((c.totalQuantityKg * approved).toFixed(2));
    const diff = approved ? Number((approved - c.expectedPrice).toFixed(2)) : 0;
    return {
      ...c.toObject(),
      totalCropValue: totalValue,
      priceDifference: diff,
    };
  });

  res.status(200).json({
    success: true,
    summary: {
      totalCrops: crops.length,
      pending: crops.filter((c) => c.status === 'pending').length,
      approved: crops.filter((c) => c.status === 'approved').length,
      rejected: crops.filter((c) => c.status === 'rejected').length,
      totalVolumeKg: Number(crops.reduce((s, c) => s + c.totalQuantityKg, 0).toFixed(2)),
    },
    crops: cropPricing,
  });
});

// @desc    Admin: Crop Quality & Grade Distribution Report
// @route   GET /api/reports/quality
// @access  Private (Admin)
const getQualityReportAnalytics = asyncHandler(async (req, res) => {
  const { startDate, endDate, grade } = req.query;
  const query = { ...buildDateFilter(startDate, endDate, 'inspectedAt') };

  if (grade && grade !== 'all') {
    query.assignedGrade = grade;
  }

  const reports = await QualityReport.find(query)
    .populate({
      path: 'cropId',
      select: 'cropName category variety farmerId totalQuantityKg',
      populate: { path: 'farmerId', select: 'name' },
    })
    .populate('adminId', 'name')
    .sort({ inspectedAt: -1 });

  const gradeCounts = { A: 0, B: 0, C: 0, Rejected: 0 };
  let scoreSum = 0;

  for (const r of reports) {
    if (gradeCounts[r.assignedGrade] !== undefined) {
      gradeCounts[r.assignedGrade] += 1;
    }
    scoreSum += r.overallScore;
  }

  res.status(200).json({
    success: true,
    summary: {
      totalInspections: reports.length,
      averageScore: reports.length ? Number((scoreSum / reports.length).toFixed(2)) : 0,
      gradeDistribution: Object.entries(gradeCounts).map(([g, count]) => ({
        grade: g === 'Rejected' ? 'Rejected' : `Grade ${g}`,
        count,
      })),
    },
    reports,
  });
});

// @desc    Admin: Farmer & Buyer Registration Report
// @route   GET /api/reports/users
// @access  Private (Admin)
const getUsersReport = asyncHandler(async (req, res) => {
  const { startDate, endDate, role, search } = req.query;
  const query = { ...buildDateFilter(startDate, endDate) };

  if (role && ['farmer', 'buyer', 'admin'].includes(role)) {
    query.role = role;
  } else {
    query.role = { $in: ['farmer', 'buyer'] };
  }

  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ name: regex }, { email: regex }, { address: regex }];
  }

  const users = await User.find(query).select('-password').sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    summary: {
      totalUsers: users.length,
      farmersCount: users.filter((u) => u.role === 'farmer').length,
      buyersCount: users.filter((u) => u.role === 'buyer').length,
      activeCount: users.filter((u) => u.isActive).length,
    },
    users,
  });
});

module.exports = {
  getAdminDashboard,
  getSalesReport,
  getCropsReport,
  getQualityReportAnalytics,
  getUsersReport,
};
