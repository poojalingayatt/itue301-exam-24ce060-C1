/**
 * Calculates the consultation fee based on visit type.
 * In-person visits are charged full consultationFee; video visits receive a 20% discount.
 */
const calculateFee = (consultationFee, visitType = 'in-person') => {
  if (visitType === 'video') {
    return Math.round(consultationFee * 0.8);
  }
  return consultationFee;
};

module.exports = calculateFee;
