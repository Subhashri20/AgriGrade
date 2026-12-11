const crypto = require('crypto');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Crop = require('../models/Crop');
const FarmerProfile = require('../models/FarmerProfile');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification, notifyAdmins } = require('../services/notificationService');
const {
  isRazorpayConfigured,
  createPaymentOrder,
  computeSignature,
  verifyPaymentSignature,
} = require('../services/paymentService');

const FREE_DELIVERY_THRESHOLD = 2000;
const STANDARD_DELIVERY_FEE = 80;

const generateOrderId = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `AG-${datePart}-${randPart}`;
};

const restoreOrderStock = async (order) => {
  for (const item of order.items) {
    const updatedCrop = await Crop.findByIdAndUpdate(
      item.cropId,
      { $inc: { availableQuantityKg: item.quantityKg } },
      { new: true }
    );
    if (updatedCrop && updatedCrop.isPublished && updatedCrop.availableQuantityKg > 0) {
      updatedCrop.availability = 'available';
      await updatedCrop.save();
    }
  }
};

// @desc    Buyer: Place order(s) from cart or direct item list with atomic stock check
// @route   POST /api/orders
// @access  Private (Buyer)
const placeOrder = asyncHandler(async (req, res, next) => {
  const { deliveryAddress, paymentMethod = 'COD', directItems } = req.body;

  if (
    !deliveryAddress ||
    !deliveryAddress.recipientName ||
    !deliveryAddress.phone ||
    !deliveryAddress.street ||
    !deliveryAddress.city ||
    !deliveryAddress.state ||
    !deliveryAddress.pincode
  ) {
    return next(new AppError('Complete delivery address is required.', 400));
  }

  if (!['COD', 'RAZORPAY'].includes(paymentMethod)) {
    return next(new AppError('Invalid payment method. Choose COD or RAZORPAY.', 400));
  }

  let requestedItems = [];
  let fromCart = false;

  if (Array.isArray(directItems) && directItems.length > 0) {
    requestedItems = directItems.map((i) => ({
      cropId: i.cropId,
      quantityKg: Number(i.quantityKg),
    }));
  } else {
    const cart = await Cart.findOne({ buyerId: req.user._id });
    if (!cart || cart.items.length === 0) {
      return next(new AppError('Your cart is empty.', 400));
    }
    fromCart = true;
    requestedItems = cart.items.map((i) => ({
      cropId: i.cropId,
      quantityKg: Number(i.quantityKg),
    }));
  }

  if (requestedItems.some((i) => !i.cropId || Number.isNaN(i.quantityKg) || i.quantityKg <= 0)) {
    return next(new AppError('Invalid item quantity in order.', 400));
  }

  // Atomic stock decrement with rollback on any failure to prevent overselling
  const decremented = [];
  try {
    for (const reqItem of requestedItems) {
      const updatedCrop = await Crop.findOneAndUpdate(
        {
          _id: reqItem.cropId,
          status: 'approved',
          isPublished: true,
          approvedPrice: { $gt: 0 },
          availableQuantityKg: { $gte: reqItem.quantityKg },
        },
        {
          $inc: { availableQuantityKg: -reqItem.quantityKg },
        },
        { new: true }
      );

      if (!updatedCrop) {
        const existingCrop = await Crop.findById(reqItem.cropId);
        const name = existingCrop ? existingCrop.cropName : 'Selected crop';
        const avail = existingCrop ? existingCrop.availableQuantityKg : 0;
        throw new AppError(
          `Insufficient stock or unavailable listing for "${name}". Available: ${avail} kg.`,
          400
        );
      }

      if (updatedCrop.availableQuantityKg <= 0) {
        updatedCrop.availability = 'out_of_stock';
        await updatedCrop.save();
      }

      decremented.push({ crop: updatedCrop, quantityKg: reqItem.quantityKg });
    }
  } catch (err) {
    // Rollback any decrements already performed
    for (const d of decremented) {
      await Crop.findByIdAndUpdate(d.crop._id, {
        $inc: { availableQuantityKg: d.quantityKg },
        availability: 'available',
      });
    }
    return next(err);
  }

  // Group items by farmerId so each Order cleanly maps to a single farmer
  const byFarmer = {};
  for (const entry of decremented) {
    const fId = String(entry.crop.farmerId);
    if (!byFarmer[fId]) byFarmer[fId] = [];
    byFarmer[fId].push(entry);
  }

  const createdOrders = [];
  let grandTotal = 0;

  for (const farmerId of Object.keys(byFarmer)) {
    const entries = byFarmer[farmerId];
    const orderItems = entries.map(({ crop, quantityKg }) => {
      const itemTotal = Number((crop.approvedPrice * quantityKg).toFixed(2));
      return {
        cropId: crop._id,
        cropName: crop.cropName,
        variety: crop.variety,
        category: crop.category,
        image: crop.images?.[0]?.url || '',
        qualityGrade: crop.qualityGrade,
        quantityKg,
        pricePerKg: crop.approvedPrice,
        itemTotal,
      };
    });

    const subtotal = Number(
      orderItems.reduce((sum, item) => sum + item.itemTotal, 0).toFixed(2)
    );
    const deliveryCharge = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
    const totalAmount = Number((subtotal + deliveryCharge).toFixed(2));
    grandTotal += totalAmount;

    const initialStatus = paymentMethod === 'COD' ? 'Confirmed' : 'Pending';
    const order = await Order.create({
      orderId: generateOrderId(),
      buyerId: req.user._id,
      farmerId,
      items: orderItems,
      deliveryAddress,
      subtotal,
      deliveryCharge,
      totalAmount,
      paymentMethod,
      paymentStatus: 'Pending',
      paymentDetails: {
        mode: paymentMethod === 'COD' ? 'COD' : isRazorpayConfigured() ? 'razorpay' : 'simulated_test',
      },
      orderStatus: initialStatus,
      statusHistory: [
        {
          status: initialStatus,
          note:
            paymentMethod === 'COD'
              ? 'Order placed with Cash on Delivery'
              : 'Order created, awaiting online payment verification',
          updatedBy: req.user._id,
          updatedAt: new Date(),
        },
      ],
    });

    createdOrders.push(order);
  }

  let paymentOrder = null;
  if (paymentMethod === 'RAZORPAY') {
    paymentOrder = await createPaymentOrder({
      amountInRupees: grandTotal,
      receipt: createdOrders.map((o) => o.orderId).join(',').slice(0, 40),
    });

    await Order.updateMany(
      { _id: { $in: createdOrders.map((o) => o._id) } },
      { $set: { 'paymentDetails.razorpayOrderId': paymentOrder.razorpayOrderId } }
    );
  }

  if (fromCart) {
    await Cart.findOneAndUpdate({ buyerId: req.user._id }, { items: [] });
  }

  // Send notifications
  for (const order of createdOrders) {
    await Promise.all([
      createNotification({
        recipientId: order.farmerId,
        recipientRole: 'farmer',
        title: `New Order Received (${order.orderId})`,
        message: `${req.user.name} placed an order worth Rs ${order.subtotal.toLocaleString('en-IN')}.`,
        type: 'order',
        relatedId: order._id,
        link: '/farmer/sales',
      }),
      createNotification({
        recipientId: req.user._id,
        recipientRole: 'buyer',
        title:
          paymentMethod === 'COD'
            ? `Order Confirmed (${order.orderId})`
            : `Order Placed - Payment Pending (${order.orderId})`,
        message:
          paymentMethod === 'COD'
            ? `Your Cash on Delivery order ${order.orderId} is confirmed.`
            : `Complete online payment to confirm order ${order.orderId}.`,
        type: 'order',
        relatedId: order._id,
        link: '/buyer/orders',
      }),
    ]);
  }

  await notifyAdmins({
    title: `New Order Placed (${createdOrders.map((o) => o.orderId).join(', ')})`,
    message: `${req.user.name} placed ${createdOrders.length} order(s) totaling Rs ${grandTotal.toLocaleString('en-IN')}.`,
    type: 'order',
    relatedId: createdOrders[0]._id,
    link: '/admin/orders',
  });

  const refreshedOrders = await Order.find({
    _id: { $in: createdOrders.map((o) => o._id) },
  })
    .populate('farmerId', 'name phone address')
    .populate('buyerId', 'name email phone');

  res.status(201).json({
    success: true,
    message:
      paymentMethod === 'COD'
        ? 'Order placed and confirmed successfully.'
        : 'Order created. Please complete payment verification.',
    orders: refreshedOrders,
    paymentOrder,
  });
});

