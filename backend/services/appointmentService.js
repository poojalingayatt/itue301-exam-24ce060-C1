const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const calculateFee = require('../utils/calculateFee');
const generateAppointmentNo = require('../utils/generateAppointmentNo');
const { normalizeDateToUTC, isValidObjectId, AppError } = require('../utils/helpers');

const ALLOWED_STATUS_TRANSITIONS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

const MAX_APPOINTMENT_NO_RETRIES = 5;

/**
 * Books a new appointment after verifying doctor availability, slot clash, and server-side fee.
 */
const bookAppointment = async ({ patientId, doctorId, date, timeSlot, visitType }) => {
  const normalizedDate = normalizeDateToUTC(date);
  if (!normalizedDate) {
    throw new AppError('Invalid appointment date', 400);
  }

  const doctor = await Doctor.findById(doctorId);
  if (!doctor) {
    throw new AppError('Doctor not found', 400);
  }

  if (!doctor.isAvailable) {
    throw new AppError('Doctor is currently unavailable for appointments', 400);
  }

  const existingAppointment = await Appointment.findOne({
    doctorId,
    date: normalizedDate,
    timeSlot,
    status: { $ne: 'cancelled' },
  });

  if (existingAppointment) {
    throw new AppError('Selected time slot is already occupied for this doctor', 409);
  }

  const fee = calculateFee(doctor.consultationFee, visitType);

  let appointment = null;
  for (let attempt = 1; attempt <= MAX_APPOINTMENT_NO_RETRIES; attempt += 1) {
    const appointmentNo = generateAppointmentNo();
    try {
      appointment = await Appointment.create({
        appointmentNo,
        patientId,
        doctorId,
        date: normalizedDate,
        timeSlot,
        visitType,
        fee,
        status: 'booked',
      });
      break;
    } catch (err) {
      const isAppointmentNoCollision =
        err.code === 11000 && err.keyPattern && err.keyPattern.appointmentNo;
      if (!isAppointmentNoCollision || attempt === MAX_APPOINTMENT_NO_RETRIES) {
        throw err;
      }
    }
  }

  return { appointment, doctorName: doctor.name };
};

/**
 * Retrieves all appointments belonging to a specific patient, newest date first.
 */
const getPatientAppointments = async (patientId) =>
  Appointment.find({ patientId })
    .sort({ date: -1, createdAt: -1 })
    .populate('doctorId', 'name specialization');

/**
 * Supplemental endpoint service: retrieves all appointments assigned to the authenticated doctor.
 */
const getDoctorAppointments = async (doctorUserId) => {
  const doctor = await Doctor.findOne({ userId: doctorUserId }).select('_id').lean();
  if (!doctor) {
    throw new AppError('Linked doctor profile not found for this account', 403);
  }

  return Appointment.find({ doctorId: doctor._id })
    .sort({ date: 1, timeSlot: 1 })
    .populate('patientId', 'name phone');
};

/**
 * Cancels an appointment owned by the patient if its current status is 'booked'.
 */
const cancelAppointment = async (appointmentId, patientId) => {
  if (!isValidObjectId(appointmentId)) {
    throw new AppError('Invalid appointment ID format', 400);
  }

  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) {
    throw new AppError('Appointment not found', 404);
  }

  if (appointment.patientId.toString() !== patientId) {
    throw new AppError('You are not authorized to cancel another patient\'s appointment', 403);
  }

  if (appointment.status !== 'booked') {
    throw new AppError(
      `Cannot cancel appointment in '${appointment.status}' status. Only 'booked' appointments can be cancelled`,
      400
    );
  }

  appointment.status = 'cancelled';
  await appointment.save();
  await appointment.populate('doctorId', 'name specialization');

  return appointment;
};

/**
 * Progresses appointment status sequentially: booked -> checked-in -> in-consultation -> completed.
 */
const updateAppointmentStatus = async (appointmentId, doctorUserId, nextStatus) => {
  if (!isValidObjectId(appointmentId)) {
    throw new AppError('Invalid appointment ID format', 400);
  }

  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) {
    throw new AppError('Appointment not found', 404);
  }

  const doctor = await Doctor.findOne({ userId: doctorUserId });
  if (!doctor || appointment.doctorId.toString() !== doctor._id.toString()) {
    throw new AppError('You are not authorized to update another doctor\'s appointment', 403);
  }

  const expectedNextStatus = ALLOWED_STATUS_TRANSITIONS[appointment.status];
  if (!nextStatus || expectedNextStatus !== nextStatus) {
    throw new AppError(
      `Invalid status transition from '${appointment.status}' to '${nextStatus || 'none'}'`,
      400
    );
  }

  appointment.status = nextStatus;
  await appointment.save();
  await appointment.populate('patientId', 'name phone');

  return appointment;
};

module.exports = {
  bookAppointment,
  getPatientAppointments,
  getDoctorAppointments,
  cancelAppointment,
  updateAppointmentStatus,
};
