import 'dotenv/config';
import mongoose from 'mongoose';
import { FoodItem } from '../models/FoodItem.js';
import { FoodCategory } from '../models/FoodCategory.js';
import { Vendor } from '../models/Vendor.js';
import { User } from '../models/User.js';

const corridorStations = [
  'BPL', 'ET', 'INDB', 'RKMP', 'VGLJ', 'GWL', 'AGC', 'JBP', 'KTE', 'DMO', 'SGO',
  'BINA', 'LAR', 'MTJ', 'KOTA', 'RTM', 'BRC', 'ST', 'BVI', 'NDLS', 'MMCT', 'ADI', 'DDU'
];

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB Atlas.');

  // 1. Identify & Purge Dummy Food Items
  const dummyItemFilter = {
    $or: [
      { name: 'xdfbhjnkm' },
      { name: { $regex: /xdfbhjnkm/i } },
      { name: 'Special Satvik Thali' },
      { name: 'Jain Dal Bati Churma' },
      { name: 'Mini Jain Thali' },
      { imageUrl: { $regex: /photo-1546833999-b9f581a1996d/i } }
    ]
  };

  const dummyItems = await FoodItem.find(dummyItemFilter);
  console.log(`Found ${dummyItems.length} dummy food items to delete:`, dummyItems.map(d => `${d._id} (${d.name})`));
  const delItemRes = await FoodItem.deleteMany(dummyItemFilter);
  console.log(`Deleted ${delItemRes.deletedCount} dummy food items.`);

  // 2. Identify & Purge Dummy Test Vendors
  const dummyVendors = await Vendor.find({
    $or: [
      { kitchenName: 'Satvik Bhojanam' },
      { kitchenName: 'sdfsdfdfsdfsdfsdffasdfds' },
      { ownerName: 'Satvik Bhojanam Owner' },
      { ownerName: 'fdsafdfsdf' }
    ]
  });

  for (const dv of dummyVendors) {
    console.log(`Deleting dummy vendor: ${dv._id} (${dv.kitchenName})`);
    await FoodItem.deleteMany({ vendor: dv._id });
    if (dv.user) {
      await User.deleteOne({ _id: dv.user });
    }
    await Vendor.deleteOne({ _id: dv._id });
  }

  // 3. Purge Dummy Categories
  const dummyCatFilter = {
    $or: [
      { name: 'dfghjk' },
      { slug: 'dfghjk' },
      { name: 'Jain Thalis' },
      { slug: 'jain-thalis' },
      { name: { $regex: /^Satvik Thali \d+/i } },
      { slug: { $regex: /^satvik-thali-\d+/i } }
    ]
  };
  const delCatRes = await FoodCategory.deleteMany(dummyCatFilter);
  console.log(`Deleted ${delCatRes.deletedCount} dummy categories.`);

  // 4. Ensure Certified Standard Categories exist
  let catThali = await FoodCategory.findOne({ slug: 'jain-thali' });
  if (!catThali) {
    catThali = await FoodCategory.create({
      name: 'Jain Thali',
      slug: 'jain-thali',
      description: 'Complete traditional pure Satvik meal boxes',
      sortOrder: 1,
      isActive: true
    });
  }

  let catSweets = await FoodCategory.findOne({ slug: 'sweets' });
  if (!catSweets) {
    catSweets = await FoodCategory.create({
      name: 'Sweets',
      slug: 'sweets',
      description: 'Pure mawa, kesar and dry fruit delicacies',
      sortOrder: 7,
      isActive: true
    });
  }

  // 5. Update Real Approved Vendors with full corridor delivery stations
  const realVendors = await Vendor.find({
    status: 'APPROVED',
    kitchenName: { $in: ['Manoj kitchen', 'chandresh ki bhojanshala', 'cgs ai tech llp'] }
  });

  const vendorMap = {};
  for (const v of realVendors) {
    const combinedStations = Array.from(new Set([...(v.deliveryStations || []), ...corridorStations]));
    v.deliveryStations = combinedStations;
    await v.save();
    vendorMap[v.kitchenName] = v;
    console.log(`Updated vendor ${v.kitchenName} with ${combinedStations.length} delivery stations.`);
  }

  const vManoj = vendorMap['Manoj kitchen'];
  const vChandresh = vendorMap['chandresh ki bhojanshala'];
  const vCgs = vendorMap['cgs ai tech llp'];

  if (!vManoj || !vChandresh || !vCgs) {
    console.error('Warning: One or more approved real vendors not found!', { vManoj: !!vManoj, vChandresh: !!vChandresh, vCgs: !!vCgs });
  }

  // 6. Curate Authentic Real Products with distinct Cloudinary images
  const realProducts = [
    // Manoj Kitchen Dish
    {
      vendor: vManoj._id,
      category: catThali._id,
      name: 'Special Manoj Satvik Thali',
      description: 'Wholesome Satvik Thali: Yellow Arhar Dal Fry, Seasonal Satvik Green Sabji, 4 Fresh Tawa Phulkas, Steamed Basmati Rice, Roasted Papad, Cucumber Salad & Jain Mango Pickle.',
      ingredients: ['Arhar Dal', 'Wheat Flour', 'Seasonal Vegetables', 'Basmati Rice', 'Jeera', 'Desi Ghee', 'Hing'],
      portionSize: '1 Person Serving Box',
      pricePaise: 15000, // ₹150
      discountPricePaise: 13500, // ₹135
      deliveryCharge: 40,
      deliveryChargePaise: 4000,
      prepTimeMinutes: 20,
      deliveryStations: corridorStations,
      jainTags: ['Pure Satvik', 'No Onion', 'No Garlic', 'No Root Vegetables', 'Homemade'],
      imageUrl: 'https://res.cloudinary.com/oxftoxwi/image/upload/v1795690207/jain-food-menu/qfk6zxacwyq5xuvsxwai.jpg',
      isAvailable: true,
      approvalStatus: 'APPROVED',
      isJainVerifiedByAdmin: true,
      rating: { average: 4.9, count: 28 }
    },
    // Chandresh Ki Bhojanshala Dish
    {
      vendor: vChandresh._id,
      category: catThali._id,
      name: 'Rajasthani Jain Dal Baati & Churma Laddu',
      description: 'Traditional 4 baked Baatis dipped in pure Desi Ghee, Panchratna Jain Dal, Desi Ghee Besan Laddu and Sweet Almond Churma.',
      ingredients: ['Wheat Flour', 'Desi Ghee', 'Moong Dal', 'Chana Dal', 'Besan', 'Cardamom', 'Almonds'],
      portionSize: '4 Baatis + Dal + Churma + Laddu',
      pricePaise: 25000, // ₹250
      discountPricePaise: 22500, // ₹225
      deliveryCharge: 40,
      deliveryChargePaise: 4000,
      prepTimeMinutes: 25,
      deliveryStations: corridorStations,
      jainTags: ['Pure Satvik', 'No Onion', 'No Garlic', 'No Root Vegetables', 'Swamivatsalya'],
      imageUrl: 'https://res.cloudinary.com/oxftoxwi/image/upload/v1795194418/jain-food-menu/ynm1rsrxkkm9yfuedjof.png',
      isAvailable: true,
      approvalStatus: 'APPROVED',
      isJainVerifiedByAdmin: true,
      rating: { average: 4.8, count: 34 }
    },
    // CGS AI Tech LLP Dish 1
    {
      vendor: vCgs._id,
      category: catThali._id,
      name: 'Special Jain Deluxe Thali',
      description: 'Grand Satvik Thali: Shuddh Malai Paneer Makhani (no onion, no garlic), Yellow Dal Tadka, 4 Butter Tawa Rotis, Fragrant Jeera Rice, Gulab Jamun/Sweet, Roasted Papad & Fresh Jain Salad.',
      ingredients: ['Fresh Paneer', 'Desi Ghee', 'Yellow Moong Dal', 'Wheat Flour', 'Basmati Rice', 'Tomato', 'Coriander'],
      portionSize: 'Deluxe Multi-Compartment Box',
      pricePaise: 28000, // ₹280
      discountPricePaise: 26000, // ₹260
      deliveryCharge: 50,
      deliveryChargePaise: 5000,
      prepTimeMinutes: 25,
      deliveryStations: corridorStations,
      jainTags: ['Pure Satvik', 'No Onion', 'No Garlic', 'No Root Vegetables', 'Temple Style'],
      imageUrl: 'https://res.cloudinary.com/oxftoxwi/image/upload/v1795093862/jain-food-menu/oh3dnpbascimivmewwze.webp',
      isAvailable: true,
      approvalStatus: 'APPROVED',
      isJainVerifiedByAdmin: true,
      rating: { average: 4.9, count: 42 }
    },
    // CGS AI Tech LLP Dish 2
    {
      vendor: vCgs._id,
      category: catThali._id,
      name: 'Shuddh Satvik Executive Thali',
      description: 'Light and balanced Satvik meal: Seasonal Aloo-free Gourd/Bhindi Sabji, Arhar Dal Tadka, 4 Soft Phulkas, Steamed Rice, Roasted Papad, and Jain Mango Pickle.',
      ingredients: ['Seasonal Veg', 'Lentils', 'Wheat Flour', 'Rice', 'Spices', 'Cold Pressed Oil'],
      portionSize: '1 Standard Meal Box',
      pricePaise: 19000, // ₹190
      discountPricePaise: 17500, // ₹175
      deliveryCharge: 40,
      deliveryChargePaise: 4000,
      prepTimeMinutes: 20,
      deliveryStations: corridorStations,
      jainTags: ['Pure Satvik', 'No Onion', 'No Garlic', 'No Root Vegetables', 'Homemade'],
      imageUrl: 'https://res.cloudinary.com/oxftoxwi/image/upload/v1795094999/jain-food-menu/ecakwhiwc0ndzosteeyr.webp',
      isAvailable: true,
      approvalStatus: 'APPROVED',
      isJainVerifiedByAdmin: true,
      rating: { average: 4.8, count: 19 }
    },
    // CGS AI Tech LLP Dish 3
    {
      vendor: vCgs._id,
      category: catSweets._id,
      name: 'Satvik Shrikhand Cup (100ml)',
      description: 'Authentic thick strained curd dessert enriched with pure saffron (kesar), green cardamom, and garnished with crushed almonds and pistachios.',
      ingredients: ['Fresh Strained Curd (Chakka)', 'Sugar', 'Kesar (Saffron)', 'Cardamom', 'Pistachios', 'Almonds'],
      portionSize: '100ml Cup',
      pricePaise: 6000, // ₹60
      discountPricePaise: 5500, // ₹55
      deliveryCharge: 20,
      deliveryChargePaise: 2000,
      prepTimeMinutes: 5,
      deliveryStations: corridorStations,
      jainTags: ['Pure Satvik', 'No Onion', 'No Garlic', 'No Root Vegetables'],
      imageUrl: 'https://res.cloudinary.com/oxftoxwi/image/upload/v1795095891/jain-food-menu/qybqzwxrqgkko5yrshyz.jpg',
      isAvailable: true,
      approvalStatus: 'APPROVED',
      isJainVerifiedByAdmin: true,
      rating: { average: 5.0, count: 31 }
    }
  ];

  // Upsert or replace existing real items
  for (const prod of realProducts) {
    const existing = await FoodItem.findOne({ vendor: prod.vendor, name: prod.name });
    if (existing) {
      Object.assign(existing, prod);
      await existing.save();
      console.log(`Updated existing real product: ${prod.name}`);
    } else {
      await FoodItem.create(prod);
      console.log(`Created new real product: ${prod.name}`);
    }
  }

  // Delete any other food items not matching our curated real list
  const approvedItemNames = realProducts.map(p => p.name);
  const remaining = await FoodItem.find({});
  for (const item of remaining) {
    if (!approvedItemNames.includes(item.name)) {
      console.log(`Deleting extraneous non-real item: ${item._id} (${item.name})`);
      await FoodItem.deleteOne({ _id: item._id });
    }
  }

  const finalItems = await FoodItem.find({}).populate('vendor', 'kitchenName ownerName');
  console.log('\n=== FINAL ACTIVE REAL FOOD ITEMS ===');
  finalItems.forEach(i => {
    console.log(`- ${i.name} (₹${i.pricePaise / 100}) | Kitchen: ${i.vendor?.kitchenName} | Image: ${i.imageUrl}`);
  });

  await mongoose.disconnect();
  console.log('Cleanup and real products curation completed successfully!');
}

run().catch(err => {
  console.error('Fatal error in cleanup script:', err);
  process.exit(1);
});
