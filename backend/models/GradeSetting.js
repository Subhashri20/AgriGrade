const mongoose = require('mongoose');

const gradeSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
    },
    gradeAMin: {
      type: Number,
      default: 8.0,
      min: 1,
      max: 10,
    },
    gradeBMin: {
      type: Number,
      default: 6.0,
      min: 1,
      max: 10,
    },
    gradeCMin: {
      type: Number,
      default: 4.0,
      min: 1,
      max: 10,
    },
    gradeAMultiplier: {
      type: Number,
      default: 1.15,
      min: 0.5,
    },
    gradeBMultiplier: {
      type: Number,
      default: 1.0,
      min: 0.5,
    },
    gradeCMultiplier: {
      type: Number,
      default: 0.85,
      min: 0.3,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('GradeSetting', gradeSettingSchema);
