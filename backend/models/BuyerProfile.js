const mongoose = require('mongoose');

const deliveryAddressSchema = new mongoose.Schema(
  {
    label: {
      type: String,
      trim: true,
      default: 'Home',
    },
    recipientName: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    street: {
      type: String,
      required: true,
      trim: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    state: {
      type: String,
      required: true,
      trim: true,
    },
    pincode: {
      type: String,
      required: true,
      trim: true,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
  },
  { _id: true }
);

const buyerProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    businessName: {
      type: String,
      trim: true,
      default: '',
    },
    buyerType: {
      type: String,
      enum: ['Individual', 'Wholesaler', 'Retailer', 'Food Processor', 'Exporter'],
      default: 'Individual',
    },
    gstNumber: {
      type: String,
      trim: true,
      default: '',
    },
    deliveryAddresses: [deliveryAddressSchema],
    preferredCategories: [
      {
        type: String,
        trim: true,
      },
    ],
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('BuyerProfile', buyerProfileSchema);
