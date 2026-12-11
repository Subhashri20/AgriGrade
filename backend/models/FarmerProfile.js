const mongoose = require('mongoose');

const farmerProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    farmName: {
      type: String,
      trim: true,
      default: '',
    },
    farmLocation: {
      type: String,
      trim: true,
      default: '',
    },
    farmSizeAcres: {
      type: Number,
      min: 0,
      default: 0,
    },
    farmingExperienceYears: {
      type: Number,
      min: 0,
      default: 0,
    },
    primaryCrops: [
      {
        type: String,
        trim: true,
      },
    ],
    bio: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    bankDetails: {
      accountHolderName: { type: String, trim: true, default: '' },
      accountNumber: { type: String, trim: true, default: '' },
      ifscCode: { type: String, trim: true, default: '' },
      upiId: { type: String, trim: true, default: '' },
    },
    totalQuantitySoldKg: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalEarnings: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('FarmerProfile', farmerProfileSchema);
