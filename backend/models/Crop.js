const mongoose = require('mongoose');

const cropImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    storageType: { type: String, enum: ['local', 'cloudinary'], default: 'local' },
  },
  { _id: true }
);

const cropSchema = new mongoose.Schema(
  {
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    cropName: {
      type: String,
      required: [true, 'Crop name is required'],
      trim: true,
      maxlength: 120,
    },
    category: {
      type: String,
      required: [true, 'Crop category is required'],
      trim: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
    },
    variety: {
      type: String,
      required: [true, 'Crop variety is required'],
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      required: [true, 'Crop description is required'],
      trim: true,
      maxlength: 2000,
    },
    images: {
      type: [cropImageSchema],
      default: [],
    },
    // Original submitted quantity & unit
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0.1, 'Quantity must be greater than zero'],
    },
    unit: {
      type: String,
      enum: ['kg', 'quintal', 'ton'],
      default: 'kg',
    },
    // Standardized quantities in kg for consistent pricing and stock control
    totalQuantityKg: {
      type: Number,
      required: true,
      min: 0.1,
    },
    availableQuantityKg: {
      type: Number,
      required: true,
      min: 0,
    },
    harvestDate: {
      type: Date,
      required: [true, 'Harvest date is required'],
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      maxlength: 200,
    },
    expectedPrice: {
      type: Number,
      required: [true, 'Expected price per kg is required'],
      min: [1, 'Expected price must be at least 1'],
    },
    approvedPrice: {
      type: Number,
      min: 0,
      default: null,
    },
    pricingComments: {
      type: String,
      trim: true,
      default: '',
    },
    qualityGrade: {
      type: String,
      enum: ['A', 'B', 'C', null],
      default: null,
    },
    qualityScore: {
      type: Number,
      min: 0,
      max: 10,
      default: null,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
    },
    availability: {
      type: String,
      enum: ['available', 'out_of_stock', 'unpublished'],
      default: 'unpublished',
    },
    isPublished: {
      type: Boolean,
      default: false,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    // Future-ready hook metadata for optional image-based AI grading integration
    aiReadyMetadata: {
      inspectionMode: {
        type: String,
        enum: ['manual_admin', 'hybrid_future'],
        default: 'manual_admin',
      },
      aiPredictionEnabled: {
        type: Boolean,
        default: false,
      },
      featureVersion: {
        type: String,
        default: 'v1-manual',
      },
    },
  },
  {
    timestamps: true,
  }
);

cropSchema.index({ farmerId: 1, status: 1 });
cropSchema.index({ status: 1, isPublished: 1, availability: 1 });
cropSchema.index({ category: 1, qualityGrade: 1 });
cropSchema.index({ approvedPrice: 1 });
cropSchema.index({ cropName: 'text', variety: 'text', location: 'text', category: 'text' });

module.exports = mongoose.model('Crop', cropSchema);
