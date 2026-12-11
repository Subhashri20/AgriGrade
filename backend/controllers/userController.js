const User = require('../models/User');
const FarmerProfile = require('../models/FarmerProfile');
const BuyerProfile = require('../models/BuyerProfile');
const Crop = require('../models/Crop');
const Order = require('../models/Order');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Get current user profile + role profile
// @route   GET /api/users/profile
// @access  Private
const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('-password');
  let roleProfile = null;

  if (user.role === 'farmer') {
    roleProfile = await FarmerProfile.findOne({ userId: user._id });
  } else if (user.role === 'buyer') {
    roleProfile = await BuyerProfile.findOne({ userId: user._id });
  }

  res.status(200).json({
    success: true,
    user,
    profile: roleProfile,
  });
});

// @desc    Update current user profile + role profile
// @route   PUT /api/users/profile
// @access  Private
const updateProfile = asyncHandler(async (req, res, next) => {
  const { name, phone, address, farmerProfile, buyerProfile } = req.body;

  const user = await User.findById(req.user._id);
  if (!user) {
    return next(new AppError('User not found.', 404));
  }

  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (address !== undefined) user.address = address;
  await user.save();

  let roleProfile = null;
  if (user.role === 'farmer') {
    const updateData = {};
    if (farmerProfile) {
      if (farmerProfile.farmName !== undefined) updateData.farmName = farmerProfile.farmName;
      if (farmerProfile.farmLocation !== undefined) updateData.farmLocation = farmerProfile.farmLocation;
      if (farmerProfile.farmSizeAcres !== undefined) updateData.farmSizeAcres = Number(farmerProfile.farmSizeAcres) || 0;
      if (farmerProfile.farmingExperienceYears !== undefined) {
        updateData.farmingExperienceYears = Number(farmerProfile.farmingExperienceYears) || 0;
      }
      if (Array.isArray(farmerProfile.primaryCrops)) {
        updateData.primaryCrops = farmerProfile.primaryCrops;
      }
      if (farmerProfile.bio !== undefined) updateData.bio = farmerProfile.bio;
      if (farmerProfile.bankDetails) {
        updateData.bankDetails = farmerProfile.bankDetails;
      }
    }
    roleProfile = await FarmerProfile.findOneAndUpdate(
      { userId: user._id },
      { $set: updateData },
      { new: true, upsert: true }
    );
  } else if (user.role === 'buyer') {
    const updateData = {};
    if (buyerProfile) {
      if (buyerProfile.businessName !== undefined) updateData.businessName = buyerProfile.businessName;
      if (buyerProfile.buyerType !== undefined) updateData.buyerType = buyerProfile.buyerType;
      if (buyerProfile.gstNumber !== undefined) updateData.gstNumber = buyerProfile.gstNumber;
      if (Array.isArray(buyerProfile.preferredCategories)) {
        updateData.preferredCategories = buyerProfile.preferredCategories;
      }
      if (Array.isArray(buyerProfile.deliveryAddresses)) {
        updateData.deliveryAddresses = buyerProfile.deliveryAddresses;
      }
    }
    roleProfile = await BuyerProfile.findOneAndUpdate(
      { userId: user._id },
      { $set: updateData },
      { new: true, upsert: true }
    );
  }

  const sanitizedUser = await User.findById(user._id).select('-password');

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    user: sanitizedUser,
    profile: roleProfile,
  });
});

// @desc    Buyer: Manage delivery addresses (add/update/delete/set default)
// @route   POST /api/users/addresses
// @access  Private (Buyer)
const addDeliveryAddress = asyncHandler(async (req, res, next) => {
  const { label, recipientName, phone, street, city, state, pincode, isDefault } = req.body;

  if (!recipientName || !phone || !street || !city || !state || !pincode) {
    return next(new AppError('All address fields are required.', 400));
  }

  let profile = await BuyerProfile.findOne({ userId: req.user._id });
  if (!profile) {
    profile = await BuyerProfile.create({ userId: req.user._id, deliveryAddresses: [] });
  }

  if (isDefault) {
    profile.deliveryAddresses.forEach((addr) => {
      addr.isDefault = false;
    });
  }

  profile.deliveryAddresses.push({
    label: label || 'Delivery',
    recipientName,
    phone,
    street,
    city,
    state,
    pincode,
    isDefault: Boolean(isDefault) || profile.deliveryAddresses.length === 0,
  });

  await profile.save();

  res.status(201).json({
    success: true,
    message: 'Delivery address added.',
    deliveryAddresses: profile.deliveryAddresses,
  });
});

