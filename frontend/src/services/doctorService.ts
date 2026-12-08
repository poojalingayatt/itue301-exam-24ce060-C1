import type { Doctor } from '../types'
import { ApiError, ENDPOINTS, http } from './api'

interface RawDoctor {
  _id?: string
  id?: string
  name: string
  specialization: string
  consultationFee: number
  isAvailable: boolean
}

interface DoctorsResponse {
  success: boolean
  count: number
  data: RawDoctor[]
}

interface DoctorResponse {
  success: boolean
  message: string
  data: RawDoctor
}

const mapDoctor = (raw: RawDoctor): Doctor => ({
  id: raw._id ?? raw.id ?? '',
  name: raw.name,
  specialization: raw.specialization,
  consultationFee: raw.consultationFee,
  isAvailable: raw.isAvailable,
})

/** GET /api/v1/doctors */
export async function getDoctors(): Promise<Doctor[]> {
  const res = await http<DoctorsResponse>(ENDPOINTS.doctors)
  return (res.data ?? []).map(mapDoctor)
}

/** Resolves a single doctor profile from the cached GET /api/v1/doctors list. */
export async function getDoctorById(id: string): Promise<Doctor> {
  const doctors = await getDoctors()
  const doctor = doctors.find((d) => d.id === id)
  if (!doctor) throw new ApiError('Doctor profile not found.', 404)
  return doctor
}

/** PATCH /api/v1/doctors/:id — authenticated doctor toggles own availability. */
export async function updateDoctorAvailability(
  token: string | null,
  doctorId: string,
  isAvailable: boolean
): Promise<Doctor> {
  const res = await http<DoctorResponse>(ENDPOINTS.updateDoctor, {
    params: { id: doctorId },
    body: { isAvailable },
    token,
  })
  return mapDoctor(res.data)
}
