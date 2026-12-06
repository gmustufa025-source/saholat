require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const Service = require('../models/Service');
const Booking = require('../models/Booking');

const seedDatabase = async () => {
  try {
    await connectDB();

    const passwordHash = await bcrypt.hash('Password123!', 10);

    const demoUsers = [
      {
        name: 'Ayesha Khan',
        email: 'customer@sahulat.pk',
        password: passwordHash,
        role: 'customer',
        walletBalance: 8500,
      },
      {
        name: 'Bilal Ahmed',
        email: 'provider@sahulat.pk',
        password: passwordHash,
        role: 'provider',
        walletBalance: 0,
      },
      {
        name: 'Tariq Mahmood',
        email: 'pending.provider@sahulat.pk',
        password: passwordHash,
        role: 'provider',
        walletBalance: 0,
      },
      {
        name: 'Sana Admin',
        email: 'admin@sahulat.pk',
        password: passwordHash,
        role: 'admin',
        walletBalance: 0,
      },
    ];

    for (const u of demoUsers) {
      await User.findOneAndUpdate({ email: u.email }, u, { upsert: true, new: true });
    }

    const customer = await User.findOne({ email: 'customer@sahulat.pk' });
    const verifiedProvider = await User.findOne({ email: 'provider@sahulat.pk' });
    const pendingProvider = await User.findOne({ email: 'pending.provider@sahulat.pk' });

    await ProviderProfile.findOneAndUpdate(
      { user: verifiedProvider._id },
      {
        user: verifiedProvider._id,
        bio: 'Experienced home electrician, plumber, and AC technician serving Karachi.',
        categories: ['Home', 'Maintenance'],
        areas: ['Korangi', 'DHA', 'Gulshan', 'Karsaz'],
        documents: [
          {
            fileName: 'cnic-verified.png',
            fileUrl: 'https://via.placeholder.com/600x380?text=Verified+CNIC',
          },
        ],
        verificationStatus: 'verified',
        rejectionReason: '',
      },
      { upsert: true, new: true }
    );

    await ProviderProfile.findOneAndUpdate(
      { user: pendingProvider._id },
      {
        user: pendingProvider._id,
        bio: 'Certified home caregiver and deep cleaning specialist.',
        categories: ['Cleaning', 'Health'],
        areas: ['Clifton', 'PECHS', 'North Nazimabad'],
        documents: [
          {
            fileName: 'cnic-pending.png',
            fileUrl: 'https://via.placeholder.com/600x380?text=Pending+CNIC+Doc',
          },
        ],
        verificationStatus: 'pending',
        rejectionReason: '',
      },
      { upsert: true, new: true }
    );

    const sampleServices = [
      {
        title: 'AC Servicing & Gas Check',
        category: 'Home',
        description: 'Complete indoor/outdoor unit wash, filter clean, and cooling check.',
        price: 2500,
        provider: verifiedProvider._id,
      },
      {
        title: 'Emergency Plumbing & Leak Fix',
        category: 'Maintenance',
        description: 'Pipe leak repair, tap replacement, and basin/sink drainage fix.',
        price: 1800,
        provider: verifiedProvider._id,
      },
      {
        title: 'UPS, Switchboard & Wiring Repair',
        category: 'Home',
        description: 'Breaker trips, UPS changeover, and socket/fan electrical fault repair.',
        price: 1500,
        provider: verifiedProvider._id,
      },
      {
        title: 'Home Deep Cleaning Package',
        category: 'Cleaning',
        description: 'Floor scrubbing, kitchen degreasing, and bathroom sanitization.',
        price: 4200,
        provider: verifiedProvider._id,
      },
    ];

    for (const s of sampleServices) {
      await Service.findOneAndUpdate({ title: s.title }, s, { upsert: true, new: true });
    }

    const firstService = await Service.findOne({ title: 'AC Servicing & Gas Check' });

    await Booking.findOneAndUpdate(
      { trackingNumber: 'SH-2026-0001' },
      {
        trackingNumber: 'SH-2026-0001',
        customer: customer._id,
        provider: verifiedProvider._id,
        service: firstService._id,
        area: 'Karsaz',
        address: 'House 14-B, Main Karsaz Road, Karachi',
        scheduledDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
        amount: firstService.price,
        status: 'Accepted',
        statusHistory: [
          {
            status: 'Requested',
            updatedBy: customer._id,
            note: 'Booking requested by customer',
            changedAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
          },
          {
            status: 'Accepted',
            updatedBy: verifiedProvider._id,
            note: 'Provider accepted the job',
            changedAt: new Date(Date.now() - 60 * 60 * 1000),
          },
        ],
        paymentStatus: 'unpaid',
      },
      { upsert: true, new: true }
    );

    console.log('Sahulat database seeded successfully!');
    console.log('Demo logins (password for all): Password123!');
    console.log('Customer: customer@sahulat.pk');
    console.log('Verified Provider: provider@sahulat.pk');
    console.log('Pending Provider: pending.provider@sahulat.pk');
    console.log('Admin: admin@sahulat.pk');
    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
};

seedDatabase();
