const Doctor = require('../models/Doctor');
const { cache, DOCTORS_CACHE_KEY } = require('../utils/cache');
const { isValidObjectId, AppError } = require('../utils/helpers');

/**
 * GET /api/v1/doctors
 * Returns all doctors, utilizing node-cache with X-Cache HIT/MISS headers.
 */
const getDoctors = async (_req, res, next) => {
  try {
    const cachedDoctors = cache.get(DOCTORS_CACHE_KEY);

    if (cachedDoctors !== undefined) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        count: cachedDoctors.length,
        data: cachedDoctors,
      });
    }

    const doctors = await Doctor.find()
      .select('_id name specialization consultationFee isAvailable')
      .lean();

    cache.set(DOCTORS_CACHE_KEY, doctors);
    res.set('X-Cache', 'MISS');

    return res.status(200).json({
      success: true,
      count: doctors.length,
      data: doctors,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * PATCH /api/v1/doctors/:id
 * Allows the authenticated doctor to toggle their own availability and invalidates the doctors cache.
 */
const toggleDoctorAvailability = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      throw new AppError('Invalid doctor ID format', 400);
    }

    const doctor = await Doctor.findById(id);
    if (!doctor) {
      throw new AppError('Doctor not found', 404);
    }

    if (!doctor.userId || doctor.userId.toString() !== req.user.id) {
      throw new AppError('You are not authorized to modify another doctor\'s availability', 403);
    }

    if (req.body && req.body.isAvailable !== undefined) {
      if (typeof req.body.isAvailable !== 'boolean') {
        throw new AppError('isAvailable must be a boolean value', 400);
      }
      doctor.isAvailable = req.body.isAvailable;
    } else {
      doctor.isAvailable = !doctor.isAvailable;
    }

    await doctor.save();
    cache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      message: 'Doctor availability updated successfully',
      data: {
        _id: doctor._id,
        name: doctor.name,
        specialization: doctor.specialization,
        consultationFee: doctor.consultationFee,
        isAvailable: doctor.isAvailable,
      },
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getDoctors,
  toggleDoctorAvailability,
};
