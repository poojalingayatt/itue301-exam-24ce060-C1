const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const { AppError } = require('../utils/helpers');

const sanitizeUser = (user, extra = {}) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  createdAt: user.createdAt,
  ...extra,
});

/**
 * POST /api/v1/auth/register
 * Registers a new patient account. Never accepts a user-supplied role.
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body || {};

    // Always enforce 'patient' role regardless of any role sent in request body
    const user = new User({
      name,
      email,
      password,
      phone,
      role: 'patient',
    });

    await user.validate();

    if (typeof password !== 'string' || password.trim() === '') {
      throw new AppError('Password is required', 400);
    }

    const existingUser = await User.findOne({ email: user.email });
    if (existingUser) {
      throw new AppError('Email is already registered', 409);
    }

    user.password = await bcrypt.hash(password, 10);
    await user.save();

    return res.status(201).json({
      success: true,
      message: 'Patient registered successfully',
      data: {
        user: sanitizeUser(user),
      },
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/v1/auth/login
 * Authenticates a user and returns a signed JWT along with user details.
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (
      !email ||
      typeof email !== 'string' ||
      !password ||
      typeof password !== 'string'
    ) {
      throw new AppError('Email and password are required', 400);
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) {
      throw new AppError('Invalid email or password', 401);
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new AppError('Invalid email or password', 401);
    }

    const token = jwt.sign(
      { id: user._id.toString(), role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
    );

    let doctorId;
    if (user.role === 'doctor') {
      const doctorProfile = await Doctor.findOne({ userId: user._id }).select('_id').lean();
      if (doctorProfile) doctorId = doctorProfile._id;
    }

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      data: {
        user: sanitizeUser(user, doctorId ? { doctorId } : {}),
      },
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  register,
  login,
};
