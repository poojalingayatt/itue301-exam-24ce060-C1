import { Eye, EyeOff } from 'lucide-react'
import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import AuthLayout from '../components/AuthLayout'
import Button from '../components/Button'
import FormInput from '../components/FormInput'
import { useAuth } from '../context/AuthContext'
import { hasErrors, validateEmail, validatePassword, validatePhone, validateRequired } from '../utils/validation'

type Field = 'name' | 'email' | 'phone' | 'password' | 'confirm'

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [values, setValues] = useState<Record<Field, string>>({ name: '', email: '', phone: '', password: '', confirm: '' })
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const set = (field: Field) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = field === 'phone' ? e.target.value.replace(/\D/g, '').slice(0, 10) : e.target.value
    setValues((v) => ({ ...v, [field]: value }))
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const next: Partial<Record<Field, string>> = {
      name: validateRequired(values.name, 'Full name'),
      email: validateEmail(values.email),
      phone: validatePhone(values.phone),
      password: validatePassword(values.password),
      confirm: !values.confirm
        ? 'Please confirm your password.'
        : values.confirm !== values.password
          ? 'Passwords do not match.'
          : undefined,
    }
    setErrors(next)
    setFormError(null)
    if (hasErrors(next)) return

    setSubmitting(true)
    try {
      await register({ name: values.name, email: values.email, phone: values.phone, password: values.password })
      navigate('/', { replace: true, state: { registered: true, email: values.email.trim() } })
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to create your account.')
      setSubmitting(false)
    }
  }

  const toggle = (
    <button
      type="button"
      onClick={() => setShowPassword((v) => !v)}
      className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted hover:bg-sunken hover:text-ink"
      aria-label={showPassword ? 'Hide passwords' : 'Show passwords'}
      aria-pressed={showPassword}
    >
      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
    </button>
  )

  return (
    <AuthLayout>
      <h1 className="text-[28px] font-bold tracking-tight text-ink">Create your patient account</h1>
      <p className="mt-1 text-[15px] text-muted">
        Already registered?{' '}
        <Link to="/" className="font-semibold text-brand underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 grid gap-5 sm:grid-cols-2">
        <FormInput className="sm:col-span-2" label="Full name" autoComplete="name" placeholder="Priya Sharma" value={values.name} onChange={set('name')} error={errors.name} />
        <FormInput label="Email" type="email" autoComplete="email" placeholder="you@example.com" value={values.email} onChange={set('email')} error={errors.email} />
        <FormInput
          label="Phone number"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="10-digit mobile"
          value={values.phone}
          onChange={set('phone')}
          error={errors.phone}
        />
        <FormInput
          label="Password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          value={values.password}
          onChange={set('password')}
          error={errors.password}
          hint="At least 6 characters"
          trailing={toggle}
        />
        <FormInput
          label="Confirm password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          value={values.confirm}
          onChange={set('confirm')}
          error={errors.confirm}
        />

        {formError && (
          <p role="alert" className="rounded-lg border border-danger/20 bg-danger-soft px-3.5 py-2.5 text-sm font-medium text-danger sm:col-span-2">
            {formError}
          </p>
        )}

        <div className="sm:col-span-2">
          <Button type="submit" size="lg" loading={submitting} className="w-full">
            {submitting ? 'Creating account…' : 'Create account'}
          </Button>
          <p className="mt-3 text-center text-[13px] text-muted">
            Registration creates patient accounts only. Doctor and admin accounts are issued by the clinic.
          </p>
        </div>
      </form>
    </AuthLayout>
  )
}
