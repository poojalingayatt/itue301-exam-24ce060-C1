import type { AuthSession, RegisterInput, Role, User } from '../types'
import { ENDPOINTS, http } from './api'

interface RawUser {
  _id?: string
  id?: string
  name: string
  email: string
  phone: string
  role: Role
  doctorId?: string
  createdAt?: string
}

interface RegisterResponse {
  success: boolean
  message: string
  data: { user: RawUser }
}

interface LoginResponse {
  success: boolean
  message: string
  token: string
  data: { user: RawUser }
}

const mapUser = (raw: RawUser): User => ({
  id: raw._id ?? raw.id ?? '',
  name: raw.name,
  email: raw.email,
  phone: raw.phone,
  role: raw.role,
  ...(raw.doctorId ? { doctorId: raw.doctorId } : {}),
  ...(raw.createdAt ? { createdAt: raw.createdAt } : {}),
})

/** POST /api/v1/auth/register — always creates a patient account on the server. */
export async function registerUser(input: RegisterInput): Promise<User> {
  const res = await http<RegisterResponse>(ENDPOINTS.register, {
    body: {
      name: input.name.trim(),
      email: input.email.trim(),
      password: input.password,
      phone: input.phone.trim(),
    },
  })
  return mapUser(res.data.user)
}

/** POST /api/v1/auth/login — backend JWT and user.role are authoritative. */
export async function loginUser(email: string, password: string): Promise<AuthSession> {
  const res = await http<LoginResponse>(ENDPOINTS.login, {
    body: {
      email: email.trim(),
      password,
    },
  })
  const user = mapUser(res.data.user)
  return {
    user,
    token: res.token,
    role: user.role,
  }
}
