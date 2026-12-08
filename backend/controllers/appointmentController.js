const appointmentService = require('../services/appointmentService');
const appointmentEvents = require('../events/appointmentEvents');

/**
 * POST /api/v1/appointments
 * Books a new appointment for the authenticated patient and emits appointment-booked asynchronously.
 */
const bookAppointment = async (req, res, next) => {
  try {
    const { doctorId, date, timeSlot, visitType } = req.validatedAppointment;

    const { appointment, doctorName } = await appointmentService.bookAppointment({
      patientId: req.user.id,
      doctorId,
      date,
      timeSlot,
      visitType,
    });

    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
    });

    return res.status(201).json({
      success: true,
      message: 'Appointment booked successfully',
      data: appointment,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/v1/appointments/my
 * Returns appointments belonging only to the authenticated patient, newest date first.
 */
const getMyAppointments = async (req, res, next) => {
  try {
    const appointments = await appointmentService.getPatientAppointments(req.user.id);

    return res.status(200).json({
      success: true,
      count: appointments.length,
      data: appointments,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/v1/appointments/doctor (Supplemental endpoint)
 * Returns appointments assigned to the authenticated doctor.
 */
const getDoctorAppointments = async (req, res, next) => {
  try {
    const appointments = await appointmentService.getDoctorAppointments(req.user.id);

    return res.status(200).json({
      success: true,
      count: appointments.length,
      data: appointments,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * PATCH /api/v1/appointments/:id/cancel
 * Cancels an appointment owned by the authenticated patient if currently 'booked'.
 */
const cancelAppointment = async (req, res, next) => {
  try {
    const appointment = await appointmentService.cancelAppointment(req.params.id, req.user.id);

    return res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully',
      data: appointment,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * PATCH /api/v1/appointments/:id/status
 * Advances an appointment's status sequentially for the assigned doctor.
 */
const updateAppointmentStatus = async (req, res, next) => {
  try {
    const { status } = req.body || {};
    const appointment = await appointmentService.updateAppointmentStatus(
      req.params.id,
      req.user.id,
      status
    );

    return res.status(200).json({
      success: true,
      message: 'Appointment status updated successfully',
      data: appointment,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  bookAppointment,
  getMyAppointments,
  getDoctorAppointments,
  cancelAppointment,
  updateAppointmentStatus,
};
