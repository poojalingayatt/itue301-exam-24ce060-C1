import type { Appointment, AppointmentStatus, VisitType } from '../types'

/** The only eight bookable slots. */
export const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'] as const

/** Doctors may only move an appointment forward through this sequence. */
export const STATUS_FLOW: AppointmentStatus[] = ['booked', 'checked-in', 'in-consultation', 'completed']

export const ALL_STATUSES: AppointmentStatus[] = [...STATUS_FLOW, 'cancelled']

export const VISIT_TYPES: VisitType[] = ['in-person', 'video']

/** Reusable colour map for status badges. */
export const STATUS_STYLES: Record<AppointmentStatus, { label: string; className: string; dot: string }> = {
  booked: { label: 'Booked', className: 'bg-st-booked-soft text-st-booked', dot: 'bg-st-booked' },
  'checked-in': { label: 'Checked-in', className: 'bg-st-checked-soft text-st-checked', dot: 'bg-st-checked' },
  'in-consultation': {
    label: 'In consultation',
    className: 'bg-st-consult-soft text-st-consult',
    dot: 'bg-st-consult',
  },
  completed: { label: 'Completed', className: 'bg-st-completed-soft text-st-completed', dot: 'bg-st-completed' },
  cancelled: { label: 'Cancelled', className: 'bg-st-cancelled-soft text-st-cancelled', dot: 'bg-st-cancelled' },
}

export const VISIT_LABELS: Record<VisitType, string> = {
  'in-person': 'In-person',
  video: 'Video consultation',
}

/** Next status in the sequence, or null when none is allowed (completed / cancelled). */
export function getNextStatus(status: AppointmentStatus): AppointmentStatus | null {
  const i = STATUS_FLOW.indexOf(status)
  if (i === -1 || i === STATUS_FLOW.length - 1) return null
  return STATUS_FLOW[i + 1]
}

export function canCancel(status: AppointmentStatus): boolean {
  return status === 'booked'
}

export type StatusFilter = 'All' | AppointmentStatus
export type TypeFilter = 'All' | VisitType

/** Both filters applied together to an already-fetched list. */
export function filterAppointments(appointments: Appointment[], status: StatusFilter, type: TypeFilter) {
  return appointments.filter(
    (a) => (status === 'All' || a.status === status) && (type === 'All' || a.visitType === type)
  )
}

export function countByStatus(appointments: Appointment[]): Record<AppointmentStatus, number> {
  const counts = { booked: 0, 'checked-in': 0, 'in-consultation': 0, completed: 0, cancelled: 0 }
  for (const a of appointments) counts[a.status] += 1
  return counts
}

/** Chronological order: date, then slot. */
export function sortBySchedule(a: Appointment, b: Appointment) {
  return a.date === b.date ? a.timeSlot.localeCompare(b.timeSlot) : a.date.localeCompare(b.date)
}

export function isActive(a: Appointment) {
  return a.status !== 'cancelled' && a.status !== 'completed'
}
