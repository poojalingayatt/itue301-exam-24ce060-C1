require('dotenv').config({ override: true });

const express = require('express');
const cors = require('cors');

const { validateEnv } = require('./config/env');
const connectDB = require('./config/db');
const registerReminderListener = require('./listeners/reminderListener');

const User = require('./models/User');
const Doctor = require('./models/Doctor');
const Appointment = require('./models/Appointment');

const requestLogger = require('./middleware/requestLogger');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');

// Validate mandatory environment variables before initializing app/DB
try {
  validateEnv();
} catch (err) {
  console.error(`Startup configuration error: ${err.message}`);
  process.exit(1);
}

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL,
    exposedHeaders: ['X-Cache'],
  })
);
app.use(express.json());
app.use(requestLogger);

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/doctors', doctorRoutes);
app.use('/api/v1/appointments', appointmentRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = Number(process.env.PORT) || 5000;

const startServer = async () => {
  try {
    await connectDB();

    // Ensure all Mongoose indexes (including Appointment compound indexes) exist in MongoDB
    await Promise.all([
      User.syncIndexes(),
      Doctor.syncIndexes(),
      Appointment.syncIndexes(),
    ]);

    registerReminderListener();

    app.listen(PORT, () => {
      console.log(`MediSlot backend server running on port ${PORT}`);
    });
  } catch (err) {
    console.error(`Failed to start server: ${err.message}`);
    process.exit(1);
  }
};

startServer();

module.exports = app;
