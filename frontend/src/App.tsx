import React, { Suspense, lazy } from 'react'
import { Navigate, Outlet, Route, Routes } from 'react-router-dom'

import LoadingSpinner from './components/LoadingSpinner'
import NavBar from './components/NavBar'
import ProtectedRoute from './components/ProtectedRoute'
import { homePathFor, useAuth } from './context/AuthContext'
import AdminDashboard from './pages/AdminDashboard'
import BookAppointmentPage from './pages/BookAppointmentPage'
import LoginPage from './pages/LoginPage'
import MyAppointmentsPage from './pages/MyAppointmentsPage'
import NotFoundPage from './pages/NotFoundPage'
import PatientHomePage from './pages/PatientHomePage'
import ProfilePage from './pages/ProfilePage'
import RegisterPage from './pages/RegisterPage'

/**
 * The Doctor Panel is lazily loaded so Vite emits it as its own separate bundle chunk.
 */
const DoctorPanel = lazy(() => import('./pages/DoctorPanel'))

export default function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <PublicOnly>
            <LoginPage />
          </PublicOnly>
        }
      />
      <Route
        path="/register"
        element={
          <PublicOnly>
            <RegisterPage />
          </PublicOnly>
        }
      />

      <Route element={<AppShell />}>
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<PatientHomePage />} />
          <Route path="/book" element={<BookAppointmentPage />} />
          <Route path="/my-appointments" element={<MyAppointmentsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>

        <Route element={<ProtectedRoute roles={['doctor']} redirectTo="/my-appointments" />}>
          <Route
            path="/doctor/*"
            element={
              <Suspense fallback={<LoadingSpinner label="Loading doctor tools..." fullPage />}>
                <DoctorPanel />
              </Suspense>
            }
          />
        </Route>

        <Route element={<ProtectedRoute roles={['admin']} />}>
          <Route path="/admin/*" element={<AdminDashboard />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

/** Signed-in users skip the login and register screens. */
function PublicOnly({ children }: { children: React.ReactNode }) {
  const { token, role } = useAuth()
  if (token) return <Navigate to={homePathFor(role)} replace />
  return <>{children}</>
}

function AppShell() {
  return (
    <div className="min-h-full bg-canvas">
      <NavBar />
      <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6 sm:pt-8">
        <Outlet />
      </main>
    </div>
  )
}
