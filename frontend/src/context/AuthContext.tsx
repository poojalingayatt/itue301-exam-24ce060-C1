import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import { AUTH_KEY, registerUnauthorizedHandler } from '../services/api'
import { loginUser, registerUser } from '../services/authService'
import type { AuthSession, RegisterInput, Role, User } from '../types'

export interface AuthContextValue {
  user: User | null
  token: string | null
  role: Role | null
  login: (email: string, password: string) => Promise<AuthSession>
  register: (input: RegisterInput) => Promise<User>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [session, setSession] = useState<AuthSession | null>(() => readStoredSession())

  useEffect(() => {
    try {
      if (session) localStorage.setItem(AUTH_KEY, JSON.stringify(session))
      else localStorage.removeItem(AUTH_KEY)
    } catch {
      /* storage unavailable */
    }
  }, [session])

  const logout = useCallback(() => {
    setSession(null)
    try {
      localStorage.removeItem(AUTH_KEY)
    } catch {
      /* storage unavailable */
    }
  }, [])

  // Clear expired/invalid auth state on HTTP 401 from protected API calls and redirect once to /
  useEffect(() => {
    registerUnauthorizedHandler(() => {
      logout()
      if (location.pathname !== '/') {
        navigate('/', { replace: true })
      }
    })
    return () => registerUnauthorizedHandler(null)
  }, [logout, navigate, location.pathname])

  const login = useCallback(async (email: string, password: string) => {
    const next = await loginUser(email, password)
    setSession(next)
    return next
  }, [])

  const register = useCallback(async (input: RegisterInput) => {
    return registerUser(input)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      token: session?.token ?? null,
      role: session?.role ?? null,
      login,
      register,
      logout,
    }),
    [session, login, register, logout]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}

/** Where each role lands after signing in. */
export function homePathFor(role: Role | null): string {
  if (role === 'doctor') return '/doctor'
  if (role === 'admin') return '/admin'
  if (role === 'patient') return '/dashboard'
  return '/'
}

function isTokenExpired(token: string): boolean {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return true
    const payloadJson = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'))
    const payload = JSON.parse(payloadJson) as { exp?: number }
    if (typeof payload.exp !== 'number') return false
    return payload.exp * 1000 <= Date.now()
  } catch {
    return true
  }
}

function readStoredSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(AUTH_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as AuthSession
    if (!parsed?.token || !parsed?.user || isTokenExpired(parsed.token)) {
      localStorage.removeItem(AUTH_KEY)
      return null
    }
    return parsed
  } catch {
    return null
  }
}
