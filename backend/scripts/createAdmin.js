require('dotenv').config();
const readline = require('readline');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

const ask = (rl, question) =>
  new Promise((resolve) => rl.question(question, (ans) => resolve(ans.trim())));

const run = async () => {
  await connectDB();

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    console.log('\n=== AgriGrade Controlled Admin Account Setup ===\n');
    const setupSecret = process.argv[2] || (await ask(rl, 'Enter ADMIN_SETUP_SECRET: '));

    if (!process.env.ADMIN_SETUP_SECRET || setupSecret !== process.env.ADMIN_SETUP_SECRET) {
      console.error('Error: Invalid ADMIN_SETUP_SECRET. Aborting admin creation.');
      process.exit(1);
    }

    const name = process.argv[3] || (await ask(rl, 'Admin Full Name: '));
    const email = process.argv[4] || (await ask(rl, 'Admin Email: '));
    const phone = process.argv[5] || (await ask(rl, 'Admin Phone: '));
    const address = process.argv[6] || (await ask(rl, 'Admin Office Address: '));
    const password = process.argv[7] || (await ask(rl, 'Admin Password (min 6 chars): '));

    if (!name || !email || !phone || !address || !password || password.length < 6) {
      console.error('Error: All fields are required and password must be at least 6 characters.');
      process.exit(1);
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      console.error(`Error: User with email ${email} already exists.`);
      process.exit(1);
    }

    const admin = await User.create({
      name,
      email: email.toLowerCase(),
      phone,
      address,
      password,
      role: 'admin',
      isActive: true,
    });

    console.log(`\nSuccess! Admin created: ${admin.name} (${admin.email})`);
  } finally {
    rl.close();
    await mongoose.disconnect();
  }
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
