import { CheckCircle2, Eye, EyeOff } from 'lucide-react'
import React, { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import AuthLayout from '../components/AuthLayout'
import Button from '../components/Button'
import FormInput from '../components/FormInput'
import { homePathFor, useAuth } from '../context/AuthContext'
import type { Role } from '../types'
import { hasErrors, validateEmail, validateRequired } from '../utils/validation'

const ROLES: { value: Role; label: string }[] = [
  { value: 'patient', label: 'Patient' },
  { value: 'doctor', label: 'Doctor' },
  { value: 'admin', label: 'Admin' },
]

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as { from?: string; registered?: boolean; email?: string } | null
  const from = state?.from

  const [email, setEmail] = useState(state?.email ?? '')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<Role>('patient')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting) return
    const nextErrors = { email: validateEmail(email), password: validateRequired(password, 'Password') }
    setErrors(nextErrors)
    setFormError(null)
    if (hasErrors(nextErrors)) return

    setSubmitting(true)
    try {
      // Backend JWT role is authoritative; form role selection is never trusted for authorization.
      const session = await login(email, password)
      const target = from && (session.role === 'patient' || from.startsWith(`/${session.role}`)) ? from : homePathFor(session.role)
      navigate(target, { replace: true })
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to sign in. Please try again.')
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout>
      <h1 className="text-[28px] font-bold tracking-tight text-ink">Sign in</h1>
      <p className="mt-1 text-[15px] text-muted">
        New to MediSlot?{' '}
        <Link to="/register" className="font-semibold text-brand underline-offset-4 hover:underline">
          Create a patient account
        </Link>
      </p>

      {state?.registered && (
        <p role="status" className="mt-6 flex items-center gap-2 rounded-lg border border-success/25 bg-success-soft px-3.5 py-2.5 text-sm font-medium text-success">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
          Account created! Sign in with your email and password.
        </p>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-ink">Sign in as</legend>
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-sunken p-1" role="radiogroup">
            {ROLES.map((r) => (
              <label
                key={r.value}
                className={`cursor-pointer rounded-md py-2 text-center text-sm font-semibold transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand ${
                  role === r.value ? 'bg-surface text-ink shadow-[0_1px_2px_rgba(23,33,31,0.12)]' : 'text-muted hover:text-ink'
                }`}
              >
                <input
                  type="radio"
                  name="role"
                  value={r.value}
                  checked={role === r.value}
                  onChange={() => setRole(r.value)}
                  className="sr-only"
                />
                {r.label}
              </label>
            ))}
          </div>
        </fieldset>

        <FormInput
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
        />
        <FormInput
          label="Password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          trailing={
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted hover:bg-sunken hover:text-ink"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
        />

        {formError && (
          <p role="alert" className="rounded-lg border border-danger/20 bg-danger-soft px-3.5 py-2.5 text-sm font-medium text-danger">
            {formError}
          </p>
        )}

        <Button type="submit" size="lg" loading={submitting} className="w-full">
          {submitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </AuthLayout>
  )
}
