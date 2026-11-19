import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectDB } from './config/db.js';
import {
  User,
  CustomerProfile,
  Vendor,
  DeliveryPartner,
  Train,
  Station,
  TrainRoute,
  FoodCategory,
  FoodItem,
  SystemSetting,
  Order,
  Ledger,
  CommissionTransaction,
  Banner,
  CmsPage
} from './models/index.js';
import { logger } from './utils/logger.js';
import { generateOrderNumber, hashString } from './utils/helpers.js';

async function seed() {
  await connectDB();
  logger.info('Purging existing database collections for fresh seed...');

  await Promise.all([
    User.deleteMany(),
    CustomerProfile.deleteMany(),
    Vendor.deleteMany(),
    DeliveryPartner.deleteMany(),
    Train.deleteMany(),
    Station.deleteMany(),
    TrainRoute.deleteMany(),
    FoodCategory.deleteMany(),
    FoodItem.deleteMany(),
    SystemSetting.deleteMany(),
    Order.deleteMany(),
    Ledger.deleteMany(),
    CommissionTransaction.deleteMany(),
    Banner.deleteMany(),
    CmsPage.deleteMany()
  ]);

  logger.info('Seeding System Settings...');
  await SystemSetting.create({
    key: 'GLOBAL_SETTINGS',
    general: {
      brandName: 'Pavitra Jain Meals',
      altBrandName: 'Jain Rail Bhojan',
      tagline: 'Shuddh Jain Bhojan, Ab Har Railway Safar Mein.',
      contactEmail: 'support@pavitrajainmeals.com',
      contactPhone: '+91 98200 12345',
      fssaiLicense: '10023022001234',
      address: 'Central Railway Station Road, New Delhi - 110001'
    },
    financial: {
      defaultCommissionPercent: 20,
      vendorSharePercent: 80,
      platformFeePaise: 1000,
      deliveryFeePaise: 5000,
      deliveryPartnerSharePaise: 3500,
      gstPercent: 5
    },
    bookingRules: {
      minAdvanceBookingMinutes: 60,
      defaultPrepBufferMinutes: 25,
      defaultPackingBufferMinutes: 5,
      defaultTravelBufferMinutes: 20,
      minSafetyBufferMinutes: 15,
      maxOrdersPerHourPerVendor: 25
    },
    roundpay: {
      baseUrl: 'https://api.roundpay.net',
      apiKeyMasked: 'RP_LIVE_9988****',
      usernameMasked: 'pavitra_rail_****',
      isMockMode: true
    }
  });

  logger.info('Seeding Super Admin & Staff users...');
  const salt = await bcrypt.genSalt(10);
  const adminPasswordHash = await bcrypt.hash('AdminPassword@2026', salt);

  const superAdmin = await User.create({
    phone: ENV.ADMIN_PHONE || '8319955741',
    email: ENV.ADMIN_EMAIL || 'admin@pavitrajainmeals.com',
    password: adminPasswordHash,
    name: 'Pramod Jain (Super Admin)',
    role: 'SUPER_ADMIN',
    permissions: ['ALL_PERMISSIONS'],
    isActive: true
  });

  const opsManager = await User.create({
    phone: '9820022222',
    email: 'operations@pavitrajainmeals.com',
    password: adminPasswordHash,
    name: 'Vikas Shah (Operations Lead)',
    role: 'OPERATIONS_MANAGER',
    permissions: ['ORDERS_MANAGE', 'DELIVERIES_MANAGE', 'TRAINS_MANAGE'],
    isActive: true
  });

  const financeManager = await User.create({
    phone: '9820033333',
    email: 'finance@pavitrajainmeals.com',
    password: adminPasswordHash,
    name: 'Meena Kothari (Finance Head)',
    role: 'FINANCE_MANAGER',
    permissions: ['SETTLEMENTS_MANAGE', 'REFUNDS_MANAGE', 'LEDGERS_VIEW'],
    isActive: true
  });

  logger.info('Seeding Stations Master...');
  const stationsData = [
    { stationCode: 'NDLS', stationName: 'New Delhi', city: 'New Delhi', state: 'Delhi', platforms: 16, coordinates: [77.2217, 28.6427] },
    { stationCode: 'KOTA', stationName: 'Kota Junction', city: 'Kota', state: 'Rajasthan', platforms: 6, coordinates: [75.8362, 25.1818] },
    { stationCode: 'RTM', stationName: 'Ratlam Junction', city: 'Ratlam', state: 'Madhya Pradesh', platforms: 7, coordinates: [75.0416, 23.3315] },
    { stationCode: 'BRC', stationName: 'Vadodara Junction', city: 'Vadodara', state: 'Gujarat', platforms: 7, coordinates: [73.1812, 22.3072] },
    { stationCode: 'ST', stationName: 'Surat', city: 'Surat', state: 'Gujarat', platforms: 4, coordinates: [72.8407, 21.2035] },
    { stationCode: 'BVI', stationName: 'Borivali', city: 'Mumbai', state: 'Maharashtra', platforms: 8, coordinates: [72.8569, 19.2288] },
    { stationCode: 'MMCT', stationName: 'Mumbai Central', city: 'Mumbai', state: 'Maharashtra', platforms: 5, coordinates: [72.8194, 18.9696] },
    { stationCode: 'BPL', stationName: 'Bhopal Junction', city: 'Bhopal', state: 'Madhya Pradesh', platforms: 6, coordinates: [77.4126, 23.2599] },
    { stationCode: 'ET', stationName: 'Itarsi Junction', city: 'Itarsi', state: 'Madhya Pradesh', platforms: 8, coordinates: [77.7554, 22.6139] },
    { stationCode: 'NGP', stationName: 'Nagpur Junction', city: 'Nagpur', state: 'Maharashtra', platforms: 8, coordinates: [79.0882, 21.1458] }
  ];

  for (const s of stationsData) {
    await Station.create({
      stationCode: s.stationCode,
      stationName: s.stationName,
      city: s.city,
      state: s.state,
      location: { type: 'Point', coordinates: s.coordinates },
      platforms: s.platforms,
      isActive: true
    });
  }

  logger.info('Seeding Trains Master & Routes...');
  const rajdhani = await Train.create({
    trainNumber: '12952',
    trainName: 'New Delhi - Mumbai Central Tejas Rajdhani Express',
    trainType: 'Rajdhani Express',
    sourceStation: 'NDLS',
    destinationStation: 'MMCT',
    operatingDays: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
    isActive: true
  });

  const rajdhaniRoute = [
    { trainNumber: '12952', stationCode: 'NDLS', stationName: 'New Delhi', sequence: 1, scheduledArrival: 'START', scheduledDeparture: '16:55', haltMinutes: 0, distanceKm: 0, dayOffset: 0 },
    { trainNumber: '12952', stationCode: 'KOTA', stationName: 'Kota Junction', sequence: 2, scheduledArrival: '21:30', scheduledDeparture: '21:40', haltMinutes: 10, distanceKm: 465, dayOffset: 0 },
    { trainNumber: '12952', stationCode: 'RTM', stationName: 'Ratlam Junction', sequence: 3, scheduledArrival: '00:27', scheduledDeparture: '00:30', haltMinutes: 3, distanceKm: 731, dayOffset: 1 },
    { trainNumber: '12952', stationCode: 'BRC', stationName: 'Vadodara Junction', sequence: 4, scheduledArrival: '03:40', scheduledDeparture: '03:50', haltMinutes: 10, distanceKm: 992, dayOffset: 1 },
    { trainNumber: '12952', stationCode: 'ST', stationName: 'Surat', sequence: 5, scheduledArrival: '05:13', scheduledDeparture: '05:18', haltMinutes: 5, distanceKm: 1122, dayOffset: 1 },
    { trainNumber: '12952', stationCode: 'BVI', stationName: 'Borivali', sequence: 6, scheduledArrival: '07:40', scheduledDeparture: '07:42', haltMinutes: 2, distanceKm: 1355, dayOffset: 1 },
    { trainNumber: '12952', stationCode: 'MMCT', stationName: 'Mumbai Central', sequence: 7, scheduledArrival: '08:35', scheduledDeparture: 'DEST', haltMinutes: 0, distanceKm: 1385, dayOffset: 1 }
  ];

  for (const r of rajdhaniRoute) {
    await TrainRoute.create(r);
  }

  const keralaExpress = await Train.create({
    trainNumber: '12626',
    trainName: 'Kerala SF Express',
    trainType: 'Superfast Express',
    sourceStation: 'NDLS',
    destinationStation: 'NGP',
    operatingDays: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
    isActive: true
  });

  const keralaRoute = [
    { trainNumber: '12626', stationCode: 'NDLS', stationName: 'New Delhi', sequence: 1, scheduledArrival: 'START', scheduledDeparture: '20:10', haltMinutes: 0, distanceKm: 0, dayOffset: 0 },
    { trainNumber: '12626', stationCode: 'BPL', stationName: 'Bhopal Junction', sequence: 2, scheduledArrival: '05:20', scheduledDeparture: '05:25', haltMinutes: 5, distanceKm: 702, dayOffset: 1 },
    { trainNumber: '12626', stationCode: 'ET', stationName: 'Itarsi Junction', sequence: 3, scheduledArrival: '07:00', scheduledDeparture: '07:10', haltMinutes: 10, distanceKm: 794, dayOffset: 1 },
    { trainNumber: '12626', stationCode: 'NGP', stationName: 'Nagpur Junction', sequence: 4, scheduledArrival: '11:45', scheduledDeparture: 'DEST', haltMinutes: 0, distanceKm: 1092, dayOffset: 1 }
  ];

  for (const r of keralaRoute) {
    await TrainRoute.create(r);
  }

  logger.info('Seeding Food Categories...');
  const catThali = await FoodCategory.create({ name: 'Jain Thali', slug: 'jain-thali', description: 'Complete traditional pure Satvik meal boxes', sortOrder: 1 });
  const catBreakfast = await FoodCategory.create({ name: 'Breakfast', slug: 'breakfast', description: 'Fresh morning snacks, poha, upma and milk items', sortOrder: 2 });
  const catLunch = await FoodCategory.create({ name: 'Lunch', slug: 'lunch', description: 'Wholesome दोपहर ka भोजन', sortOrder: 3 });
  const catDinner = await FoodCategory.create({ name: 'Dinner', slug: 'dinner', description: 'Light satvik evening meals', sortOrder: 4 });
  const catMini = await FoodCategory.create({ name: 'Mini Meal', slug: 'mini-meal', description: 'Single person portion meals', sortOrder: 5 });
  const catSnacks = await FoodCategory.create({ name: 'Travel Snacks', slug: 'travel-snacks', description: 'Crispy mathri, khakhra, bhujia and travel bites', sortOrder: 6 });
  const catSweets = await FoodCategory.create({ name: 'Sweets', slug: 'sweets', description: 'Pure mawa and dry fruit sweets', sortOrder: 7 });
  const catFasting = await FoodCategory.create({ name: 'Fasting Food', slug: 'fasting-food', description: 'Tithi and vrat special food', sortOrder: 8 });

  logger.info('Seeding Verified Jain Kitchen Vendors...');
  // Vendor 1: Bhopal & Itarsi
  const vendorUser1 = await User.create({
    phone: '9820044441',
    email: 'mahavir.kitchen@example.com',
    name: 'Suresh Kumar Jain',
    role: 'VENDOR'
  });

  const vendor1 = await Vendor.create({
    user: vendorUser1._id,
    kitchenName: 'Shri Mahavir Pure Jain Bhojanalaya',
    ownerName: 'Suresh Kumar Jain',
    status: 'APPROVED',
    fssaiNumber: '11522001000123',
    fssaiExpiry: new Date(Date.now() + 365 * 24 * 3600 * 1000),
    deliveryStations: ['BPL', 'ET'],
    address: {
      street: 'Opposite Railway Platform 1, Station Road',
      city: 'Bhopal',
      state: 'Madhya Pradesh',
      pincode: '462001',
      location: { type: 'Point', coordinates: [77.4126, 23.2599] }
    },
    jainDeclaration: {
      noOnionGarlic: true,
      noRootVegetables: true,
      pureSatvik: true,
      separateUtensils: true,
      signedByOwner: true,
      verifiedByAdmin: true
    },
    cookingCapacity: {
      maxOrdersPerHour: 30,
      dailyCapacity: 150,
      defaultPrepTimeMinutes: 20,
      defaultPackingTimeMinutes: 5,
      stationTravelBufferMinutes: 15
    },
    operatingHours: {
      isOpen: true,
      openTime: '06:00',
      closeTime: '23:00'
    },
    commissionRatePercent: 20,
    rating: { average: 4.9, count: 48 }
  });

  // Vendor 2: Kota & Ratlam
  const vendorUser2 = await User.create({
    phone: '9820044442',
    email: 'ahimsa.rasoi@example.com',
    name: 'Rajendra Sethi',
    role: 'VENDOR'
  });

  const vendor2 = await Vendor.create({
    user: vendorUser2._id,
    kitchenName: 'Ahimsa Rasoi Satvik Kitchen',
    ownerName: 'Rajendra Sethi',
    status: 'APPROVED',
    fssaiNumber: '12221002000456',
    deliveryStations: ['KOTA', 'RTM'],
    address: {
      street: 'Near Kota Junction Gate 2',
      city: 'Kota',
      state: 'Rajasthan',
      pincode: '324002',
      location: { type: 'Point', coordinates: [75.8362, 25.1818] }
    },
    jainDeclaration: {
      noOnionGarlic: true,
      noRootVegetables: true,
      pureSatvik: true,
      separateUtensils: true,
      signedByOwner: true,
      verifiedByAdmin: true
    },
    cookingCapacity: {
      maxOrdersPerHour: 25,
      dailyCapacity: 120,
      defaultPrepTimeMinutes: 20,
      defaultPackingTimeMinutes: 5,
      stationTravelBufferMinutes: 15
    },
    operatingHours: {
      isOpen: true,
      openTime: '07:00',
      closeTime: '23:30'
    },
    commissionRatePercent: 20,
    rating: { average: 4.8, count: 35 }
  });

  // Vendor 3: New Delhi (NDLS)
  const vendorUser3 = await User.create({
    phone: '9820044443',
    email: 'pavitra.delhi@example.com',
    name: 'Ashok Bagmar',
    role: 'VENDOR'
  });

  const vendor3 = await Vendor.create({
    user: vendorUser3._id,
    kitchenName: 'Pavitra Jain Rasoi (Delhi Hub)',
    ownerName: 'Ashok Bagmar',
    status: 'APPROVED',
    fssaiNumber: '10020001000789',
    deliveryStations: ['NDLS'],
    address: {
      street: 'Pahar Ganj Railway Link Road',
      city: 'New Delhi',
      state: 'Delhi',
      pincode: '110055',
      location: { type: 'Point', coordinates: [77.2217, 28.6427] }
    },
    jainDeclaration: {
      noOnionGarlic: true,
      noRootVegetables: true,
      pureSatvik: true,
      separateUtensils: true,
      signedByOwner: true,
      verifiedByAdmin: true
    },
    cookingCapacity: {
      maxOrdersPerHour: 40,
      dailyCapacity: 200,
      defaultPrepTimeMinutes: 25,
      defaultPackingTimeMinutes: 5,
      stationTravelBufferMinutes: 20
    },
    operatingHours: {
      isOpen: true,
      openTime: '06:00',
      closeTime: '23:00'
    },
    commissionRatePercent: 20,
    rating: { average: 4.9, count: 82 }
  });

  logger.info('Seeding Pure Jain Food Items...');
  const foodItems = [
    {
      vendor: vendor1._id,
      category: catThali._id,
      name: 'Pavitra Shahi Jain Thali',
      description: 'Pure satvik thali with Paneer Butter Masala (no onion, no garlic), Dal Tadka, Jeera Rice, 4 Butter Phulkas, fresh cucumber salad & Gulab Jamun.',
      ingredients: ['Fresh Paneer', 'Fresh Tomatoes', 'Cashew Paste', 'Pure Desi Ghee', 'Cumin', 'Wheat Flour', 'Mawa'],
      pricePaise: 35000, // ₹350
      discountPricePaise: 29900, // ₹299
      prepTimeMinutes: 20,
      jainTags: ['Pure Satvik', 'No Onion', 'No Garlic', 'No Root Vegetables', 'Temple Style', 'Homemade'],
      isFeatured: true,
      imageUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=800&q=80',
      portionSize: '1 Executive Thali (Serves 1)'
    },
    {
      vendor: vendor1._id,
      category: catMini._id,
      name: 'Jain Dal Khichdi Bowl with Chhaas',
      description: 'Digestive moong dal khichdi prepared with desi ghee and roasted cumin, served with homemade spiced buttermilk (chhaas).',
      ingredients: ['Moong Dal', 'Basmati Rice', 'Desi Ghee', 'Curd', 'Cumin', 'Rock Salt'],
      pricePaise: 18000, // ₹180
      discountPricePaise: 16000, // ₹160
      prepTimeMinutes: 15,
      jainTags: ['Pure Satvik', 'No Onion', 'No Garlic', 'No Root Vegetables', 'Homemade', 'Less Oil'],
      isFeatured: true,
      imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800&q=80',
      portionSize: '500g Khichdi + 250ml Chhaas'
    },
    {
      vendor: vendor1._id,
      category: catBreakfast._id,
      name: 'Indori Jain Poha with Roasted Peanuts',
      description: 'Steamed flattened rice flavored with turmeric, fennel seeds, roasted peanuts, topped with fresh coriander (prepared without potatoes or onions).',
      ingredients: ['Flattened Rice (Poha)', 'Groundnuts', 'Fennel Seeds', 'Green Chili', 'Lemon', 'Mustard Seeds'],
      pricePaise: 9000, // ₹90
      discountPricePaise: 8000, // ₹80
      prepTimeMinutes: 10,
      jainTags: ['Pure Satvik', 'No Onion', 'No Garlic', 'No Root Vegetables', 'Homemade'],
      isFeatured: false,
      imageUrl: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=800&q=80',
      portionSize: '250g Box'
    },
    {
      vendor: vendor2._id,
      category: catThali._id,
      name: 'Rajasthani Jain Dal Baati Churma',
      description: 'Authentic 4 baked baatis dipped in pure desi ghee, pancharatna jain dal, and rich almond churma.',
      ingredients: ['Wheat Flour', 'Desi Ghee', 'Mixed Lentils', 'Almonds', 'Cardamom', 'Jaggery/Sugar'],
      pricePaise: 38000, // ₹380
      discountPricePaise: 34000, // ₹340
      prepTimeMinutes: 25,
      jainTags: ['Pure Satvik', 'No Onion', 'No Garlic', 'No Root Vegetables', 'Swamivatsalya'],
      isFeatured: true,
      imageUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=800&q=80',
      portionSize: '4 Baatis + Dal + Churma'
    },
    {
      vendor: vendor2._id,
      category: catFasting._id,
      name: 'Upvas Sabudana Khichdi (Sendha Namak)',
      description: 'Vrat/Fasting special tapioca pearls sautéed in ghee with crushed roasted peanuts and Himalayan pink rock salt.',
      ingredients: ['Sabudana', 'Peanuts', 'Sendha Namak (Rock Salt)', 'Green Chili', 'Desi Ghee'],
      pricePaise: 16000, // ₹160
      discountPricePaise: 14000, // ₹140
      prepTimeMinutes: 12,
      jainTags: ['Pure Satvik', 'No Onion', 'No Garlic', 'No Root Vegetables', 'Fasting Food'],
      isFeatured: true,
      imageUrl: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=800&q=80',
      portionSize: '300g'
    },
    {
      vendor: vendor3._id,
      category: catThali._id,
      name: 'Swamivatsalya Delux Jain Thali (Delhi Special)',
      description: 'Grand festive thali: Matar Paneer (Jain), Kadhai Malai Kofta (Jain, banana based), Dal Makhani (no onion garlic), Peas Pulao, 4 Tandoori Rotis, Gulab Jamun & Mukhwas.',
      ingredients: ['Raw Banana', 'Paneer', 'Green Peas', 'Cream', 'Desi Ghee', 'Wheat', 'Basmati Rice'],
      pricePaise: 42000, // ₹420
      discountPricePaise: 38000, // ₹380
      prepTimeMinutes: 25,
      jainTags: ['Pure Satvik', 'No Onion', 'No Garlic', 'No Root Vegetables', 'Swamivatsalya', 'Temple Style'],
      isFeatured: true,
      imageUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=800&q=80',
      portionSize: 'Deluxe Multi-Compartment Box'
    },
    {
      vendor: vendor3._id,
      category: catSweets._id,
      name: 'Pure Kaju Katli (250g)',
      description: 'Melt-in-mouth cashew fudge prepared purely with Goanese cashews and sugar syrup (No silver vark).',
      ingredients: ['Cashew Nuts (Kaju)', 'Sugar', 'Cardamom', 'Desi Ghee'],
      pricePaise: 28000, // ₹280
      discountPricePaise: 25000, // ₹250
      prepTimeMinutes: 5,
      jainTags: ['Pure Satvik', 'No Onion', 'No Garlic', 'No Root Vegetables'],
      isFeatured: false,
      imageUrl: 'https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?w=800&q=80',
      portionSize: '250 grams Box'
    }
  ];

  for (const item of foodItems) {
    await FoodItem.create({
      ...item,
      isAvailable: true,
      approvalStatus: 'APPROVED'
    });
  }

  logger.info('Seeding Delivery Partners...');
  // Delivery Partner 1: Bhopal
  const dpUser1 = await User.create({
    phone: '9820055551',
    name: 'Rajesh Jain',
    role: 'DELIVERY_PARTNER'
  });

  const dp1 = await DeliveryPartner.create({
    user: dpUser1._id,
    fullName: 'Rajesh Jain',
    status: 'APPROVED',
    isOnline: true,
    preferredStations: ['BPL', 'ET'],
    vehicle: {
      vehicleType: 'Motorcycle',
      vehicleNumber: 'MP-04-AB-1234',
      drivingLicenseNumber: 'MP0420200012345'
    },
    currentLocation: {
      type: 'Point',
      coordinates: [77.4126, 23.2599] // Bhopal Junction
    },
    dutyStatus: 'AVAILABLE',
    rating: { average: 4.9, count: 64 },
    totalDeliveries: 42,
    earningsPaise: {
      total: 147000, // ₹1,470
      pendingSettlement: 52500, // ₹525
      paid: 94500
    }
  });

  // Delivery Partner 2: Kota
  const dpUser2 = await User.create({
    phone: '9820055552',
    name: 'Amit Shah',
    role: 'DELIVERY_PARTNER'
  });

  const dp2 = await DeliveryPartner.create({
    user: dpUser2._id,
    fullName: 'Amit Shah',
    status: 'APPROVED',
    isOnline: true,
    preferredStations: ['KOTA'],
    vehicle: {
      vehicleType: 'Scooter',
      vehicleNumber: 'RJ-20-XY-5678',
      drivingLicenseNumber: 'RJ2020210056789'
    },
    currentLocation: {
      type: 'Point',
      coordinates: [75.8362, 25.1818] // Kota Junction
    },
    dutyStatus: 'AVAILABLE',
    rating: { average: 5.0, count: 28 },
    totalDeliveries: 28,
    earningsPaise: {
      total: 98000,
      pendingSettlement: 35000,
      paid: 63000
    }
  });

  // Delivery Partner 3: New Delhi
  const dpUser3 = await User.create({
    phone: '9820055553',
    name: 'Sunil Mehta',
    role: 'DELIVERY_PARTNER'
  });

  const dp3 = await DeliveryPartner.create({
    user: dpUser3._id,
    fullName: 'Sunil Mehta',
    status: 'APPROVED',
    isOnline: true,
    preferredStations: ['NDLS'],
    vehicle: {
      vehicleType: 'EV',
      vehicleNumber: 'DL-1C-ZZ-9900',
      drivingLicenseNumber: 'DL0120190099887'
    },
    currentLocation: {
      type: 'Point',
      coordinates: [77.2217, 28.6427] // NDLS
    },
    dutyStatus: 'AVAILABLE',
    rating: { average: 4.8, count: 50 },
    totalDeliveries: 50,
    earningsPaise: {
      total: 175000,
      pendingSettlement: 70000,
      paid: 105000
    }
  });

  logger.info('Seeding Sample Customer & Live Orders...');
  const customerUser = await User.create({
    phone: '9820099999',
    email: 'passenger@example.com',
    name: 'Gautam Chand Jain',
    role: 'CUSTOMER'
  });

  await CustomerProfile.create({
    user: customerUser._id,
    dietaryPreferences: ['Pure Satvik', 'No Onion No Garlic', 'No Root Vegetables']
  });

  // Sample Order 1: Delivered
  const sampleOrder1 = await Order.create({
    orderNumber: generateOrderNumber(),
    customer: customerUser._id,
    vendor: vendor1._id,
    deliveryPartner: dp1._id,
    trainNumber: '12626',
    trainName: 'Kerala SF Express',
    deliveryStationCode: 'BPL',
    deliveryStationName: 'Bhopal Junction',
    coach: 'B2',
    seat: '45',
    passengerName: 'Gautam Chand Jain',
    passengerPhone: '9820099999',
    journeyDate: new Date(),
    expectedArrival: '05:20',
    scheduledArrival: '05:20',
    currentDelayMinutes: 0,
    items: [
      {
        foodItem: (await FoodItem.findOne({ vendor: vendor1._id, isFeatured: true }))._id,
        name: 'Pavitra Shahi Jain Thali',
        quantity: 2,
        pricePaise: 29900,
        subtotalPaise: 59800,
        specialInstructions: 'Please provide extra phulka without butter if possible'
      }
    ],
    pricing: {
      foodSubtotalPaise: 59800,
      platformCommissionPercent: 20,
      platformCommissionPaise: 11960,
      vendorPayablePaise: 47840,
      deliveryFeePaise: 5000,
      deliveryPartnerPayablePaise: 3500,
      platformFeePaise: 1000,
      taxPaise: 648,
      discountPaise: 0,
      totalPayablePaise: 66448
    },
    orderStatus: 'DELIVERED',
    statusHistory: [
      { status: 'ORDER_PLACED', timestamp: new Date(Date.now() - 3 * 3600 * 1000), changedBy: 'CUSTOMER' },
      { status: 'PAYMENT_CONFIRMED', timestamp: new Date(Date.now() - 2.9 * 3600 * 1000), changedBy: 'PAYMENT_GATEWAY' },
      { status: 'VENDOR_ACCEPTED', timestamp: new Date(Date.now() - 2.8 * 3600 * 1000), changedBy: 'VENDOR' },
      { status: 'PREPARING', timestamp: new Date(Date.now() - 2.5 * 3600 * 1000), changedBy: 'VENDOR' },
      { status: 'PACKED', timestamp: new Date(Date.now() - 1.8 * 3600 * 1000), changedBy: 'VENDOR' },
      { status: 'READY_FOR_PICKUP', timestamp: new Date(Date.now() - 1.7 * 3600 * 1000), changedBy: 'VENDOR' },
      { status: 'PICKED_UP', timestamp: new Date(Date.now() - 1.2 * 3600 * 1000), changedBy: 'DELIVERY_PARTNER' },
      { status: 'ARRIVED_AT_STATION', timestamp: new Date(Date.now() - 0.5 * 3600 * 1000), changedBy: 'DELIVERY_PARTNER' },
      { status: 'DELIVERED', timestamp: new Date(Date.now() - 0.2 * 3600 * 1000), changedBy: 'DELIVERY_PARTNER' }
    ],
    paymentStatus: 'PAID',
    payment: {
      gateway: 'RAZORPAY_MOCK',
      transactionId: 'pay_live_mock_7788',
      paidAt: new Date(Date.now() - 2.9 * 3600 * 1000)
    },
    deliveryOTP: {
      code: hashString('4521'),
      devDisplayOtp: '4521',
      isVerified: true,
      verifiedAt: new Date(Date.now() - 0.2 * 3600 * 1000)
    },
    vendorPickupOTP: {
      code: hashString('9182'),
      devDisplayOtp: '9182',
      isVerified: true
    }
  });

  // Sample Order 2: Active In Transit
  const sampleOrder2 = await Order.create({
    orderNumber: generateOrderNumber(),
    customer: customerUser._id,
    vendor: vendor2._id,
    deliveryPartner: dp2._id,
    trainNumber: '12952',
    trainName: 'Tejas Rajdhani Express',
    deliveryStationCode: 'KOTA',
    deliveryStationName: 'Kota Junction',
    coach: 'B3',
    seat: '24',
    passengerName: 'Gautam Chand Jain',
    passengerPhone: '9820099999',
    journeyDate: new Date(),
    expectedArrival: '21:30',
    scheduledArrival: '21:30',
    currentDelayMinutes: 0,
    items: [
      {
        foodItem: (await FoodItem.findOne({ vendor: vendor2._id, name: /Dal Baati/ }))._id,
        name: 'Rajasthani Jain Dal Baati Churma',
        quantity: 1,
        pricePaise: 34000,
        subtotalPaise: 34000
      }
    ],
    pricing: {
      foodSubtotalPaise: 34000,
      platformCommissionPercent: 20,
      platformCommissionPaise: 6800,
      vendorPayablePaise: 27200,
      deliveryFeePaise: 5000,
      deliveryPartnerPayablePaise: 3500,
      platformFeePaise: 1000,
      taxPaise: 390,
      discountPaise: 0,
      totalPayablePaise: 40390
    },
    orderStatus: 'IN_TRANSIT',
    statusHistory: [
      { status: 'ORDER_PLACED', timestamp: new Date(Date.now() - 1 * 3600 * 1000), changedBy: 'CUSTOMER' },
      { status: 'PAYMENT_CONFIRMED', timestamp: new Date(Date.now() - 0.9 * 3600 * 1000), changedBy: 'PAYMENT_GATEWAY' },
      { status: 'VENDOR_ACCEPTED', timestamp: new Date(Date.now() - 0.8 * 3600 * 1000), changedBy: 'VENDOR' },
      { status: 'PREPARING', timestamp: new Date(Date.now() - 0.6 * 3600 * 1000), changedBy: 'VENDOR' },
      { status: 'PACKED', timestamp: new Date(Date.now() - 0.3 * 3600 * 1000), changedBy: 'VENDOR' },
      { status: 'READY_FOR_PICKUP', timestamp: new Date(Date.now() - 0.2 * 3600 * 1000), changedBy: 'VENDOR' },
      { status: 'PICKED_UP', timestamp: new Date(Date.now() - 0.1 * 3600 * 1000), changedBy: 'DELIVERY_PARTNER' },
      { status: 'IN_TRANSIT', timestamp: new Date(Date.now() - 0.05 * 3600 * 1000), changedBy: 'DELIVERY_PARTNER' }
    ],
    paymentStatus: 'PAID',
    payment: {
      gateway: 'RAZORPAY_MOCK',
      transactionId: 'pay_mock_transit_9911',
      paidAt: new Date(Date.now() - 0.9 * 3600 * 1000)
    },
    deliveryOTP: {
      code: hashString('7843'),
      devDisplayOtp: '7843',
      isVerified: false
    },
    vendorPickupOTP: {
      code: hashString('3321'),
      devDisplayOtp: '3321',
      isVerified: true
    }
  });

  // Seed sample double-entry ledgers for Order 1 & Order 2
  await Ledger.insertMany([
    {
      entryType: 'FOOD_REVENUE',
      direction: 'CREDIT',
      amountPaise: 59800,
      referenceType: 'ORDER',
      referenceId: sampleOrder1.orderNumber,
      partyType: 'CUSTOMER',
      partyId: customerUser._id.toString(),
      description: `Customer payment: ${sampleOrder1.orderNumber}`
    },
    {
      entryType: 'COMMISSION_REVENUE',
      direction: 'CREDIT',
      amountPaise: 11960,
      referenceType: 'ORDER',
      referenceId: sampleOrder1.orderNumber,
      partyType: 'PLATFORM',
      partyId: 'PLATFORM_MAIN',
      description: `Platform 20% commission: ${sampleOrder1.orderNumber}`
    },
    {
      entryType: 'VENDOR_PAYABLE',
      direction: 'CREDIT',
      amountPaise: 47840,
      referenceType: 'ORDER',
      referenceId: sampleOrder1.orderNumber,
      partyType: 'VENDOR',
      partyId: vendor1._id.toString(),
      description: `Payable to Shri Mahavir Kitchen: ${sampleOrder1.orderNumber}`
    },
    {
      entryType: 'DELIVERY_CHARGE',
      direction: 'CREDIT',
      amountPaise: 5000,
      referenceType: 'ORDER',
      referenceId: sampleOrder1.orderNumber,
      partyType: 'CUSTOMER',
      partyId: customerUser._id.toString(),
      description: `Delivery charge collected: ${sampleOrder1.orderNumber}`
    },
    {
      entryType: 'DELIVERY_PAYABLE',
      direction: 'CREDIT',
      amountPaise: 3500,
      referenceType: 'ORDER',
      referenceId: sampleOrder1.orderNumber,
      partyType: 'DELIVERY_PARTNER',
      partyId: dp1._id.toString(),
      description: `Payable to Delivery Partner Rajesh Jain: ${sampleOrder1.orderNumber}`
    }
  ]);

  // Marketing Banners
  await Banner.insertMany([
    {
      title: 'Paryushan & Tithi Shuddh Satvik Special',
      subtitle: 'Complete No Root Veg, Chauvihar & Fasting Bhojan delivered at your seat',
      imageUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=1200&q=80',
      targetUrl: '/explore',
      targetAudience: 'ALL',
      sortOrder: 1,
      isActive: true
    },
    {
      title: '100% Verified Pure Jain Kitchens',
      subtitle: 'Zero Onion, Zero Garlic, Zero Underground Roots. Verified FSSAI compliance.',
      imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=1200&q=80',
      targetUrl: '/promise',
      targetAudience: 'ALL',
      sortOrder: 2,
      isActive: true
    }
  ]);

  // CMS Pages
  await CmsPage.insertMany([
    {
      slug: 'about-us',
      title: 'About Pavitra Jain Meals',
      content: 'Pavitra Jain Meals was founded with a sacred mission: to ensure no Jain traveller has to compromise on their spiritual dietary principles while travelling across Indian Railways. We partner exclusively with certified, audited Jain home kitchens and Satvik culinary centers.',
      seoTitle: 'About Pavitra Jain Meals | Pure Jain Train Food Delivery',
      metaDescription: 'Learn about Pavitra Jain Meals (Jain Rail Bhojan), delivering pure satvik jain meals across Indian Railway stations.'
    },
    {
      slug: 'jain-food-promise',
      title: 'Our Sacred Jain Food Promise',
      content: '1. No Onion, No Garlic, No Chives.\n2. Strict avoidance of all underground root vegetables (potatoes, carrots, radishes, beetroots).\n3. Pure Satvik ingredients sourced with Ahimsa principles.\n4. Separate, dedicated cooking utensils and cooking oil.\n5. Verified by regular inspection and vendor affidavit.',
      seoTitle: 'Jain Food Promise | 100% Satvik, No Root Vegetables',
      metaDescription: 'Our strict dietary declarations: No onion, no garlic, no potato or root vegetables. Verified pure Jain food.'
    },
    {
      slug: 'how-it-works',
      title: 'How Delivery on Train Works',
      content: 'Step 1: Enter your 10-digit PNR or Train Number.\nStep 2: Select your preferred delivery station along your route.\nStep 3: Pick delicious pure Jain meals from verified local kitchens.\nStep 4: Pay securely online.\nStep 5: Our delivery partner reaches your coach & seat with your sealed fresh meal.',
      seoTitle: 'How Pavitra Jain Meals Works | Train Food Delivery Steps',
      metaDescription: 'Simple 5-step process to order fresh Jain Satvik food delivered right at your train seat.'
    }
  ]);

  logger.info('=======================================================');
  logger.info('✅ DATABASE SEEDING COMPLETED SUCCESSFULLY!');
  logger.info(`Super Admin Login: ${ENV.ADMIN_PHONE || '8319955741'} (Mobile OTP) or ${ENV.ADMIN_EMAIL || 'admin@pavitrajainmeals.com'} / AdminPassword@2026`);
  logger.info(`Customer Test Login Phone: 9820099999`);
  logger.info(`Vendor Test Login Phone: 9820044441 (Shri Mahavir Kitchen)`);
  logger.info(`Delivery Partner Test Login Phone: 9820055551 (Rajesh Jain)`);
  logger.info('=======================================================');

  await mongoose.disconnect();
}

seed().catch(err => {
  logger.error(`Seed failed: ${err.message}`, { stack: err.stack });
  process.exit(1);
});

