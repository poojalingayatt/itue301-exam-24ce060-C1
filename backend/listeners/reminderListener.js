const appointmentEvents = require('../events/appointmentEvents');

let listenerRegistered = false;

/**
 * Registers the 'appointment-booked' listener exactly once at server startup.
 * Simulates an asynchronous 2-second SMS reminder without blocking HTTP responses.
 */
const registerReminderListener = () => {
  if (listenerRegistered) return;
  listenerRegistered = true;

  appointmentEvents.on('appointment-booked', async (payload) => {
    try {
      const { appointmentNo, doctorName, date, timeSlot } = payload || {};
      const dateStr =
        date instanceof Date ? date.toISOString().split('T')[0] : String(date || '');

      console.log(
        `[REMINDER] start ${new Date().toISOString()} | Appointment ${appointmentNo} with ${doctorName} on ${dateStr} at ${timeSlot}`
      );

      await new Promise((resolve) => setTimeout(resolve, 2000));

      console.log(
        `[REMINDER] done ${new Date().toISOString()} | SMS reminder sent for ${appointmentNo}`
      );
    } catch (err) {
      console.error(`[REMINDER] error: ${err.message}`);
    }
  });
};

module.exports = registerReminderListener;
