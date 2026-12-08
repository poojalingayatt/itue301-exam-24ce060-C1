const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env'), override: true });

const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const { isValidObjectId } = require('../utils/helpers');

/**
 * Helper script to create a doctor login account (User with role: 'doctor')
 * and link it to an existing Doctor document via Doctor.userId.
 *
 * Usage:
 *   node seed/createDoctorAccount.js --doctorId <DOCTOR_ID> --email <EMAIL> --password <PASSWORD> --phone <10_DIGIT_PHONE>
 */
const parseArgs = (argv) => {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i].startsWith('--')) {
      const key = argv[i].slice(2);
      args[key] = argv[i + 1];
      i += 1;
    }
  }
  return args;
};

const run = async () => {
  const { doctorId, email, password, phone } = parseArgs(process.argv.slice(2));

  if (!doctorId || !email || !password || !phone) {
    console.error(
      'Usage: node seed/createDoctorAccount.js --doctorId <DOCTOR_ID> --email <EMAIL> --password <PASSWORD> --phone <10_DIGIT_PHONE>'
    );
    process.exit(1);
  }

  if (!isValidObjectId(doctorId)) {
    console.error('Error: Invalid --doctorId ObjectId format.');
    process.exit(1);
  }

  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri || mongoUri.trim() === '') {
    console.error('Error: MONGO_URI is missing in .env');
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoUri);

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      console.error(`Error: Doctor with ID ${doctorId} not found.`);
      process.exitCode = 1;
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.findOneAndUpdate(
      { email: email.toLowerCase().trim() },
      {
        $set: {
          name: doctor.name,
          email: email.toLowerCase().trim(),
          password: hashedPassword,
          phone,
          role: 'doctor',
        },
      },
      { upsert: true, new: true, runValidators: true }
    );

    doctor.userId = user._id;
    await doctor.save();

    console.log(
      `Doctor login account linked successfully: User(${user.email}, role=${user.role}, _id=${user._id}) -> Doctor(${doctor.name}, _id=${doctor._id})`
    );
  } catch (err) {
    console.error('Failed to create/link doctor account:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

run();
