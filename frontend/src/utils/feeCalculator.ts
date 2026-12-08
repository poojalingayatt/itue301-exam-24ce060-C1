import type { VisitType } from '../types'

/** Video consultations are charged at 80% of the doctor's consultation fee. */
export const VIDEO_FEE_RATE = 0.8

/**
 * Payable fee for a visit — the examination business rule.
 * In-person: the doctor's consultationFee.
 * Video: 80% of consultationFee, rounded to the nearest rupee.
 */
export function calculateFee(consultationFee: number, visitType: VisitType): number {
  if (visitType === 'video') return Math.round(consultationFee * VIDEO_FEE_RATE)
  return consultationFee
}

export function formatCurrency(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`
}
