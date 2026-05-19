/**
 * Seed script — creates the default admin user
 * Run once: node src/seed.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User.model');

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Remove existing admin if any
    await User.deleteOne({ email: 'admin@demo.com' });

    // Create admin user
    const admin = await User.create({
      name: 'Admin',
      email: 'admin@demo.com',
      password: 'demo123',
      role: 'admin',
    });

    console.log('✅ Admin user created:');
    console.log('   Email   : admin@demo.com');
    console.log('   Password: demo123');
    console.log('   Role    : admin');

    await mongoose.disconnect();
    console.log('✅ Done. You can now login.');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed failed:', err.message);
    process.exit(1);
  }
};

seed();
