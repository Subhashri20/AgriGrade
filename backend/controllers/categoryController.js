const Category = require('../models/Category');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Get all categories
// @route   GET /api/categories
// @access  Public
const getCategories = asyncHandler(async (req, res) => {
  const { includeInactive } = req.query;
  const query = includeInactive === 'true' ? {} : { isActive: true };
  const categories = await Category.find(query).sort({ name: 1 });

  res.status(200).json({
    success: true,
    count: categories.length,
    categories,
  });
});

// @desc    Create category
// @route   POST /api/categories
// @access  Private (Admin)
const createCategory = asyncHandler(async (req, res, next) => {
  const { name, description, suggestedPriceMin, suggestedPriceMax } = req.body;
  if (!name || !name.trim()) {
    return next(new AppError('Category name is required.', 400));
  }

  const exists = await Category.findOne({ name: new RegExp(`^${name.trim()}$`, 'i') });
  if (exists) {
    return next(new AppError('A category with this name already exists.', 409));
  }

  const category = await Category.create({
    name: name.trim(),
    description: description ? description.trim() : '',
    suggestedPriceMin: Number(suggestedPriceMin) || 10,
    suggestedPriceMax: Number(suggestedPriceMax) || 200,
  });

  res.status(201).json({
    success: true,
    message: 'Category created successfully.',
    category,
  });
});

// @desc    Update category
// @route   PUT /api/categories/:id
// @access  Private (Admin)
const updateCategory = asyncHandler(async (req, res, next) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    return next(new AppError('Category not found.', 404));
  }

  const { name, description, suggestedPriceMin, suggestedPriceMax, isActive } = req.body;
  if (name !== undefined) category.name = name.trim();
  if (description !== undefined) category.description = description.trim();
  if (suggestedPriceMin !== undefined) category.suggestedPriceMin = Number(suggestedPriceMin);
  if (suggestedPriceMax !== undefined) category.suggestedPriceMax = Number(suggestedPriceMax);
  if (typeof isActive === 'boolean') category.isActive = isActive;

  await category.save();

  res.status(200).json({
    success: true,
    message: 'Category updated successfully.',
    category,
  });
});

// @desc    Delete category
// @route   DELETE /api/categories/:id
// @access  Private (Admin)
const deleteCategory = asyncHandler(async (req, res, next) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    return next(new AppError('Category not found.', 404));
  }

  await category.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Category deleted successfully.',
  });
});

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
