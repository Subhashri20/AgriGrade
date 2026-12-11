const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const FarmerProfile = require('../models/FarmerProfile');
const BuyerProfile = require('../models/BuyerProfile');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendEmail, isEmailConfigured } = require('../services/emailService');
const { notifyAdmins } = require('../services/notificationService');

const signToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });
};

const sendTokenResponse = (user, statusCode, res, message = 'Success') => {
  const token = signToken(user._id);
  const isProd = process.env.NODE_ENV === 'production';

  const cookieOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'strict' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };

  const userObj = {
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    address: user.address,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };

  res.status(statusCode).cookie('token', token, cookieOptions).json({
    success: true,
    message,
    user: userObj,
  });
};

// @desc    Register Farmer or Buyer
// @route   POST /api/auth/register
// @access  Public
const register = asyncHandler(async (req, res, next) => {
  const { name, email, phone, password, confirmPassword, address, role } = req.body;

  if (role === 'admin') {
    return next(
      new AppError(
        'Admin accounts cannot be created through public registration.',
        403
      )
    );
  }

  if (!['farmer', 'buyer'].includes(role)) {
    return next(new AppError('Role must be either farmer or buyer.', 400));
  }

  if (password !== confirmPassword) {
    return next(new AppError('Password and confirm password do not match.', 400));
  }

  const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
  if (existingUser) {
    return next(new AppError('An account with this email already exists.', 409));
  }

  const user = await User.create({
    name,
    email: email.toLowerCase().trim(),
    phone,
    password,
    role,
    address,
  });

  if (role === 'farmer') {
    await FarmerProfile.create({
      userId: user._id,
      farmLocation: address,
    });
  } else if (role === 'buyer') {
    await BuyerProfile.create({
      userId: user._id,
      deliveryAddresses: [
        {
          label: 'Primary',
          recipientName: name,
          phone,
          street: address,
          city: '',
          state: '',
          pincode: '',
          isDefault: true,
        },
      ],
    });
  }

  await notifyAdmins({
    title: `New ${role === 'farmer' ? 'Farmer' : 'Buyer'} Registered`,
    message: `${user.name} (${user.email}) joined AgriGrade as a ${role}.`,
    type: 'user',
    relatedId: user._id,
    link: '/admin/users',
  });

  sendTokenResponse(user, 201, res, 'Account registered successfully.');
});

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return next(new AppError('Please provide both email and password.', 400));
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user) {
    return next(new AppError('Invalid email or password.', 401));
  }

  if (!user.isActive) {
    return next(
      new AppError('Your account is currently deactivated. Please contact Admin.', 403)
    );
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return next(new AppError('Invalid email or password.', 401));
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  sendTokenResponse(user, 200, res, 'Logged in successfully.');
});

// @desc    Logout user & clear HttpOnly cookie
// @route   POST /api/auth/logout
// @access  Public
const logout = asyncHandler(async (req, res) => {
  const isProd = process.env.NODE_ENV === 'production';
  res.cookie('token', '', {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'strict' : 'lax',
    expires: new Date(0),
  });

  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
});

// @desc    Get current authenticated user
// @route   GET /api/auth/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
  let profile = null;
  if (req.user.role === 'farmer') {
    profile = await FarmerProfile.findOne({ userId: req.user._id });
  } else if (req.user.role === 'buyer') {
    profile = await BuyerProfile.findOne({ userId: req.user._id });
  }

  res.status(200).json({
    success: true,
    user: req.user,
    profile,
  });
});

// @desc    Forgot password
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = asyncHandler(async (req, res, next) => {
  const { email } = req.body;
  if (!email) {
    return next(new AppError('Please provide your registered email address.', 400));
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user) {
    // Return generic response to prevent user enumeration
    return res.status(200).json({
      success: true,
      message: 'If an account with that email exists, password reset instructions have been sent.',
    });
  }

  const resetToken = user.getResetPasswordToken();
  await user.save({ validateBeforeSave: false });

  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const resetUrl = `${frontendUrl}/reset-password?token=${resetToken}`;

  const message = `You requested a password reset for AgriGrade. Open this link to set a new password (valid for 15 minutes):\n\n${resetUrl}`;

  try {
    await sendEmail({
      to: user.email,
      subject: 'AgriGrade Password Reset Request',
      text: message,
      html: `<p>You requested a password reset for <strong>AgriGrade</strong>.</p><p><a href="${resetUrl}">Reset Password</a> (valid for 15 minutes)</p><p>Token: <code>${resetToken}</code></p>`,
    });
  } catch (err) {
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save({ validateBeforeSave: false });
    return next(new AppError('Failed to send reset email. Please try again later.', 500));
  }

  res.status(200).json({
    success: true,
    message: 'If an account with that email exists, password reset instructions have been sent.',
    ...(process.env.NODE_ENV === 'development' && !isEmailConfigured()
      ? { devResetToken: resetToken, devResetUrl: resetUrl }
      : {}),
  });
});

// @desc    Reset password using token
// @route   POST /api/auth/reset-password
// @access  Public
const resetPassword = asyncHandler(async (req, res, next) => {
  const { token, password, confirmPassword } = req.body;

  if (!token || !password) {
    return next(new AppError('Reset token and new password are required.', 400));
  }

  if (confirmPassword !== undefined && password !== confirmPassword) {
    return next(new AppError('Password and confirm password do not match.', 400));
  }

  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: Date.now() },
  }).select('+password');

  if (!user) {
    return next(new AppError('Invalid or expired password reset token.', 400));
  }

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password has been reset successfully. You can now log in.',
  });
});

// @desc    Change password for authenticated user
// @route   PUT /api/auth/change-password
// @access  Private
const changePassword = asyncHandler(async (req, res, next) => {
  const { currentPassword, newPassword, confirmNewPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return next(new AppError('Current password and new password are required.', 400));
  }

  if (confirmNewPassword !== undefined && newPassword !== confirmNewPassword) {
    return next(new AppError('New passwords do not match.', 400));
  }

  const user = await User.findById(req.user._id).select('+password');
  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    return next(new AppError('Current password is incorrect.', 401));
  }

  user.password = newPassword;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password changed successfully.',
  });
});

module.exports = {
  register,
  login,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
  changePassword,
};
