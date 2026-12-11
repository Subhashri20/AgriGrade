const Cart = require('../models/Cart');
const Crop = require('../models/Crop');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const FREE_DELIVERY_THRESHOLD = 2000;
const STANDARD_DELIVERY_FEE = 80;

const buildCartResponse = async (buyerId) => {
  let cart = await Cart.findOne({ buyerId }).populate({
    path: 'items.cropId',
    populate: { path: 'farmerId', select: 'name address phone' },
  });

  if (!cart) {
    cart = await Cart.create({ buyerId, items: [] });
  }

  // Filter out deleted or unpublished crops
  const validItems = cart.items.filter(
    (item) =>
      item.cropId &&
      item.cropId.status === 'approved' &&
      item.cropId.isPublished &&
      item.cropId.approvedPrice > 0
  );

  if (validItems.length !== cart.items.length) {
    cart.items = validItems.map((i) => ({
      cropId: i.cropId._id,
      quantityKg: i.quantityKg,
      addedAt: i.addedAt,
    }));
    await cart.save();
  }

  let subtotal = 0;
  const formattedItems = validItems.map((item) => {
    const crop = item.cropId;
    const pricePerKg = crop.approvedPrice || 0;
    const lineTotal = Number((pricePerKg * item.quantityKg).toFixed(2));
    subtotal += lineTotal;

    return {
      _id: item._id,
      cropId: crop._id,
      cropName: crop.cropName,
      variety: crop.variety,
      category: crop.category,
      qualityGrade: crop.qualityGrade,
      qualityScore: crop.qualityScore,
      image: crop.images?.[0]?.url || '',
      farmerId: crop.farmerId?._id,
      farmerName: crop.farmerId?.name || 'Farmer',
      location: crop.location,
      availableQuantityKg: crop.availableQuantityKg,
      pricePerKg,
      quantityKg: item.quantityKg,
      lineTotal,
    };
  });

  subtotal = Number(subtotal.toFixed(2));
  const deliveryCharge =
    formattedItems.length === 0
      ? 0
      : subtotal >= FREE_DELIVERY_THRESHOLD
      ? 0
      : STANDARD_DELIVERY_FEE;
  const totalAmount = Number((subtotal + deliveryCharge).toFixed(2));

  return {
    items: formattedItems,
    itemCount: formattedItems.length,
    totalQuantityKg: formattedItems.reduce((sum, i) => sum + i.quantityKg, 0),
    subtotal,
    deliveryCharge,
    freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
    totalAmount,
  };
};

// @desc    Get buyer cart
// @route   GET /api/cart
// @access  Private (Buyer)
const getCart = asyncHandler(async (req, res) => {
  const cart = await buildCartResponse(req.user._id);
  res.status(200).json({
    success: true,
    cart,
  });
});

// @desc    Add item to cart
// @route   POST /api/cart
// @access  Private (Buyer)
const addToCart = asyncHandler(async (req, res, next) => {
  const { cropId, quantityKg = 1 } = req.body;
  const qty = Number(quantityKg);

  if (!cropId || Number.isNaN(qty) || qty <= 0) {
    return next(new AppError('Valid cropId and positive quantity are required.', 400));
  }

  const crop = await Crop.findById(cropId);
  if (!crop || crop.status !== 'approved' || !crop.isPublished) {
    return next(new AppError('This crop is not available in the marketplace.', 404));
  }

  if (crop.availableQuantityKg <= 0) {
    return next(new AppError('This crop is currently out of stock.', 400));
  }

  let cart = await Cart.findOne({ buyerId: req.user._id });
  if (!cart) {
    cart = await Cart.create({ buyerId: req.user._id, items: [] });
  }

  const existingIndex = cart.items.findIndex(
    (item) => String(item.cropId) === String(cropId)
  );

  const nextQty =
    existingIndex > -1 ? cart.items[existingIndex].quantityKg + qty : qty;

  if (nextQty > crop.availableQuantityKg) {
    return next(
      new AppError(
        `Only ${crop.availableQuantityKg} kg available in stock for ${crop.cropName}.`,
        400
      )
    );
  }

  if (existingIndex > -1) {
    cart.items[existingIndex].quantityKg = nextQty;
  } else {
    cart.items.push({ cropId, quantityKg: nextQty });
  }

  await cart.save();
  const updatedCart = await buildCartResponse(req.user._id);

  res.status(200).json({
    success: true,
    message: `${crop.cropName} added to cart.`,
    cart: updatedCart,
  });
});

// @desc    Update cart item quantity
// @route   PUT /api/cart/:itemId
// @access  Private (Buyer)
const updateCartItem = asyncHandler(async (req, res, next) => {
  const qty = Number(req.body.quantityKg);
  if (Number.isNaN(qty) || qty <= 0) {
    return next(new AppError('Quantity must be at least 1 kg.', 400));
  }

  const cart = await Cart.findOne({ buyerId: req.user._id });
  if (!cart) {
    return next(new AppError('Cart not found.', 404));
  }

  const item = cart.items.id(req.params.itemId);
  if (!item) {
    return next(new AppError('Cart item not found.', 404));
  }

  const crop = await Crop.findById(item.cropId);
  if (!crop || crop.status !== 'approved' || !crop.isPublished) {
    return next(new AppError('This crop is no longer available.', 400));
  }

  if (qty > crop.availableQuantityKg) {
    return next(
      new AppError(
        `Requested quantity exceeds available stock (${crop.availableQuantityKg} kg).`,
        400
      )
    );
  }

  item.quantityKg = qty;
  await cart.save();

  const updatedCart = await buildCartResponse(req.user._id);
  res.status(200).json({
    success: true,
    message: 'Cart quantity updated.',
    cart: updatedCart,
  });
});

// @desc    Remove cart item
// @route   DELETE /api/cart/:itemId
// @access  Private (Buyer)
const removeCartItem = asyncHandler(async (req, res, next) => {
  const cart = await Cart.findOne({ buyerId: req.user._id });
  if (!cart) {
    return next(new AppError('Cart not found.', 404));
  }

  cart.items = cart.items.filter(
    (item) => String(item._id) !== req.params.itemId
  );
  await cart.save();

  const updatedCart = await buildCartResponse(req.user._id);
  res.status(200).json({
    success: true,
    message: 'Item removed from cart.',
    cart: updatedCart,
  });
});

// @desc    Clear buyer cart
// @route   DELETE /api/cart
// @access  Private (Buyer)
const clearCart = asyncHandler(async (req, res) => {
  await Cart.findOneAndUpdate({ buyerId: req.user._id }, { items: [] });
  const updatedCart = await buildCartResponse(req.user._id);
  res.status(200).json({
    success: true,
    message: 'Cart cleared.',
    cart: updatedCart,
  });
});

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
};
