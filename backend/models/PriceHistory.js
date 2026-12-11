const mongoose = require('mongoose');

const priceHistorySchema = new mongoose.Schema(
  {
    cropId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Crop',
      required: true,
    },
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    expectedPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    previousApprovedPrice: {
      type: Number,
      default: null,
    },
    approvedPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    priceDifference: {
      type: Number,
      required: true,
    },
    totalCropValue: {
      type: Number,
      required: true,
      min: 0,
    },
    qualityGrade: {
      type: String,
      enum: ['A', 'B', 'C', null],
      default: null,
    },
    comments: {
      type: String,
      trim: true,
      default: '',
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

priceHistorySchema.index({ cropId: 1, changedAt: -1 });

module.exports = mongoose.model('PriceHistory', priceHistorySchema);
