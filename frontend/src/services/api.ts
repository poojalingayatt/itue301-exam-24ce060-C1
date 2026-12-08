export const AUTH_KEY = 'medislot.auth.v1'

const rawApiUrl = import.meta.env.VITE_API_URL
export const API_BASE_URL = typeof rawApiUrl === 'string' && rawApiUrl.trim() ? rawApiUrl.trim().replace(/\/+$/, '') : '/api/v1'

export const ENDPOINTS = {
  register: { method: 'POST', path: '/auth/register' },
  login: { method: 'POST', path: '/auth/login' },
  doctors: { method: 'GET', path: '/doctors' },
  updateDoctor: { method: 'PATCH', path: '/doctors/:id' },
  createAppointment: { method: 'POST', path: '/appointments' },
  myAppointments: { method: 'GET', path: '/appointments/my' },
  doctorAppointments: { method: 'GET', path: '/appointments/doctor' },
  cancelAppointment: { method: 'PATCH', path: '/appointments/:id/cancel' },
  updateStatus: { method: 'PATCH', path: '/appointments/:id/status' },
} as const

export class ApiError extends Error {
  status: number
  errors?: string[]

  constructor(message: string, status = 400, errors?: string[]) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}

type UnauthorizedHandler = () => void
let unauthorizedHandler: UnauthorizedHandler | null = null

/** Registers a global handler invoked when an authenticated request receives HTTP 401. */
export function registerUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  unauthorizedHandler = handler
}

export async function http<T>(
  endpoint: { method: string; path: string },
  options: { params?: Record<string, string>; body?: unknown; token?: string | null } = {}
): Promise<T> {
  let path = endpoint.path
  for (const [k, v] of Object.entries(options.params ?? {})) {
    path = path.replace(`:${k}`, encodeURIComponent(v))
  }

  let res: Response
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method: endpoint.method,
      headers: {
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    })
  } catch {
    throw new ApiError('Unable to reach the server. Please check that the backend is running.', 0)
  }

  const data = await res.json().catch(() => null)

  if (!res.ok) {
    if (res.status === 401 && options.token && unauthorizedHandler) {
      unauthorizedHandler()
    }

    if (res.status >= 500) {
      throw new ApiError('Something went wrong on the server. Please try again later.', res.status)
    }

    const validationList = Array.isArray(data?.errors) ? data.errors : undefined
    const message =
      validationList && validationList.length > 0
        ? validationList.join(' ')
        : data?.message || 'Request failed'

    throw new ApiError(message, res.status, validationList)
  }

  return data as T
}
