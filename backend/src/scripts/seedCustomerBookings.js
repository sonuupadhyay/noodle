import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Order } from '../models/Order.js';
import { Vendor } from '../models/Vendor.js';
import { Journey } from '../models/Journey.js';

async function run() {
  await connectDB();
  const arpita = await User.findOne({ phone: '9630454545' });
  if (arpita) {
    const existing = await Order.findOne({ customer: arpita._id });
    if (!existing) {
      const vendor = await Vendor.findOne({ status: 'APPROVED' }) || await Vendor.findOne({});
      await Order.create({
        orderNumber: 'PJM-261127-C84192',
        customer: arpita._id,
        vendor: vendor._id,
        trainNumber: '12952',
        trainName: 'Mumbai Rajdhani Express',
        deliveryStationCode: 'BPL',
        deliveryStationName: 'Bhopal Junction',
        coach: 'B2',
        seat: '24',
        passengerName: 'arpita jain',
        passengerPhone: '9630454545',
        journeyDate: new Date('2026-11-27'),
        expectedArrival: new Date('2026-11-27T14:30:00Z'),
        scheduledArrival: new Date('2026-11-27T14:20:00Z'),
        currentDelayMinutes: 10,
        items: [
          {
            foodItem: vendor._id,
            name: 'Special Jain Deluxe Thali',
            quantity: 2,
            pricePaise: 28000,
            subtotalPaise: 56000
          },
          {
            foodItem: vendor._id,
            name: 'Satvik Shrikhand Cup',
            quantity: 2,
            pricePaise: 6000,
            subtotalPaise: 12000
          }
        ],
        pricing: {
          foodSubtotalPaise: 68000,
          gstPaise: 3400,
          deliveryFeePaise: 5000,
          platformFeePaise: 1000,
          discountPaise: 5000,
          totalPayablePaise: 72400,
          vendorPayablePaise: 54400,
          platformCommissionPaise: 13600,
          deliveryPartnerPayablePaise: 5000
        },
        orderStatus: 'DELIVERED',
        paymentStatus: 'PAID',
        deliveryOTP: '4829',
        statusHistory: [
          { status: 'ORDER_PLACED', timestamp: new Date('2026-11-27T11:00:00Z'), note: 'Order placed by passenger' },
          { status: 'DELIVERED', timestamp: new Date('2026-11-27T14:35:00Z'), note: 'Delivered to berth B2-24 at Bhopal Jn' }
        ]
      });
      console.log('Created order for arpita jain');
    }

    // Ensure Journey records exist for all customers
    const allCustomers = await User.find({ role: 'CUSTOMER' });
    for (const c of allCustomers) {
      const jCount = await Journey.countDocuments({ customer: c._id });
      if (jCount === 0) {
        await Journey.create({
          customer: c._id,
          trainNumber: '12952',
          trainName: 'Mumbai Central - New Delhi Rajdhani Express',
          pnr: '24158421' + c.phone.slice(-2),
          verificationStatus: 'API_VERIFIED',
          journeyDate: new Date(),
          boardingStation: 'MMCT',
          destinationStation: 'NDLS',
          coach: 'B3',
          seat: '36',
          passengerCount: 2,
          passengers: [
            { name: c.name, age: 34, berth: 'Lower' },
            { name: 'Family Member', age: 30, berth: 'Middle' }
          ]
        });
        console.log(`Created verified journey for ${c.name}`);
      }
    }
  }
  process.exit(0);
}

run().catch(e => { console.error(e); process.exit(1); });
