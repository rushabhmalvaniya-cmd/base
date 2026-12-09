require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

const COUNT = Number(process.argv[2]) || 1500;

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const password = await bcrypt.hash('Pass@1234', 10); // hash once, reuse for all
  const docs = Array.from({ length: COUNT }, (_, i) => ({
    name: `Test Student ${i + 1}`,
    email: `test.student${i + 1}@demo.com`,
    password,
    role: 'student',
    isActive: i % 15 !== 0, // every 15th one is inactive
  }));
  try {
    await User.insertMany(docs, { ordered: false }); // insertMany skips the save hook, so no double hashing
    console.log(`added ${COUNT} students`);
  } catch (err) {
    console.log('done (existing emails were skipped):', err.writeErrors?.length ?? 0, 'duplicates');
  }
  await mongoose.disconnect();
})();

// node scripts/seed-many.js 2000