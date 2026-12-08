import type { Appointment, AppointmentStatus, NewAppointmentInput, VisitType } from '../types'
import { ENDPOINTS, http } from './api'

interface PopulatedPerson {
  _id?: string
  id?: string
  name?: string
  specialization?: string
  phone?: string
}

interface RawAppointment {
  _id?: string
  id?: string
  appointmentNo: string
  patientId: string | PopulatedPerson
  doctorId: string | PopulatedPerson
  date: string
  timeSlot: string
  visitType: VisitType
  status: AppointmentStatus
  fee: number
  createdAt: string
  updatedAt: string
}

interface AppointmentResponse {
  success: boolean
  message?: string
  data: RawAppointment
}

interface AppointmentsListResponse {
  success: boolean
  count: number
  data: RawAppointment[]
}

const mapAppointment = (raw: RawAppointment): Appointment => {
  const doctorObj = typeof raw.doctorId === 'object' && raw.doctorId !== null ? raw.doctorId : null
  const patientObj = typeof raw.patientId === 'object' && raw.patientId !== null ? raw.patientId : null

  return {
    id: raw._id ?? raw.id ?? '',
    appointmentNo: raw.appointmentNo,
    patientId: patientObj ? (patientObj._id ?? patientObj.id ?? '') : String(raw.patientId ?? ''),
    patientName: patientObj?.name,
    patientPhone: patientObj?.phone,
    doctorId: doctorObj ? (doctorObj._id ?? doctorObj.id ?? '') : String(raw.doctorId ?? ''),
    doctorName: doctorObj?.name ?? 'Doctor',
    specialization: doctorObj?.specialization,
    date: typeof raw.date === 'string' ? raw.date.slice(0, 10) : '',
    timeSlot: raw.timeSlot,
    visitType: raw.visitType,
    status: raw.status,
    fee: raw.fee,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  }
}

/** POST /api/v1/appointments — server calculates fee and generates appointmentNo. */
export async function createAppointment(
  token: string | null,
  input: NewAppointmentInput
): Promise<Appointment> {
  const res = await http<AppointmentResponse>(ENDPOINTS.createAppointment, {
    body: {
      doctorId: input.doctorId,
      date: input.date,
      timeSlot: input.timeSlot,
      visitType: input.visitType,
    },
    token,
  })
  return mapAppointment(res.data)
}

/** GET /api/v1/appointments/my */
export async function getMyAppointments(token: string | null): Promise<Appointment[]> {
  const res = await http<AppointmentsListResponse>(ENDPOINTS.myAppointments, { token })
  return (res.data ?? []).map(mapAppointment)
}

/** PATCH /api/v1/appointments/:id/cancel */
export async function cancelAppointment(token: string | null, id: string): Promise<Appointment> {
  const res = await http<AppointmentResponse>(ENDPOINTS.cancelAppointment, {
    params: { id },
    token,
  })
  return mapAppointment(res.data)
}

/** GET /api/v1/appointments/doctor (Supplemental authenticated doctor endpoint) */
export async function getDoctorAppointments(token: string | null): Promise<Appointment[]> {
  const res = await http<AppointmentsListResponse>(ENDPOINTS.doctorAppointments, { token })
  return (res.data ?? []).map(mapAppointment)
}

/** PATCH /api/v1/appointments/:id/status */
export async function updateAppointmentStatus(
  token: string | null,
  id: string,
  status: AppointmentStatus
): Promise<Appointment> {
  const res = await http<AppointmentResponse>(ENDPOINTS.updateStatus, {
    params: { id },
    body: { status },
    token,
  })
  return mapAppointment(res.data)
}
