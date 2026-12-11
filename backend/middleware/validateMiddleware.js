const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const combined = errors
      .array()
      .map((e) => e.msg)
      .join(', ');
    return next(new AppError(combined, 400));
  }
  next();
};

module.exports = validateRequest;
