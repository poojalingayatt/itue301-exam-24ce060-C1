const Appointment = require('../models/Appointment');
const {
  normalizeDateToUTC,
  getTodayUTC,
  isValidObjectId,
} = require('../utils/helpers');

/**
 * Validates appointment booking input before any database call.
 */
const validateAppointment = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body || {};

  if (!isValidObjectId(doctorId)) {
    return res.status(400).json({
      success: false,
      message: 'Valid doctorId is required',
    });
  }

  const normalizedDate = normalizeDateToUTC(date);
  if (!normalizedDate) {
    return res.status(400).json({
      success: false,
      message: 'Valid appointment date is required (e.g., YYYY-MM-DD)',
    });
  }

  if (normalizedDate < getTodayUTC()) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date cannot be in the past',
    });
  }

  if (!Appointment.TIME_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `Invalid timeSlot. Allowed slots: ${Appointment.TIME_SLOTS.join(', ')}`,
    });
  }

  const resolvedVisitType = visitType === undefined ? 'in-person' : visitType;
  if (!Appointment.VISIT_TYPES.includes(resolvedVisitType)) {
    return res.status(400).json({
      success: false,
      message: `Invalid visitType. Allowed types: ${Appointment.VISIT_TYPES.join(', ')}`,
    });
  }

  req.validatedAppointment = {
    doctorId,
    date: normalizedDate,
    timeSlot,
    visitType: resolvedVisitType,
  };

  return next();
};

module.exports = validateAppointment;
