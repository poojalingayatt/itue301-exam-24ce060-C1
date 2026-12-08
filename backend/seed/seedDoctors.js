const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env'), override: true });

const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');

const DOCTORS_SEED_DATA = [
  {
    name: 'Dr. Aarav Patel',
    specialization: 'General Physician',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Meera Shah',
    specialization: 'Dermatologist',
    consultationFee: 800,
    isAvailable: true,
  },
  {
    name: 'Dr. Vikram Mehta',
    specialization: 'Cardiologist',
    consultationFee: 1200,
    isAvailable: false,
  },
];

const seedDoctors = async () => {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri || mongoUri.trim() === '') {
    console.error('Error: MONGO_URI is missing in .env');
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB for seeding...');

    for (const doc of DOCTORS_SEED_DATA) {
      const result = await Doctor.findOneAndUpdate(
        { name: doc.name, specialization: doc.specialization },
        { $set: doc },
        { upsert: true, new: true, runValidators: true }
      );
      console.log(
        `Seeded: ${result.name} (${result.specialization}) | Fee: ${result.consultationFee} | Available: ${result.isAvailable} | _id: ${result._id}`
      );
    }

    console.log('Doctor seeding completed without duplicates.');
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedDoctors();