// @desc    Buyer: Simulated Razorpay Test Mode completion helper (only active when Razorpay keys are not set)
// @route   POST /api/orders/payment/test-complete
// @access  Private (Buyer)
const simulateTestPayment = asyncHandler(async (req, res, next) => {
  if (isRazorpayConfigured()) {
    return next(new AppError('Test payment simulation is disabled when live Razorpay keys are configured.', 400));
  }

  const { razorpayOrderId, outcome = 'success' } = req.body;
  if (!razorpayOrderId) {
    return next(new AppError('razorpayOrderId is required.', 400));
  }

  const orders = await Order.find({
    buyerId: req.user._id,
    'paymentDetails.razorpayOrderId': razorpayOrderId,
  });

  if (!orders.length) {
    return next(new AppError('Matching payment order not found.', 404));
  }

  if (outcome === 'fail') {
    await Order.updateMany(
      { _id: { $in: orders.map((o) => o._id) } },
      { $set: { paymentStatus: 'Failed' } }
    );
    return res.status(200).json({
      success: false,
      failed: true,
      message: 'Test payment declined by user.',
    });
  }

  const razorpayPaymentId = `pay_test_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
  const razorpaySignature = computeSignature(razorpayOrderId, razorpayPaymentId);

  res.status(200).json({
    success: true,
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
  });
});

// @desc    Buyer: Verify Razorpay payment signature before marking order Paid
// @route   POST /api/orders/payment/verify
// @access  Private (Buyer)
const verifyOrderPayment = asyncHandler(async (req, res, next) => {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

  const orders = await Order.find({
    buyerId: req.user._id,
    'paymentDetails.razorpayOrderId': razorpayOrderId,
  });

  if (!orders.length) {
    return next(new AppError('Matching order not found for payment verification.', 404));
  }

  const isValid = verifyPaymentSignature({
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
  });

  if (!isValid) {
    await Order.updateMany(
      { _id: { $in: orders.map((o) => o._id) } },
      { $set: { paymentStatus: 'Failed' } }
    );
    return next(new AppError('Payment signature verification failed. Payment marked as Failed.', 400));
  }

  for (const order of orders) {
    order.paymentStatus = 'Paid';
    order.orderStatus = order.orderStatus === 'Pending' ? 'Confirmed' : order.orderStatus;
    order.paymentDetails.razorpayPaymentId = razorpayPaymentId;
    order.paymentDetails.razorpaySignature = razorpaySignature;
    order.paymentDetails.verifiedAt = new Date();
    order.statusHistory.push({
      status: order.orderStatus,
      note: `Online payment verified (${razorpayPaymentId})`,
      updatedBy: req.user._id,
      updatedAt: new Date(),
    });
    await order.save();

    await Promise.all([
      createNotification({
        recipientId: order.buyerId,
        recipientRole: 'buyer',
        title: `Payment Completed (${order.orderId})`,
        message: `Payment of Rs ${order.totalAmount.toLocaleString('en-IN')} verified. Order ${order.orderId} is now Confirmed.`,
        type: 'payment',
        relatedId: order._id,
        link: '/buyer/orders',
      }),
      createNotification({
        recipientId: order.farmerId,
        recipientRole: 'farmer',
        title: `Order Payment Confirmed (${order.orderId})`,
        message: `Payment verified for order ${order.orderId}. Prepare harvest for dispatch.`,
        type: 'order',
        relatedId: order._id,
        link: '/farmer/sales',
      }),
    ]);
  }

  res.status(200).json({
    success: true,
    message: 'Payment verified and order confirmed successfully.',
    orders,
  });
});

// @desc    Get orders for current user (Buyer / Farmer / Admin)
// @route   GET /api/orders
// @access  Private
const getOrders = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const query = {};

  if (req.user.role === 'buyer') {
    query.buyerId = req.user._id;
  } else if (req.user.role === 'farmer') {
    query.farmerId = req.user._id;
  }

  if (status && status !== 'all') {
    query.orderStatus = status;
  }

  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [
      { orderId: regex },
      { 'items.cropName': regex },
      { 'deliveryAddress.city': regex },
    ];
  }

  const orders = await Order.find(query)
    .populate('buyerId', 'name email phone address')
    .populate('farmerId', 'name email phone address')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: orders.length,
    orders,
  });
});

// @desc    Buyer Dashboard statistics
// @route   GET /api/orders/buyer/dashboard
// @access  Private (Buyer)
const getBuyerDashboardStats = asyncHandler(async (req, res) => {
  const orders = await Order.find({ buyerId: req.user._id })
    .populate('farmerId', 'name')
    .sort({ createdAt: -1 });

  const totalOrders = orders.length;
  const activeOrders = orders.filter((o) =>
    ['Pending', 'Confirmed', 'Processing', 'Shipped'].includes(o.orderStatus)
  ).length;
  const completedOrders = orders.filter((o) => o.orderStatus === 'Delivered').length;
  const cancelledOrders = orders.filter((o) => o.orderStatus === 'Cancelled').length;
  const totalPurchaseAmount = orders
    .filter((o) => o.orderStatus !== 'Cancelled')
    .reduce((sum, o) => sum + o.totalAmount, 0);

  res.status(200).json({
    success: true,
    stats: {
      totalOrders,
      activeOrders,
      completedOrders,
      cancelledOrders,
      totalPurchaseAmount: Number(totalPurchaseAmount.toFixed(2)),
    },
    recentPurchases: orders.slice(0, 6),
  });
});

// @desc    Get single order by ID
// @route   GET /api/orders/:id
// @access  Private
const getOrderById = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id)
    .populate('buyerId', 'name email phone address')
    .populate('farmerId', 'name email phone address');

  if (!order) {
    return next(new AppError('Order not found.', 404));
  }

  const isBuyer = String(order.buyerId._id) === String(req.user._id);
  const isFarmer = String(order.farmerId._id) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';

  if (!isBuyer && !isFarmer && !isAdmin) {
    return next(new AppError('Not authorized to view this order.', 403));
  }

  res.status(200).json({
    success: true,
    order,
  });
});

// @desc    Admin: Update order status (and handle stock/earnings/notifications)
// @route   PUT /api/orders/:id/status
// @access  Private (Admin)
const updateOrderStatus = asyncHandler(async (req, res, next) => {
  const { orderStatus, paymentStatus, note = '' } = req.body;
  const validStatuses = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

  if (!validStatuses.includes(orderStatus)) {
    return next(new AppError('Invalid order status.', 400));
  }

  const order = await Order.findById(req.params.id);
  if (!order) {
    return next(new AppError('Order not found.', 404));
  }

  const prevStatus = order.orderStatus;
  if (prevStatus === 'Cancelled' && orderStatus !== 'Cancelled') {
    return next(new AppError('Cancelled orders cannot be reopened.', 400));
  }

  if (prevStatus === 'Delivered' && orderStatus === 'Cancelled') {
    return next(new AppError('Delivered orders cannot be cancelled.', 400));
  }

  if (orderStatus === 'Cancelled' && prevStatus !== 'Cancelled') {
    await restoreOrderStock(order);
    if (order.paymentStatus === 'Paid') {
      order.paymentStatus = 'Refunded';
    }
    order.cancellationReason = note || 'Cancelled by Administrator';
  }

  if (orderStatus === 'Delivered' && prevStatus !== 'Delivered') {
    if (order.paymentMethod === 'COD' && order.paymentStatus === 'Pending') {
      order.paymentStatus = 'Paid';
    }
    const qtySold = order.items.reduce((sum, i) => sum + i.quantityKg, 0);
    await FarmerProfile.findOneAndUpdate(
      { userId: order.farmerId },
      { $inc: { totalQuantitySoldKg: qtySold, totalEarnings: order.subtotal } },
      { upsert: true }
    );
  }

  if (paymentStatus && ['Pending', 'Paid', 'Failed', 'Refunded'].includes(paymentStatus)) {
    order.paymentStatus = paymentStatus;
  }

  order.orderStatus = orderStatus;
  order.statusHistory.push({
    status: orderStatus,
    note: note || `Order marked as ${orderStatus}`,
    updatedBy: req.user._id,
    updatedAt: new Date(),
  });

  await order.save();

  await Promise.all([
    createNotification({
      recipientId: order.buyerId,
      recipientRole: 'buyer',
      title: `Order ${orderStatus} (${order.orderId})`,
      message: `Your order ${order.orderId} status updated to ${orderStatus}.`,
      type: 'order',
      relatedId: order._id,
      link: '/buyer/orders',
    }),
    createNotification({
      recipientId: order.farmerId,
      recipientRole: 'farmer',
      title: `Order ${orderStatus} (${order.orderId})`,
      message: `Order ${order.orderId} status is now ${orderStatus}.`,
      type: 'order',
      relatedId: order._id,
      link: '/farmer/sales',
    }),
  ]);

  const populated = await Order.findById(order._id)
    .populate('buyerId', 'name email phone address')
    .populate('farmerId', 'name email phone address');

  res.status(200).json({
    success: true,
    message: `Order status updated to ${orderStatus}.`,
    order: populated,
  });
});

// @desc    Cancel eligible order & restore stock
// @route   PUT /api/orders/:id/cancel
// @access  Private (Buyer, Admin)
const cancelOrder = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    return next(new AppError('Order not found.', 404));
  }

  const isBuyer = String(order.buyerId) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';

  if (!isBuyer && !isAdmin) {
    return next(new AppError('Not authorized to cancel this order.', 403));
  }

  if (order.orderStatus === 'Cancelled') {
    return next(new AppError('Order is already cancelled.', 400));
  }

  if (isBuyer && !isAdmin && !['Pending', 'Confirmed'].includes(order.orderStatus)) {
    return next(
      new AppError(
        `Order cannot be cancelled once it is ${order.orderStatus}. Contact Admin for assistance.`,
        400
      )
    );
  }

  if (order.orderStatus === 'Delivered') {
    return next(new AppError('Delivered orders cannot be cancelled.', 400));
  }

  await restoreOrderStock(order);

  const reason = req.body.reason || (isAdmin ? 'Cancelled by Admin' : 'Cancelled by Buyer');
  order.orderStatus = 'Cancelled';
  order.cancellationReason = reason;
  if (order.paymentStatus === 'Paid') {
    order.paymentStatus = 'Refunded';
  }
  order.statusHistory.push({
    status: 'Cancelled',
    note: reason,
    updatedBy: req.user._id,
    updatedAt: new Date(),
  });
  await order.save();

  await Promise.all([
    createNotification({
      recipientId: order.buyerId,
      recipientRole: 'buyer',
      title: `Order Cancelled (${order.orderId})`,
      message: `Order ${order.orderId} has been cancelled. ${order.paymentStatus === 'Refunded' ? 'Refund initiated.' : ''}`,
      type: 'order',
      relatedId: order._id,
      link: '/buyer/orders',
    }),
    createNotification({
      recipientId: order.farmerId,
      recipientRole: 'farmer',
      title: `Order Cancelled (${order.orderId})`,
      message: `Order ${order.orderId} was cancelled and crop stock has been restored.`,
      type: 'order',
      relatedId: order._id,
      link: '/farmer/sales',
    }),
    notifyAdmins({
      title: `Order Cancelled (${order.orderId})`,
      message: `Order ${order.orderId} was cancelled (${reason}).`,
      type: 'order',
      relatedId: order._id,
      link: '/admin/orders',
    }),
  ]);

  res.status(200).json({
    success: true,
    message: 'Order cancelled and crop stock restored.',
    order,
  });
});

module.exports = {
  placeOrder,
  simulateTestPayment,
  verifyOrderPayment,
  getOrders,
  getBuyerDashboardStats,
  getOrderById,
  updateOrderStatus,
  cancelOrder,
};
