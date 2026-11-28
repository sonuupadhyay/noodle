import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';

async function run() {
  await connectDB();

  const emailMap = {
    '8887776665': 'ambar.jain@gmail.com',
    '9988776602': 'ramesh.passenger@gmail.com',
    '9693348326': 'passenger.8326@gmail.com',
    '9999988888': 'passenger.8888@gmail.com',
    '9630454545': 'arpita.jain@gmail.com'
  };

  for (const [phone, email] of Object.entries(emailMap)) {
    const res = await User.updateOne(
      { phone },
      { $set: { email } }
    );
    console.log(`Updated ${phone} -> ${email} (matched: ${res.matchedCount})`);
  }

  // Also ensure any other CUSTOMER without an email gets an email
  const allCustomers = await User.find({ role: 'CUSTOMER' });
  for (const c of allCustomers) {
    if (!c.email) {
      const generated = `${(c.name || 'passenger').toLowerCase().replace(/\s+/g, '.')}.${c.phone.slice(-4)}@gmail.com`;
      c.email = generated;
      await c.save();
      console.log(`Assigned default email to ${c.phone}: ${generated}`);
    }
  }

  const finalUsers = await User.find({ role: 'CUSTOMER' }).lean();
  console.log('FINAL CUSTOMERS:', finalUsers.map(u => ({ name: u.name, phone: u.phone, email: u.email })));
  process.exit(0);
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
