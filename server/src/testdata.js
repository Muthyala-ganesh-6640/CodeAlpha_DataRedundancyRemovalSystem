/**
 * Test Data Seeder
 * Loads sample records to demonstrate all features:
 * - Exact duplicates
 * - Near duplicates (false positives)
 * - Unique records
 * Run: node src/testdata.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const crypto = require('crypto');
const User = require('./models/User.model');
const Record = require('./models/Record.model');
const AuditLog = require('./models/AuditLog.model');
const { v4: uuidv4 } = require('uuid');

// ── Helper: generate SHA-256 hash ─────────────────────────────────────────────
const generateHash = (data) => {
  const normalized = JSON.stringify(data, Object.keys(data).sort());
  return crypto.createHash('sha256').update(normalized).digest('hex');
};

// ── Sample Records ─────────────────────────────────────────────────────────────
const sampleRecords = [
  // ✅ UNIQUE RECORDS (10)
  { data: { id: 'EMP001', name: 'Alice Johnson',   email: 'alice@techcorp.com',   department: 'Engineering', phone: '555-0101', salary: '85000' }, status: 'unique' },
  { data: { id: 'EMP002', name: 'Bob Smith',        email: 'bob@techcorp.com',     department: 'Marketing',   phone: '555-0102', salary: '72000' }, status: 'unique' },
  { data: { id: 'EMP003', name: 'Carol White',      email: 'carol@techcorp.com',   department: 'HR',          phone: '555-0103', salary: '68000' }, status: 'unique' },
  { data: { id: 'EMP004', name: 'Dave Brown',       email: 'dave@techcorp.com',    department: 'Finance',     phone: '555-0104', salary: '91000' }, status: 'unique' },
  { data: { id: 'EMP005', name: 'Eve Davis',        email: 'eve@techcorp.com',     department: 'Engineering', phone: '555-0105', salary: '88000' }, status: 'unique' },
  { data: { id: 'EMP006', name: 'Frank Miller',     email: 'frank@techcorp.com',   department: 'Sales',       phone: '555-0106', salary: '76000' }, status: 'unique' },
  { data: { id: 'EMP007', name: 'Grace Lee',        email: 'grace@techcorp.com',   department: 'Design',      phone: '555-0107', salary: '79000' }, status: 'unique' },
  { data: { id: 'EMP008', name: 'Henry Wilson',     email: 'henry@techcorp.com',   department: 'Engineering', phone: '555-0108', salary: '93000' }, status: 'unique' },
  { data: { id: 'EMP009', name: 'Iris Taylor',      email: 'iris@techcorp.com',    department: 'Marketing',   phone: '555-0109', salary: '71000' }, status: 'unique' },
  { data: { id: 'EMP010', name: 'Jack Anderson',    email: 'jack@techcorp.com',    department: 'Finance',     phone: '555-0110', salary: '87000' }, status: 'unique' },

  // 🔴 EXACT DUPLICATES (5) — same data as above
  { data: { id: 'EMP001', name: 'Alice Johnson',   email: 'alice@techcorp.com',   department: 'Engineering', phone: '555-0101', salary: '85000' }, status: 'duplicate' },
  { data: { id: 'EMP002', name: 'Bob Smith',        email: 'bob@techcorp.com',     department: 'Marketing',   phone: '555-0102', salary: '72000' }, status: 'duplicate' },
  { data: { id: 'EMP003', name: 'Carol White',      email: 'carol@techcorp.com',   department: 'HR',          phone: '555-0103', salary: '68000' }, status: 'duplicate' },
  { data: { id: 'EMP005', name: 'Eve Davis',        email: 'eve@techcorp.com',     department: 'Engineering', phone: '555-0105', salary: '88000' }, status: 'duplicate' },
  { data: { id: 'EMP007', name: 'Grace Lee',        email: 'grace@techcorp.com',   department: 'Design',      phone: '555-0107', salary: '79000' }, status: 'duplicate' },

  // 🟡 FALSE POSITIVES / NEAR DUPLICATES (5) — slightly different
  { data: { id: 'EMP001B', name: 'Alice Jonhson',   email: 'alice.j@techcorp.com', department: 'Engineering', phone: '555-0101', salary: '85000' }, status: 'false_positive' },
  { data: { id: 'EMP002B', name: 'Robert Smith',    email: 'bob@techcorp.com',     department: 'Marketing',   phone: '555-0102', salary: '72500' }, status: 'false_positive' },
  { data: { id: 'EMP004B', name: 'David Brown',     email: 'dave.b@techcorp.com',  department: 'Finance',     phone: '555-0104', salary: '91000' }, status: 'false_positive' },
  { data: { id: 'EMP006B', name: 'Frank Millar',    email: 'frank@techcorp.com',   department: 'Sales',       phone: '555-0106', salary: '76000' }, status: 'false_positive' },
  { data: { id: 'EMP008B', name: 'Harry Wilson',    email: 'henry.w@techcorp.com', department: 'Engineering', phone: '555-0108', salary: '93000' }, status: 'false_positive' },
];

// ── CSV-style records ──────────────────────────────────────────────────────────
const csvRecords = [
  { data: { product_id: 'PRD001', product_name: 'Laptop Pro 15',    category: 'Electronics', price: '1299.99', stock: '45' }, status: 'unique',        source: 'csv' },
  { data: { product_id: 'PRD002', product_name: 'Wireless Mouse',   category: 'Accessories', price: '29.99',   stock: '200' }, status: 'unique',        source: 'csv' },
  { data: { product_id: 'PRD003', product_name: 'USB-C Hub',        category: 'Accessories', price: '49.99',   stock: '150' }, status: 'unique',        source: 'csv' },
  { data: { product_id: 'PRD004', product_name: 'Monitor 27inch',   category: 'Electronics', price: '399.99',  stock: '30'  }, status: 'unique',        source: 'csv' },
  { data: { product_id: 'PRD005', product_name: 'Mechanical Keyboard', category: 'Accessories', price: '89.99', stock: '75' }, status: 'unique',        source: 'csv' },
  { data: { product_id: 'PRD001', product_name: 'Laptop Pro 15',    category: 'Electronics', price: '1299.99', stock: '45' }, status: 'duplicate',     source: 'csv' },
  { data: { product_id: 'PRD002', product_name: 'Wireless Mouse',   category: 'Accessories', price: '29.99',   stock: '200' }, status: 'duplicate',    source: 'csv' },
  { data: { product_id: 'PRD001C', product_name: 'Laptop Pro 15"',  category: 'Electronics', price: '1299.99', stock: '45' }, status: 'false_positive', source: 'csv' },
];

// ── Text-style records ─────────────────────────────────────────────────────────
const textRecords = [
  { data: { text: 'Meeting scheduled for Monday 9AM in Conference Room A' }, status: 'unique',    source: 'text' },
  { data: { text: 'Project deadline extended to next Friday' },              status: 'unique',    source: 'text' },
  { data: { text: 'New office policy: work from home on Wednesdays' },       status: 'unique',    source: 'text' },
  { data: { text: 'Meeting scheduled for Monday 9AM in Conference Room A' }, status: 'duplicate', source: 'text' },
  { data: { text: 'Meeting scheduled Monday 9AM Conference Room A' },        status: 'false_positive', source: 'text' },
];

const allRecords = [
  ...sampleRecords.map(r => ({ ...r, source: r.source || 'json' })),
  ...csvRecords,
  ...textRecords,
];

// ── Main seeder ────────────────────────────────────────────────────────────────
const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    // Get admin user
    const admin = await User.findOne({ email: 'admin@demo.com' });
    if (!admin) {
      console.error('❌ Admin user not found. Run: node src/seed.js first');
      process.exit(1);
    }

    // Clear existing test records
    const deleted = await Record.deleteMany({ uploadedBy: admin._id });
    console.log(`🗑️  Cleared ${deleted.deletedCount} existing records\n`);

    const batchId = uuidv4();
    const created = { unique: 0, duplicate: 0, false_positive: 0 };

    // Insert all records
    for (const item of allRecords) {
      const hash = generateHash(item.data);
      await Record.create({
        data: item.data,
        hash,
        status: item.status,
        source: item.source || 'json',
        uploadBatch: batchId,
        uploadedBy: admin._id,
        similarityScore: item.status === 'duplicate' ? 1.0
          : item.status === 'false_positive' ? (0.65 + Math.random() * 0.19)
          : null,
      });
      created[item.status]++;
    }

    // Add audit log
    await AuditLog.create({
      action: 'UPLOAD',
      user: admin._id,
      details: {
        batchId,
        source: 'seed',
        total: allRecords.length,
        ...created,
      },
      status: 'success',
    });

    console.log('📊 Test Data Summary:');
    console.log('─────────────────────────────────');
    console.log(`  ✅ Unique records      : ${created.unique}`);
    console.log(`  🔴 Duplicate records   : ${created.duplicate}`);
    console.log(`  🟡 False positives     : ${created.false_positive}`);
    console.log(`  📦 Total records       : ${allRecords.length}`);
    console.log('─────────────────────────────────');
    console.log('\n🎯 Login and check the dashboard:');
    console.log('   URL     : http://localhost:3000');
    console.log('   Email   : admin@demo.com');
    console.log('   Password: demo123\n');

    await mongoose.disconnect();
    console.log('✅ Test data loaded successfully!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
};

seed();
