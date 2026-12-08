import React from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'

import { homePathFor, useAuth } from '../context/AuthContext'
import type { Role } from '../types'

interface ProtectedRouteProps {
  /** Roles allowed through. Omit to allow any signed-in user. */
  roles?: Role[]
  /** Where a signed-in user without the role is sent. Defaults to their own home. */
  redirectTo?: string
}

export default function ProtectedRoute({ roles, redirectTo }: ProtectedRouteProps) {
  const { token, role } = useAuth()
  const location = useLocation()

  if (!token) {
    return <Navigate to="/" replace state={{ from: location.pathname }} />
  }
  if (roles && (!role || !roles.includes(role))) {
    return <Navigate to={redirectTo ?? homePathFor(role)} replace />
  }
  return <Outlet />
}
