export type Role = 'patient' | 'doctor' | 'admin'

export type AppointmentStatus =
  | 'booked'
  | 'checked-in'
  | 'in-consultation'
  | 'completed'
  | 'cancelled'

export type VisitType = 'in-person' | 'video'

export interface User {
  id: string
  name: string
  email: string
  phone: string
  role: Role
  /** Only for doctor accounts: the linked Doctor profile ObjectId. */
  doctorId?: string
  createdAt?: string
}

export interface Doctor {
  id: string
  name: string
  specialization: string
  consultationFee: number
  isAvailable: boolean
  qualification?: string
  experienceYears?: number
  room?: string
}

export interface Appointment {
  id: string
  appointmentNo: string
  patientId: string
  patientName?: string
  patientPhone?: string
  doctorId: string
  doctorName: string
  specialization?: string
  /** ISO calendar date, YYYY-MM-DD */
  date: string
  timeSlot: string
  visitType: VisitType
  status: AppointmentStatus
  fee: number
  createdAt: string
  updatedAt: string
}

export interface AuthSession {
  user: User
  token: string
  role: Role
}

export interface NewAppointmentInput {
  doctorId: string
  date: string
  timeSlot: string
  visitType: VisitType
}

export interface RegisterInput {
  name: string
  email: string
  phone: string
  password: string
}