// @desc    Buyer: Delete delivery address
// @route   DELETE /api/users/addresses/:addressId
// @access  Private (Buyer)
const deleteDeliveryAddress = asyncHandler(async (req, res, next) => {
  const profile = await BuyerProfile.findOne({ userId: req.user._id });
  if (!profile) {
    return next(new AppError('Buyer profile not found.', 404));
  }

  profile.deliveryAddresses = profile.deliveryAddresses.filter(
    (addr) => String(addr._id) !== req.params.addressId
  );

  if (
    profile.deliveryAddresses.length > 0 &&
    !profile.deliveryAddresses.some((a) => a.isDefault)
  ) {
    profile.deliveryAddresses[0].isDefault = true;
  }

  await profile.save();

  res.status(200).json({
    success: true,
    message: 'Delivery address removed.',
    deliveryAddresses: profile.deliveryAddresses,
  });
});

// @desc    Admin: Get all users (with search & role filter)
// @route   GET /api/users
// @access  Private (Admin)
const getAllUsers = asyncHandler(async (req, res) => {
  const { role, search, status } = req.query;
  const query = {};

  if (role && ['farmer', 'buyer', 'admin'].includes(role)) {
    query.role = role;
  }

  if (status === 'active') query.isActive = true;
  if (status === 'inactive') query.isActive = false;

  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ name: regex }, { email: regex }, { phone: regex }, { address: regex }];
  }

  const users = await User.find(query).select('-password').sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: users.length,
    users,
  });
});

// @desc    Admin: Get single user full details
// @route   GET /api/users/:id
// @access  Private (Admin)
const getUserById = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id).select('-password');
  if (!user) {
    return next(new AppError('User not found.', 404));
  }

  let profile = null;
  let stats = {};

  if (user.role === 'farmer') {
    profile = await FarmerProfile.findOne({ userId: user._id });
    const [cropsCount, approvedCount, ordersCount] = await Promise.all([
      Crop.countDocuments({ farmerId: user._id }),
      Crop.countDocuments({ farmerId: user._id, status: 'approved' }),
      Order.countDocuments({ farmerId: user._id }),
    ]);
    stats = { cropsCount, approvedCount, ordersCount };
  } else if (user.role === 'buyer') {
    profile = await BuyerProfile.findOne({ userId: user._id });
    const orders = await Order.find({ buyerId: user._id });
    const totalSpent = orders
      .filter((o) => o.orderStatus !== 'Cancelled')
      .reduce((sum, o) => sum + o.totalAmount, 0);
    stats = { ordersCount: orders.length, totalSpent };
  }

  res.status(200).json({
    success: true,
    user,
    profile,
    stats,
  });
});

// @desc    Admin: Activate or deactivate user account
// @route   PUT /api/users/:id/status
// @access  Private (Admin)
const toggleUserStatus = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id).select('-password');
  if (!user) {
    return next(new AppError('User not found.', 404));
  }

  if (String(user._id) === String(req.user._id)) {
    return next(new AppError('You cannot deactivate your own admin account.', 400));
  }

  const nextState =
    typeof req.body.isActive === 'boolean' ? req.body.isActive : !user.isActive;
  user.isActive = nextState;
  await user.save();

  res.status(200).json({
    success: true,
    message: `User account ${user.isActive ? 'activated' : 'deactivated'} successfully.`,
    user,
  });
});

module.exports = {
  getProfile,
  updateProfile,
  addDeliveryAddress,
  deleteDeliveryAddress,
  getAllUsers,
  getUserById,
  toggleUserStatus,
};
