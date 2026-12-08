/**
 * Generates a unique appointment number in the format: MS + timestamp + 4 random digits.
 * Example: MS17651808001234567
 */
const generateAppointmentNo = () => {
  const timestamp = Date.now();
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `MS${timestamp}${randomDigits}`;
};

module.exports = generateAppointmentNo;
