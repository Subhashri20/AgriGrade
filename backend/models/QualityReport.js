const mongoose = require('mongoose');

const qualityReportSchema = new mongoose.Schema(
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
    freshnessScore: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
    },
    appearanceScore: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
    },
    sizeScore: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
    },
    damageScore: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
    },
    cleanlinessScore: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
    },
    overallScore: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
    },
    assignedGrade: {
      type: String,
      enum: ['A', 'B', 'C', 'Rejected'],
      required: true,
    },
    decision: {
      type: String,
      enum: ['approved', 'rejected'],
      required: true,
    },
    comments: {
      type: String,
      trim: true,
      default: '',
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
    },
    thresholdsSnapshot: {
      gradeAMin: { type: Number, default: 8.0 },
      gradeBMin: { type: Number, default: 6.0 },
      gradeCMin: { type: Number, default: 4.0 },
    },
    inspectedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

qualityReportSchema.index({ cropId: 1, inspectedAt: -1 });
qualityReportSchema.index({ assignedGrade: 1 });

module.exports = mongoose.model('QualityReport', qualityReportSchema);
