import bcrypt from 'bcryptjs';
import { connectDB } from './config/db.js';
import { ENV } from './config/env.js';
import {
  User,
  CustomerProfile,
  DeliveryAddress,
  Vendor,
  JainCertification,
  DeliveryPartner,
  FoodCategory,
  FoodItem,
  SystemSetting,
  Order,
  Coupon,
  Banner,
  CmsPage,
  Review
} from './models/index.js';
import { logger } from './utils/logger.js';
import { generateOrderNumber, generateNumericOTP, hashString } from './utils/helpers.js';

async function seed() {
  await connectDB();
  logger.info('Purging existing database collections for fresh Noodle marketplace seed...');

  await Promise.all([
    User.deleteMany(),
    CustomerProfile.deleteMany(),
    DeliveryAddress.deleteMany(),
    Vendor.deleteMany(),
    JainCertification.deleteMany(),
    DeliveryPartner.deleteMany(),
    FoodCategory.deleteMany(),
    FoodItem.deleteMany(),
    SystemSetting.deleteMany(),
    Order.deleteMany(),
    Coupon.deleteMany(),
    Banner.deleteMany(),
    CmsPage.deleteMany(),
    Review.deleteMany()
  ]);

  logger.info('Seeding System Settings...');
  await SystemSetting.create({
    key: 'GLOBAL_SETTINGS',
    general: {
      brandName: 'Noodle',
      altBrandName: 'Noodle Jain Marketplace',
      tagline: 'Pure Jain Food, Delivered Fresh to Your Doorstep.',
      contactEmail: 'support@noodlejain.com',
      contactPhone: '+91 98200 12345',
      fssaiLicense: '10023022001234',
      address: 'MG Road, Central Hub, Indore - 452001'
    },
    financial: {
      defaultCommissionPercent: 20,
      vendorSharePercent: 80,
      platformFeePaise: 500,
      deliveryFeePaise: 3500,
      deliveryPartnerSharePaise: 3000,
      gstPercent: 5
    },
    bookingRules: {
      defaultPrepBufferMinutes: 20,
      defaultPackingBufferMinutes: 5,
      defaultDeliveryBufferMinutes: 15,
      maxOrdersPerHourPerVendor: 25
    }
  });

  logger.info('Seeding Super Admin & Staff users...');
  const salt = await bcrypt.genSalt(10);
  const adminPasswordHash = await bcrypt.hash('AdminPassword@2026', salt);

  await User.create({
    phone: ENV.ADMIN_PHONE || '8319955741',
    email: ENV.ADMIN_EMAIL || 'admin@noodlejain.com',
    password: adminPasswordHash,
    name: 'Pramod Jain (Super Admin)',
    role: 'SUPER_ADMIN',
    permissions: ['ALL_PERMISSIONS'],
    isActive: true
  });

  await User.create({
    phone: '9820022222',
    email: 'operations@noodlejain.com',
    password: adminPasswordHash,
    name: 'Vikas Shah (Operations Lead)',
    role: 'OPERATIONS_MANAGER',
    permissions: ['ORDERS_MANAGE', 'DELIVERIES_MANAGE'],
    isActive: true
  });

  logger.info('Seeding Food Categories...');
  const [catThali, catBreakfast, catLunch, catDinner, catSnacks, catSweets, catFasting, catBeverages] =
    await FoodCategory.insertMany([
      { name: 'Jain Thali', slug: 'jain-thali', description: 'Complete traditional pure Satvik meal boxes', sortOrder: 1 },
      { name: 'Breakfast', slug: 'breakfast', description: 'Fresh morning poha, dhokla, upma and milk items', sortOrder: 2 },
      { name: 'Lunch', slug: 'lunch', description: 'Wholesome midday home-style Satvik meals', sortOrder: 3 },
      { name: 'Dinner', slug: 'dinner', description: 'Light Satvik evening meals', sortOrder: 4 },
      { name: 'Snacks & Farsan', slug: 'snacks-farsan', description: 'Crispy khakhra, farsan, kachori and evening bites', sortOrder: 5 },
      { name: 'Pure Mithai & Sweets', slug: 'sweets', description: 'Pure mawa, kesar and dry fruit sweets', sortOrder: 6 },
      { name: 'Fasting Food', slug: 'fasting-food', description: 'Tithi, Paryushan and vrat special dishes', sortOrder: 7 },
      { name: 'Beverages & Chaas', slug: 'beverages-milk', description: 'Masala chaas, lassi and badam milk', sortOrder: 8 }
    ]);

  logger.info('Seeding Verified Pure Jain Restaurants...');
  const vendorAccounts = [
    {
      phone: '9820044441',
      email: 'mahavir.kitchen@example.com',
      ownerName: 'Suresh Kumar Jain',
      kitchenName: 'Shri Mahavir Pure Jain Bhojanalaya',
      description: 'Heritage Pure Jain restaurant specializing in zero-root, temple-style Satvik Thalis cooked fresh with A2 Bilona ghee.',
      cuisines: ['Jain Thali', 'North Indian Jain', 'Satvik Combos'],
      logoUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=400&q=80',
      bannerUrl: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=1200&q=80',
      address: {
        street: '14, Palasia Square, AB Road',
        landmark: 'Near Digambar Jain Mandir',
        locality: 'Palasia',
        city: 'Indore',
        state: 'Madhya Pradesh',
        pincode: '452001',
        location: { type: 'Point', coordinates: [75.8879, 22.7244] }
      },
      serviceCities: ['Indore'],
      serviceLocalities: ['Palasia', 'Vijay Nagar', 'MG Road', 'Sapna Sangeeta', 'Geeta Bhawan'],
      servicePincodes: ['452001', '452002', '452010', '452014', '452018'],
      deliveryRadiusKm: 12,
      estimatedDeliveryMinutes: 30,
      deliveryFeePaise: 2500,
      freeDeliveryAbovePaise: 39900,
      minOrderPaise: 14900,
      isFeatured: true,
      isRecommended: true,
      jainClassification: 'PURE_JAIN',
      rating: { average: 4.9, count: 148 },
      offers: [{ code: 'MAHAVIR20', title: '20% OFF on Thalis', description: 'Get 20% off up to ₹80 on orders above ₹249', discountType: 'PERCENTAGE', discountValue: 20, maxDiscountPaise: 8000, minOrderPaise: 24900 }]
    },
    {
      phone: '9820044442',
      email: 'ahimsa.mumbai@example.com',
      ownerName: 'Meeraben Kothari',
      kitchenName: 'Ahimsa Satvik Rasoi & Farsan',
      description: 'Certified zero onion-garlic Gujarati & Marwari Jain kitchen serving home-style rotis, farsan, and Paryushan specials.',
      cuisines: ['Gujarati Jain', 'Snacks & Farsan', 'Sweets'],
      logoUrl: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=400&q=80',
      bannerUrl: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200&q=80',
      address: {
        street: '204, Zaveri Niwas, SV Road',
        landmark: 'Opposite Jain Derasar',
        locality: 'Borivali West',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400092',
        location: { type: 'Point', coordinates: [72.8515, 19.2307] }
      },
      serviceCities: ['Mumbai'],
      serviceLocalities: ['Borivali West', 'Kandivali West', 'Malad West', 'Dahisar'],
      servicePincodes: ['400092', '400067', '400064', '400068'],
      deliveryRadiusKm: 10,
      estimatedDeliveryMinutes: 35,
      deliveryFeePaise: 3500,
      freeDeliveryAbovePaise: 49900,
      minOrderPaise: 14900,
      isFeatured: true,
      isRecommended: true,
      jainClassification: 'PURE_JAIN',
      rating: { average: 4.8, count: 210 },
      offers: [{ code: 'FARSAN50', title: 'Flat ₹50 OFF', description: 'Flat ₹50 off on orders above ₹299', discountType: 'FLAT', discountValue: 50, minOrderPaise: 29900 }]
    },
    {
      phone: '9820044443',
      email: 'padmavati.ahm@example.com',
      ownerName: 'Harshadbhai Shah',
      kitchenName: 'Padmavati Pure Jain Dining Hall',
      description: 'Authentic Kathiyawadi and Pure Jain platters cooked without potatoes, onions, garlic, or any underground roots.',
      cuisines: ['Kathiyawadi Jain', 'Jain Thali', 'Breakfast'],
      logoUrl: 'https://images.unsplash.com/photo-1567337710282-00832b415979?w=400&q=80',
      bannerUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1200&q=80',
      address: {
        street: '18, CG Road, Navrangpura',
        landmark: 'Near Sardar Patel Stadium',
        locality: 'Navrangpura',
        city: 'Ahmedabad',
        state: 'Gujarat',
        pincode: '380009',
        location: { type: 'Point', coordinates: [72.5612, 23.0365] }
      },
      serviceCities: ['Ahmedabad'],
      serviceLocalities: ['Navrangpura', 'Satellite', 'Paldi', 'CG Road', 'Vastrapur'],
      servicePincodes: ['380009', '380015', '380007', '380006'],
      deliveryRadiusKm: 12,
      estimatedDeliveryMinutes: 28,
      deliveryFeePaise: 2000,
      freeDeliveryAbovePaise: 34900,
      minOrderPaise: 12900,
      isFeatured: true,
      isRecommended: true,
      jainClassification: 'SATVIK',
      rating: { average: 4.7, count: 96 },
      offers: []
    },
    {
      phone: '9820044444',
      email: 'gokul.jaipur@example.com',
      ownerName: 'Rameshchand Bafna',
      kitchenName: 'Gokul Satvik Bhawan & Mithai',
      description: 'Royal Rajasthani Jain dishes, Dal Baati Churma without onion-garlic, and pure saffron kesar mithais.',
      cuisines: ['Rajasthani Jain', 'Pure Mithai & Sweets', 'Beverages & Chaas'],
      logoUrl: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=400&q=80',
      bannerUrl: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=1200&q=80',
      address: {
        street: '42,Johari Bazar, Bapu Nagar',
        landmark: 'Near Atishay Kshetra Temple',
        locality: 'Bapu Nagar',
        city: 'Jaipur',
        state: 'Rajasthan',
        pincode: '302015',
        location: { type: 'Point', coordinates: [75.8024, 26.8794] }
      },
      serviceCities: ['Jaipur'],
      serviceLocalities: ['Bapu Nagar', 'Malviya Nagar', 'C-Scheme', 'Vaishali Nagar'],
      servicePincodes: ['302015', '302017', '302001', '302021'],
      deliveryRadiusKm: 12,
      estimatedDeliveryMinutes: 32,
      deliveryFeePaise: 3000,
      freeDeliveryAbovePaise: 44900,
      minOrderPaise: 14900,
      isFeatured: false,
      isRecommended: true,
      jainClassification: 'PURE_JAIN',
      rating: { average: 4.8, count: 84 },
      offers: [{ code: 'GOKUL15', title: '15% OFF Sweets & Meals', description: 'Save 15% on orders above ₹199', discountType: 'PERCENTAGE', discountValue: 15, maxDiscountPaise: 7500, minOrderPaise: 19900 }]
    }
  ];

  const createdVendors = [];
  for (const va of vendorAccounts) {
    const vUser = await User.create({ phone: va.phone, email: va.email, name: va.ownerName, role: 'VENDOR', isActive: true });
    const vendor = await Vendor.create({
      user: vUser._id,
      kitchenName: va.kitchenName,
      ownerName: va.ownerName,
      description: va.description,
      logoUrl: va.logoUrl,
      bannerUrl: va.bannerUrl,
      cuisines: va.cuisines,
      status: 'APPROVED',
      fssaiLicense: '11424010000891',
      address: va.address,
      serviceCities: va.serviceCities,
      serviceLocalities: va.serviceLocalities,
      servicePincodes: va.servicePincodes,
      deliveryRadiusKm: va.deliveryRadiusKm,
      estimatedDeliveryMinutes: va.estimatedDeliveryMinutes,
      deliveryFeePaise: va.deliveryFeePaise,
      freeDeliveryAbovePaise: va.freeDeliveryAbovePaise,
      minOrderPaise: va.minOrderPaise,
      isFeatured: va.isFeatured,
      isRecommended: va.isRecommended,
      offers: va.offers,
      jainClassification: va.jainClassification,
      jainFoodDeclaration: {
        noOnionNoGarlic: true,
        noRootVegetables: true,
        separateUtensils: true,
        certifiedPureJain: true,
        satvikVerified: true,
        declarationAcceptedAt: new Date()
      },
      rating: va.rating,
      operatingHours: { openTime: '07:00', closeTime: '22:30', isOpen: true }
    });
    await JainCertification.create({
      vendor: vendor._id,
      certificateNumber: `NDL-JAIN-${String(vendor._id).slice(-6).toUpperCase()}`,
      purityLevel: va.jainClassification,
      status: 'VERIFIED',
      verifiedAt: new Date()
    });
    createdVendors.push(vendor);
  }

  logger.info('Seeding Menu Items...');
  const [v1, v2, v3, v4] = createdVendors;
  const sampleItems = [
    {
      vendor: v1._id,
      category: catThali._id,
      name: 'Maharaja Pure Jain Satvik Thali',
      description: 'Paneer Lababdar (No Onion/Garlic), Dal Tadka, Jeera Rice, 4 Desi Ghee Phulkas, Boondi Raita & 1 Gulab Jamun.',
      images: ['https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=800&q=80'],
      pricePaise: 32000,
      discountPricePaise: 26900,
      mealTypes: ['LUNCH', 'DINNER', 'THALI'],
      isBestseller: true,
      isFeatured: true,
      customizations: [
        { title: 'Roti Choice', required: false, maxSelect: 1, options: [{ name: 'Desi Ghee Phulka (4 pcs)', extraPricePaise: 0, isDefault: true }, { name: 'Tandoori Butter Roti (3 pcs)', extraPricePaise: 2500 }] },
        { title: 'Add-ons', required: false, maxSelect: 2, options: [{ name: 'Extra Pure Paneer Bowl', extraPricePaise: 6000 }, { name: 'Sweet Masala Chaas', extraPricePaise: 3500 }] }
      ]
    },
    {
      vendor: v1._id,
      category: catBreakfast._id,
      name: 'Indori Jain Kanda-Free Poha & Jalebi Combo',
      description: 'Steamed fluffy Indore poha tempered with jeeravan, sev, pomegranate & fresh coriander paired with pure ghee jalebi.',
      images: ['https://images.unsplash.com/photo-1626132647523-66f5bf380027?w=800&q=80'],
      pricePaise: 14000,
      discountPricePaise: 11900,
      mealTypes: ['BREAKFAST', 'SNACKS'],
      isBestseller: true
    },
    {
      vendor: v2._id,
      category: catThali._id,
      name: 'Gujarati Jain Ghar-Ka-Khana Thali',
      description: 'Kathol Sabzi, Jain Sev Tamatar, Khatti-Meethi Dal, Steamed Rice, 4 Ghee Rotlis, Roasted Papad & Shrikhand.',
      images: ['https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=800&q=80'],
      pricePaise: 29000,
      discountPricePaise: 24900,
      mealTypes: ['LUNCH', 'DINNER', 'THALI'],
      isBestseller: true,
      isFeatured: true
    },
    {
      vendor: v2._id,
      category: catSnacks._id,
      name: 'Masala Khakhra & Methi Thepla Platter',
      description: '5 handmade soft Methi Theplas with chunda & crunchy jeera khakhra pack.',
      images: ['https://images.unsplash.com/photo-1601050690597-df0568f70950?w=800&q=80'],
      pricePaise: 16000,
      discountPricePaise: 13900,
      mealTypes: ['BREAKFAST', 'SNACKS'],
      isBestseller: false
    },
    {
      vendor: v3._id,
      category: catLunch._id,
      name: 'Jain Kathiyawadi Sev Tamatar & Bajra Rotlo',
      description: '2 handmade ghee Bajra Rotlos served with signature no-onion no-garlic Sev Tamatar, Chhas & Jaggery.',
      images: ['https://images.unsplash.com/photo-1567337710282-00832b415979?w=800&q=80'],
      pricePaise: 22000,
      discountPricePaise: 18900,
      mealTypes: ['LUNCH', 'DINNER'],
      isBestseller: true
    },
    {
      vendor: v3._id,
      category: catFasting._id,
      name: 'Paryushan Tithi Special Dry Fruit Khichdi',
      description: 'Zero green-veg, zero root-veg Satvik Moong Dal Rice Khichdi slow-cooked in pure cow ghee.',
      images: ['https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=800&q=80'],
      pricePaise: 19900,
      discountPricePaise: 17900,
      mealTypes: ['LUNCH', 'DINNER'],
      isBestseller: false
    },
    {
      vendor: v4._id,
      category: catSweets._id,
      name: 'Kesar Badam Mohanthal (500g Box)',
      description: 'Rich besan fudge prepared in pure Bilona cow ghee, topped with Kashmiri saffron and slivered almonds.',
      images: ['https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=800&q=80'],
      pricePaise: 42000,
      discountPricePaise: 36900,
      mealTypes: ['SWEETS', 'SNACKS'],
      isBestseller: true
    },
    {
      vendor: v4._id,
      category: catBeverages._id,
      name: 'Kesar Pista Thandai / Badam Milk (250ml)',
      description: 'Chilled artisanal almond milk infused with rose petals, cardamom & saffron.',
      images: ['https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=800&q=80'],
      pricePaise: 11000,
      discountPricePaise: 9500,
      mealTypes: ['BEVERAGES', 'SNACKS'],
      isBestseller: false
    }
  ];

  const createdItems = await FoodItem.insertMany(
    sampleItems.map((it) => ({
      ...it,
      jainTags: {
        noOnion: true,
        noGarlic: true,
        noRootVeg: true,
        satvikPrepared: true,
        pureJain: true,
        isJainVerifiedByAdmin: true
      }
    }))
  );

  logger.info('Seeding Sample Customer, Addresses & Delivery Partner...');
  const customerUser = await User.create({
    phone: '9876543210',
    email: 'rahul.jain@example.com',
    name: 'Rahul Jain',
    role: 'CUSTOMER',
    isActive: true
  });

  const addrHome = await DeliveryAddress.create({
    customer: customerUser._id,
    label: 'Home',
    recipientName: 'Rahul Jain',
    phone: '9876543210',
    street: 'B-304, Mahavir Residency, Palasia',
    landmark: 'Near Jain Temple',
    locality: 'Palasia',
    city: 'Indore',
    state: 'Madhya Pradesh',
    pincode: '452001',
    location: { type: 'Point', coordinates: [75.8895, 22.7261] },
    isDefault: true
  });

  await CustomerProfile.create({
    user: customerUser._id,
    savedAddresses: [addrHome._id],
    favoriteRestaurants: [v1._id],
    favoriteFoods: [createdItems[0]._id],
    defaultLocation: {
      label: 'Palasia, Indore',
      locality: 'Palasia',
      city: 'Indore',
      state: 'Madhya Pradesh',
      pincode: '452001',
      coordinates: [75.8895, 22.7261]
    }
  });

  const dpUser = await User.create({
    phone: '9820055551',
    email: 'rider.indore@noodlejain.com',
    name: 'Ankit Patidar',
    role: 'DELIVERY_PARTNER',
    isActive: true
  });

  const dp = await DeliveryPartner.create({
    user: dpUser._id,
    fullName: 'Ankit Patidar',
    status: 'APPROVED',
    isOnline: true,
    dutyStatus: 'AVAILABLE',
    operatingCity: 'Indore',
    operatingState: 'Madhya Pradesh',
    servicePincodes: ['452001', '452002', '452010'],
    serviceLocalities: ['Palasia', 'Vijay Nagar', 'MG Road'],
    vehicle: { vehicleType: 'Motorcycle', vehicleNumber: 'MP09AB4521' }
  });

  // Sample completed order for analytics & tracking
  const orderOtp = generateNumericOTP(4);
  await Order.create({
    orderNumber: generateOrderNumber(),
    customer: customerUser._id,
    vendor: v1._id,
    deliveryPartner: dp._id,
    deliveryAddressId: addrHome._id,
    deliveryAddress: {
      label: 'Home',
      recipientName: 'Rahul Jain',
      phone: '9876543210',
      street: addrHome.street,
      locality: addrHome.locality,
      city: addrHome.city,
      state: addrHome.state,
      pincode: addrHome.pincode,
      coordinates: addrHome.location.coordinates
    },
    estimatedDeliveryMinutes: 28,
    items: [
      {
        foodItem: createdItems[0]._id,
        name: createdItems[0].name,
        quantity: 1,
        unitPricePaise: 26900,
        totalPricePaise: 26900
      }
    ],
    pricing: {
      mrpPaise: 32000,
      itemDiscountPaise: 5100,
      foodSubtotalPaise: 26900,
      deliveryFeePaise: 2500,
      platformFeePaise: 500,
      totalPayablePaise: 29900,
      commissionRatePercent: 20,
      platformCommissionPaise: 5380,
      vendorEarningPaise: 21520,
      deliveryPartnerPayablePaise: 2500
    },
    orderStatus: 'DELIVERED',
    paymentStatus: 'PAID',
    paymentMethod: 'COD',
    deliveryOTP: { code: hashString(orderOtp), devDisplayOtp: orderOtp, isVerified: true, verifiedAt: new Date() },
    deliveredAt: new Date()
  });

  await Coupon.insertMany([
    { code: 'JAIN10', discountType: 'PERCENTAGE', discountValue: 10, maxDiscountPaise: 10000, minOrderPaise: 15000, validFrom: new Date(), validUntil: new Date(Date.now() + 365 * 86400000), isActive: true },
    { code: 'SATVIK50', discountType: 'FLAT', discountValue: 50, minOrderPaise: 25000, validFrom: new Date(), validUntil: new Date(Date.now() + 365 * 86400000), isActive: true },
    { code: 'NOODLEFIRST', discountType: 'PERCENTAGE', discountValue: 15, maxDiscountPaise: 15000, minOrderPaise: 19900, validFrom: new Date(), validUntil: new Date(Date.now() + 365 * 86400000), isActive: true }
  ]);

  await Banner.create({
    title: 'Pure Jain Food, Delivered Fresh to Your Doorstep.',
    subtitle: 'Discover 100% Ahimsa & Satvik restaurants near you — zero onion, garlic, or root vegetables.',
    ctaText: 'Explore Restaurants',
    ctaLink: '/restaurants',
    isActive: true
  });

  logger.info('✅ Noodle Marketplace seed completed cleanly!');
  process.exit(0);
}

seed().catch((err) => {
  logger.error('Seed failed:', err);
  process.exit(1);
});
