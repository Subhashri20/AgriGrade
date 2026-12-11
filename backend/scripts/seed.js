require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const FarmerProfile = require('../models/FarmerProfile');
const BuyerProfile = require('../models/BuyerProfile');
const Category = require('../models/Category');
const Crop = require('../models/Crop');
const QualityReport = require('../models/QualityReport');
const PriceHistory = require('../models/PriceHistory');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Notification = require('../models/Notification');
const GradeSetting = require('../models/GradeSetting');

const seedDatabase = async () => {
  await connectDB();

  console.log('Clearing existing AgriGrade collections...');
  await Promise.all([
    User.deleteMany({}),
    FarmerProfile.deleteMany({}),
    BuyerProfile.deleteMany({}),
    Category.deleteMany({}),
    Crop.deleteMany({}),
    QualityReport.deleteMany({}),
    PriceHistory.deleteMany({}),
    Order.deleteMany({}),
    Cart.deleteMany({}),
    Notification.deleteMany({}),
    GradeSetting.deleteMany({}),
  ]);

  await GradeSetting.create({
    key: 'default',
    gradeAMin: 8.0,
    gradeBMin: 6.0,
    gradeCMin: 4.0,
    gradeAMultiplier: 1.15,
    gradeBMultiplier: 1.0,
    gradeCMultiplier: 0.85,
  });

  // 1. Users
  const admin = await User.create({
    name: 'Vikram Deshmukh',
    email: 'admin@agrigrade.com',
    phone: '+91 9800000001',
    password: 'Admin@123',
    role: 'admin',
    address: 'AgriGrade Quality Control Center, Pune, Maharashtra',
  });

  const farmer1 = await User.create({
    name: 'Ramesh Patel',
    email: 'farmer1@agrigrade.com',
    phone: '+91 9811111111',
    password: 'Farmer@123',
    role: 'farmer',
    address: 'Sehore District, Madhya Pradesh',
  });

  const farmer2 = await User.create({
    name: 'Suresh Reddy',
    email: 'farmer2@agrigrade.com',
    phone: '+91 9822222222',
    password: 'Farmer@123',
    role: 'farmer',
    address: 'Guntur District, Andhra Pradesh',
  });

  const buyer1 = await User.create({
    name: 'Ananya Sharma',
    email: 'buyer1@agrigrade.com',
    phone: '+91 9833333333',
    password: 'Buyer@123',
    role: 'buyer',
    address: 'Andheri West, Mumbai, Maharashtra',
  });

  const buyer2 = await User.create({
    name: 'Karan Mehta',
    email: 'buyer2@agrigrade.com',
    phone: '+91 9844444444',
    password: 'Buyer@123',
    role: 'buyer',
    address: 'Indiranagar, Bengaluru, Karnataka',
  });

  // 2. Role Profiles
  await FarmerProfile.create([
    {
      userId: farmer1._id,
      farmName: 'Patel Heritage Farms',
      farmLocation: 'Sehore, Madhya Pradesh',
      farmSizeAcres: 18.5,
      farmingExperienceYears: 14,
      primaryCrops: ['Sharbati Wheat', 'Basmati Rice', 'Soybean'],
      bio: 'Practicing sustainable and low-residue grain cultivation for 14 years.',
      totalQuantitySoldKg: 200,
      totalEarnings: 12400,
    },
    {
      userId: farmer2._id,
      farmName: 'Krishna Delta Agro',
      farmLocation: 'Guntur, Andhra Pradesh',
      farmSizeAcres: 12,
      farmingExperienceYears: 9,
      primaryCrops: ['Red Chilli', 'Turmeric', 'Tomatoes'],
      bio: 'Specializing in high-aroma spices and fresh vegetables.',
      totalQuantitySoldKg: 0,
      totalEarnings: 0,
    },
  ]);

  await BuyerProfile.create([
    {
      userId: buyer1._id,
      businessName: 'FreshBasket Retail Pvt Ltd',
      buyerType: 'Retailer',
      gstNumber: '27AABCU9603R1ZM',
      deliveryAddresses: [
        {
          label: 'Mumbai Warehouse',
          recipientName: 'Ananya Sharma',
          phone: '+91 9833333333',
          street: 'Plot 42, MIDC Andheri West',
          city: 'Mumbai',
          state: 'Maharashtra',
          pincode: '400053',
          isDefault: true,
        },
      ],
    },
    {
      userId: buyer2._id,
      businessName: 'Mehta Foods & Spices',
      buyerType: 'Wholesaler',
      deliveryAddresses: [
        {
          label: 'Bengaluru Hub',
          recipientName: 'Karan Mehta',
          phone: '+91 9844444444',
          street: '100 Feet Road, Indiranagar',
          city: 'Bengaluru',
          state: 'Karnataka',
          pincode: '560038',
          isDefault: true,
        },
      ],
    },
  ]);

  // 3. Categories
  const categories = await Category.create([
    { name: 'Grains & Cereals', description: 'Wheat, rice, maize, millets', suggestedPriceMin: 25, suggestedPriceMax: 120 },
    { name: 'Pulses & Legumes', description: 'Lentils, chickpeas, moong, toor', suggestedPriceMin: 60, suggestedPriceMax: 180 },
    { name: 'Fresh Vegetables', description: 'Tomatoes, onions, potatoes, greens', suggestedPriceMin: 15, suggestedPriceMax: 90 },
    { name: 'Fruits', description: 'Mangoes, bananas, apples, citrus', suggestedPriceMin: 30, suggestedPriceMax: 250 },
    { name: 'Spices & Herbs', description: 'Turmeric, chilli, cumin, coriander', suggestedPriceMin: 90, suggestedPriceMax: 450 },
    { name: 'Oilseeds', description: 'Soybean, mustard, groundnut', suggestedPriceMin: 45, suggestedPriceMax: 150 },
  ]);

  const catMap = Object.fromEntries(categories.map((c) => [c.name, c._id]));

  // 4. Crops
  const wheat = await Crop.create({
    farmerId: farmer1._id,
    cropName: 'Sharbati Wheat',
    category: 'Grains & Cereals',
    categoryId: catMap['Grains & Cereals'],
    variety: 'MP-306',
    description: 'Sun-dried golden Sharbati wheat harvested at optimal moisture with uniform grain size.',
    images: [
      { url: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=900&q=80', storageType: 'local' },
    ],
    quantity: 10,
    unit: 'quintal',
    totalQuantityKg: 1000,
    availableQuantityKg: 800,
    harvestDate: new Date('2026-11-15'),
    location: 'Sehore, Madhya Pradesh',
    expectedPrice: 54,
    approvedPrice: 62,
    pricingComments: 'Grade A premium grain uniformity; +15% quality premium applied.',
    qualityGrade: 'A',
    qualityScore: 9.0,
    status: 'approved',
    availability: 'available',
    isPublished: true,
  });

  const rice = await Crop.create({
    farmerId: farmer1._id,
    cropName: 'Basmati Rice',
    category: 'Grains & Cereals',
    categoryId: catMap['Grains & Cereals'],
    variety: 'Pusa 1121',
    description: 'Aged aromatic long-grain Basmati paddy milled and cleaned for wholesale buyers.',
    images: [
      { url: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=900&q=80', storageType: 'local' },
    ],
    quantity: 500,
    unit: 'kg',
    totalQuantityKg: 500,
    availableQuantityKg: 450,
    harvestDate: new Date('2026-11-10'),
    location: 'Sehore, Madhya Pradesh',
    expectedPrice: 85,
    approvedPrice: 92,
    pricingComments: 'Excellent aroma and grain length.',
    qualityGrade: 'A',
    qualityScore: 8.6,
    status: 'approved',
    availability: 'available',
    isPublished: true,
  });

  const turmeric = await Crop.create({
    farmerId: farmer2._id,
    cropName: 'Salem Turmeric Fingers',
    category: 'Spices & Herbs',
    categoryId: catMap['Spices & Herbs'],
    variety: 'Curcuma Longa',
    description: 'High-curcumin polished turmeric fingers suitable for spice processors and retailers.',
    images: [
      { url: 'https://images.unsplash.com/photo-1615485500704-8e990f9900f7?auto=format&fit=crop&w=900&q=80', storageType: 'local' },
    ],
    quantity: 300,
    unit: 'kg',
    totalQuantityKg: 300,
    availableQuantityKg: 300,
    harvestDate: new Date('2026-11-20'),
    location: 'Guntur, Andhra Pradesh',
    expectedPrice: 135,
    approvedPrice: 135,
    pricingComments: 'Good quality Grade B standard market rate.',
    qualityGrade: 'B',
    qualityScore: 7.4,
    status: 'approved',
    availability: 'available',
    isPublished: true,
  });

  await Crop.create({
    farmerId: farmer2._id,
    cropName: 'Guntur Red Chilli',
    category: 'Spices & Herbs',
    categoryId: catMap['Spices & Herbs'],
    variety: 'Teja S17',
    description: 'Freshly harvested sun-dried Teja red chillies awaiting quality inspection.',
    images: [
      { url: 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?auto=format&fit=crop&w=900&q=80', storageType: 'local' },
    ],
    quantity: 250,
    unit: 'kg',
    totalQuantityKg: 250,
    availableQuantityKg: 250,
    harvestDate: new Date('2026-12-01'),
    location: 'Guntur, Andhra Pradesh',
    expectedPrice: 180,
    status: 'pending',
    availability: 'unpublished',
    isPublished: false,
  });

  const rejectedCrop = await Crop.create({
    farmerId: farmer1._id,
    cropName: 'Hybrid Maize',
    category: 'Grains & Cereals',
    categoryId: catMap['Grains & Cereals'],
    variety: 'Yellow Dent',
    description: 'Feed-grade yellow maize lot.',
    images: [],
    quantity: 400,
    unit: 'kg',
    totalQuantityKg: 400,
    availableQuantityKg: 400,
    harvestDate: new Date('2026-10-25'),
    location: 'Sehore, Madhya Pradesh',
    expectedPrice: 28,
    qualityGrade: null,
    qualityScore: 3.4,
    status: 'rejected',
    rejectionReason: 'Moisture content too high and visible cob damage exceeded acceptable threshold.',
    availability: 'unpublished',
    isPublished: false,
  });

  // 5. Quality Reports & Price History
  await QualityReport.create([
    {
      cropId: wheat._id,
      adminId: admin._id,
      freshnessScore: 9,
      appearanceScore: 9,
      sizeScore: 9,
      damageScore: 9,
      cleanlinessScore: 9,
      overallScore: 9.0,
      assignedGrade: 'A',
      decision: 'approved',
      comments: 'Uniform golden grains, zero foreign matter.',
    },
    {
      cropId: rice._id,
      adminId: admin._id,
      freshnessScore: 8,
      appearanceScore: 9,
      sizeScore: 9,
      damageScore: 8,
      cleanlinessScore: 9,
      overallScore: 8.6,
      assignedGrade: 'A',
      decision: 'approved',
      comments: 'Clean long grains with strong natural aroma.',
    },
    {
      cropId: turmeric._id,
      adminId: admin._id,
      freshnessScore: 8,
      appearanceScore: 7,
      sizeScore: 7,
      damageScore: 8,
      cleanlinessScore: 7,
      overallScore: 7.4,
      assignedGrade: 'B',
      decision: 'approved',
      comments: 'Good color; minor size variation across fingers.',
    },
    {
      cropId: rejectedCrop._id,
      adminId: admin._id,
      freshnessScore: 4,
      appearanceScore: 3,
      sizeScore: 4,
      damageScore: 3,
      cleanlinessScore: 3,
      overallScore: 3.4,
      assignedGrade: 'Rejected',
      decision: 'rejected',
      comments: 'Needs further drying and sorting.',
      rejectionReason: 'Moisture content too high and visible cob damage exceeded acceptable threshold.',
    },
  ]);

  await PriceHistory.create([
    {
      cropId: wheat._id,
      adminId: admin._id,
      expectedPrice: 54,
      previousApprovedPrice: null,
      approvedPrice: 62,
      priceDifference: 8,
      totalCropValue: 62000,
      qualityGrade: 'A',
      comments: 'Grade A premium applied',
    },
    {
      cropId: rice._id,
      adminId: admin._id,
      expectedPrice: 85,
      previousApprovedPrice: null,
      approvedPrice: 92,
      priceDifference: 7,
      totalCropValue: 46000,
      qualityGrade: 'A',
      comments: 'Premium Basmati market rate',
    },
    {
      cropId: turmeric._id,
      adminId: admin._id,
      expectedPrice: 135,
      previousApprovedPrice: null,
      approvedPrice: 135,
      priceDifference: 0,
      totalCropValue: 40500,
      qualityGrade: 'B',
      comments: 'Approved at expected rate',
    },
  ]);

  // 6. Sample Orders
  await Order.create([
    {
      orderId: 'AG-20261201-SEED01',
      buyerId: buyer1._id,
      farmerId: farmer1._id,
      items: [
        {
          cropId: wheat._id,
          cropName: wheat.cropName,
          variety: wheat.variety,
          category: wheat.category,
          image: wheat.images[0].url,
          qualityGrade: 'A',
          quantityKg: 200,
          pricePerKg: 62,
          itemTotal: 12400,
        },
      ],
      deliveryAddress: {
        label: 'Mumbai Warehouse',
        recipientName: 'Ananya Sharma',
        phone: '+91 9833333333',
        street: 'Plot 42, MIDC Andheri West',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400053',
      },
      subtotal: 12400,
      deliveryCharge: 0,
      totalAmount: 12400,
      paymentMethod: 'RAZORPAY',
      paymentStatus: 'Paid',
      orderStatus: 'Delivered',
      statusHistory: [
        { status: 'Pending', note: 'Order placed', updatedBy: buyer1._id },
        { status: 'Confirmed', note: 'Payment verified', updatedBy: buyer1._id },
        { status: 'Delivered', note: 'Delivered to Mumbai Warehouse', updatedBy: admin._id },
      ],
    },
    {
      orderId: 'AG-20261205-SEED02',
      buyerId: buyer2._id,
      farmerId: farmer1._id,
      items: [
        {
          cropId: rice._id,
          cropName: rice.cropName,
          variety: rice.variety,
          category: rice.category,
          image: rice.images[0].url,
          qualityGrade: 'A',
          quantityKg: 50,
          pricePerKg: 92,
          itemTotal: 4600,
        },
      ],
      deliveryAddress: {
        label: 'Bengaluru Hub',
        recipientName: 'Karan Mehta',
        phone: '+91 9844444444',
        street: '100 Feet Road, Indiranagar',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560038',
      },
      subtotal: 4600,
      deliveryCharge: 0,
      totalAmount: 4600,
      paymentMethod: 'COD',
      paymentStatus: 'Pending',
      orderStatus: 'Confirmed',
      statusHistory: [
        { status: 'Confirmed', note: 'COD order confirmed', updatedBy: buyer2._id },
      ],
    },
  ]);

  // 7. Sample Notifications
  await Notification.create([
    {
      recipientId: farmer1._id,
      recipientRole: 'farmer',
      title: 'Crop Approved - Grade A',
      message: 'Your Sharbati Wheat passed inspection with 9.0/10 and Grade A.',
      type: 'inspection',
      link: '/farmer/crops',
    },
    {
      recipientId: admin._id,
      recipientRole: 'admin',
      title: 'Pending Inspection: Guntur Red Chilli',
      message: 'Suresh Reddy submitted 250 kg of Guntur Red Chilli for quality inspection.',
      type: 'crop',
      link: '/admin/inspections',
    },
    {
      recipientId: buyer2._id,
      recipientRole: 'buyer',
      title: 'Order Confirmed (AG-20261205-SEED02)',
      message: 'Your Basmati Rice order is confirmed and being prepared.',
      type: 'order',
      link: '/buyer/orders',
    },
  ]);

  console.log('\n=== AgriGrade Seed Completed Successfully ===');
  console.log('Admin  : admin@agrigrade.com   / Admin@123');
  console.log('Farmer1: farmer1@agrigrade.com / Farmer@123');
  console.log('Farmer2: farmer2@agrigrade.com / Farmer@123');
  console.log('Buyer1 : buyer1@agrigrade.com  / Buyer@123');
  console.log('Buyer2 : buyer2@agrigrade.com  / Buyer@123\n');

  await mongoose.disconnect();
};

seedDatabase().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
