import { AlertCircle, Building2, CalendarDays, CheckCircle2, Video } from 'lucide-react'
import React, { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import Button from '../components/Button'
import DoctorAvatar from '../components/DoctorAvatar'
import LoadingSpinner from '../components/LoadingSpinner'
import PageHeader from '../components/PageHeader'
import { useAuth } from '../context/AuthContext'
import { ApiError } from '../services/api'
import { createAppointment } from '../services/appointmentService'
import { getDoctors } from '../services/doctorService'
import type { Appointment, Doctor, VisitType } from '../types'
import { TIME_SLOTS, VISIT_LABELS } from '../utils/appointmentHelpers'
import { formatDateDMY, formatDateLong, formatTime12h, isPastDate, isSlotInPast, todayISO } from '../utils/dateFormatter'
import { calculateFee, formatCurrency } from '../utils/feeCalculator'

type FieldErrors = Partial<Record<'doctor' | 'date' | 'timeSlot' | 'visitType', string>>

export default function BookAppointmentPage() {
  const { token } = useAuth()
  const [params] = useSearchParams()

  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [doctorsLoading, setDoctorsLoading] = useState(true)
  const [doctorsError, setDoctorsError] = useState<string | null>(null)

  const [doctorId, setDoctorId] = useState('')
  const [date, setDate] = useState('')
  const [timeSlot, setTimeSlot] = useState('')
  const [visitType, setVisitType] = useState<VisitType>('in-person')

  // Tracks slots known to be booked on the server during this session (e.g., after a 409 conflict)
  const [conflictSlots, setConflictSlots] = useState<Record<string, string[]>>({})

  const [errors, setErrors] = useState<FieldErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [confirmed, setConfirmed] = useState<{ appointment: Appointment; doctorName: string } | null>(null)

  const loadDoctors = () => {
    setDoctorsLoading(true)
    setDoctorsError(null)
    getDoctors()
      .then((list) => {
        setDoctors(list)
        const pre = params.get('doctor')
        if (pre && list.some((d) => d.id === pre && d.isAvailable)) setDoctorId(pre)
      })
      .catch((err) => setDoctorsError(err instanceof Error ? err.message : 'Unable to load doctors. Please try again.'))
      .finally(() => setDoctorsLoading(false))
  }

  useEffect(loadDoctors, [])

  const slotKey = doctorId && date ? `${doctorId}_${date}` : ''
  const bookedSlots = slotKey ? (conflictSlots[slotKey] ?? []) : []

  useEffect(() => {
    if (!doctorId || !date) return
    setTimeSlot((current) => (bookedSlots.includes(current) || isSlotInPast(date, current) ? '' : current))
  }, [doctorId, date, bookedSlots])

  const selectedDoctor = doctors.find((d) => d.id === doctorId) ?? null
  // Live fee preview only — backend calculates the authoritative fee.
  const payableFee = selectedDoctor ? calculateFee(selectedDoctor.consultationFee, visitType) : null

  const clearError = (key: keyof FieldErrors) => setErrors((e) => ({ ...e, [key]: undefined }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting) return
    setSubmitError(null)

    const next: FieldErrors = {}
    if (!selectedDoctor) next.doctor = 'Choose a doctor to continue.'
    else if (!selectedDoctor.isAvailable) next.doctor = `${selectedDoctor.name} is not taking appointments right now.`
    if (!date) next.date = 'Choose an appointment date.'
    else if (isPastDate(date)) next.date = 'Pick today or a later date.'
    if (!timeSlot) next.timeSlot = 'Choose a time slot.'
    else if (bookedSlots.includes(timeSlot)) next.timeSlot = 'That slot is already booked. Pick another.'
    else if (date && isSlotInPast(date, timeSlot)) next.timeSlot = 'That time has already passed today.'
    if (visitType !== 'in-person' && visitType !== 'video') next.visitType = 'Choose a visit type.'
    setErrors(next)
    if (Object.values(next).some(Boolean) || !selectedDoctor) return

    setSubmitting(true)
    try {
      const appointment = await createAppointment(token, { doctorId, date, timeSlot, visitType })
      setConfirmed({ appointment, doctorName: selectedDoctor.name })
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && slotKey) {
        setConflictSlots((prev) => ({
          ...prev,
          [slotKey]: [...(prev[slotKey] ?? []), timeSlot],
        }))
        setTimeSlot('')
        setSubmitError(err.message || 'This time slot is already booked. Please select another time.')
      } else {
        setSubmitError(err instanceof Error ? err.message : 'Booking failed. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const resetForm = () => {
    setConfirmed(null)
    setTimeSlot('')
    setDate('')
    setErrors({})
    setSubmitError(null)
  }

  if (confirmed) {
    return (
      <BookingConfirmed
        appointment={confirmed.appointment}
        doctorName={confirmed.doctorName}
        onBookAnother={resetForm}
      />
    )
  }

  return (
    <div>
      <PageHeader title="Book an appointment" description="Choose a specialist, a time, and how you'd like to be seen." />

      <form onSubmit={handleSubmit} noValidate className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
        <div className="min-w-0 space-y-6">
          {/* Doctor */}
          <Section title="Doctor" error={errors.doctor} id="doctor">
            {doctorsLoading ? (
              <LoadingSpinner label="Loading doctors…" />
            ) : doctorsError ? (
              <div className="flex items-center justify-between gap-3 rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger">
                {doctorsError}
                <Button size="sm" variant="secondary" onClick={loadDoctors}>
                  Retry
                </Button>
              </div>
            ) : (
              <div role="radiogroup" aria-labelledby="doctor-heading" className="divide-y divide-line overflow-hidden rounded-lg border border-line">
                {doctors.map((d) => {
                  const selected = d.id === doctorId
                  return (
                    <label
                      key={d.id}
                      aria-disabled={!d.isAvailable}
                      className={`flex items-center gap-3 px-4 py-3.5 transition-colors duration-150 sm:gap-4 ${
                        !d.isAvailable
                          ? 'cursor-not-allowed bg-sunken/60'
                          : selected
                            ? 'cursor-pointer bg-brand-soft'
                            : 'cursor-pointer hover:bg-sunken/60'
                      } has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-brand`}
                    >
                      <input
                        type="radio"
                        name="doctor"
                        value={d.id}
                        checked={selected}
                        disabled={!d.isAvailable}
                        onChange={() => {
                          setDoctorId(d.id)
                          clearError('doctor')
                        }}
                        className="sr-only"
                      />
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${
                          selected ? 'border-brand' : 'border-line-strong'
                        } ${!d.isAvailable ? 'opacity-40' : ''}`}
                        aria-hidden
                      >
                        {selected && <span className="h-2 w-2 rounded-full bg-brand" />}
                      </span>
                      <DoctorAvatar name={d.name} muted={!d.isAvailable} />
                      <span className="min-w-0 flex-1">
                        <span className={`block truncate font-semibold ${d.isAvailable ? 'text-ink' : 'text-muted'}`}>{d.name}</span>
                        <span className="block truncate text-sm text-muted">
                          {d.specialization}{d.experienceYears ? ` · ${d.experienceYears} yrs` : ''}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className={`block font-semibold tabular-nums ${d.isAvailable ? 'text-ink' : 'text-muted'}`}>
                          {formatCurrency(d.consultationFee)}
                        </span>
                        {d.isAvailable ? (
                          <span className="block text-xs font-medium text-success">Available</span>
                        ) : (
                          <span className="block text-xs font-semibold text-danger">Unavailable</span>
                        )}
                      </span>
                    </label>
                  )
                })}
              </div>
            )}
          </Section>

          {/* Date & time */}
          <Section title="Date and time" error={errors.date ?? errors.timeSlot} id="when">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <label htmlFor="appt-date" className="sr-only">
                Appointment date
              </label>
              <div className="relative sm:w-56">
                <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
                <input
                  id="appt-date"
                  type="date"
                  min={todayISO()}
                  value={date}
                  onChange={(e) => {
                    const v = e.target.value
                    setDate(v && isPastDate(v) ? todayISO() : v)
                    clearError('date')
                  }}
                  className={`h-11 w-full rounded-lg border bg-surface pl-9 pr-3 text-[15px] text-ink focus:outline-none focus:ring-4 ${
                    errors.date ? 'border-danger focus:ring-danger/15' : 'border-line-strong focus:border-brand focus:ring-brand/15'
                  }`}
                />
              </div>
              <p className="text-sm text-muted">
                {date ? (
                  <>
                    <span className="font-semibold text-ink">{formatDateLong(date)}</span> · {formatDateDMY(date)}
                  </>
                ) : (
                  'Today or any later date. OPD runs 9:00 AM – 1:00 PM.'
                )}
              </p>
            </div>

            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-medium text-ink">Time slot</p>
              </div>
              <div className="grid grid-cols-2 gap-2 min-[420px]:grid-cols-4" role="radiogroup" aria-label="Time slot">
                {TIME_SLOTS.map((slot) => {
                  const taken = bookedSlots.includes(slot)
                  const passed = !!date && isSlotInPast(date, slot)
                  const locked = !doctorId || !date
                  const disabled = locked || taken || passed
                  const selected = timeSlot === slot
                  return (
                    <button
                      key={slot}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={disabled}
                      onClick={() => {
                        setTimeSlot(slot)
                        clearError('timeSlot')
                      }}
                      className={`flex h-14 flex-col items-center justify-center rounded-lg border text-sm transition-[background-color,border-color,color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                        selected
                          ? 'border-brand bg-brand text-white'
                          : taken || passed
                            ? 'cursor-not-allowed border-dashed border-line-strong bg-sunken text-muted'
                            : locked
                              ? 'cursor-not-allowed border-line bg-surface text-muted/70'
                              : 'border-line-strong bg-surface text-ink hover:border-brand hover:bg-brand-soft'
                      }`}
                    >
                      <span className="font-mono font-medium tabular-nums">{slot}</span>
                      {(taken || passed) && !locked && (
                        <span className="text-[11px] font-medium">{taken ? 'Booked' : 'Passed'}</span>
                      )}
                    </button>
                  )
                })}
              </div>
              {(!doctorId || !date) && (
                <p className="mt-2 text-[13px] text-muted">Select a doctor and a date to pick an available slot.</p>
              )}
            </div>
          </Section>

          {/* Visit type */}
          <Section title="Visit type" error={errors.visitType} id="visit">
            <div role="radiogroup" aria-label="Visit type" className="grid gap-3 sm:grid-cols-2">
              {(['in-person', 'video'] as VisitType[]).map((type) => {
                const selected = visitType === type
                const Icon = type === 'video' ? Video : Building2
                return (
                  <label
                    key={type}
                    className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand ${
                      selected ? 'border-brand bg-brand-soft' : 'border-line-strong hover:bg-sunken/60'
                    }`}
                  >
                    <input
                      type="radio"
                      name="visitType"
                      value={type}
                      checked={selected}
                      onChange={() => {
                        setVisitType(type)
                        clearError('visitType')
                      }}
                      className="sr-only"
                    />
                    <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${selected ? 'text-brand' : 'text-muted'}`} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-ink">{VISIT_LABELS[type]}</span>
                      <span className="block text-sm text-muted">
                        {type === 'video' ? '80% of the consultation fee' : 'Full consultation fee, at the clinic'}
                      </span>
                    </span>
                    {selectedDoctor && (
                      <span className="shrink-0 font-semibold tabular-nums text-ink">
                        {formatCurrency(calculateFee(selectedDoctor.consultationFee, type))}
                      </span>
                    )}
                  </label>
                )
              })}
            </div>
          </Section>
        </div>

        {/* Summary */}
        <aside className="rounded-xl border border-line bg-surface p-5 lg:sticky lg:top-24">
          <h2 className="text-base font-semibold text-ink">Summary</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <SummaryRow label="Doctor" value={selectedDoctor ? selectedDoctor.name : '—'} sub={selectedDoctor?.specialization} />
            <SummaryRow label="Date" value={date ? formatDateDMY(date) : '—'} />
            <SummaryRow label="Time" value={timeSlot ? formatTime12h(timeSlot) : '—'} />
            <SummaryRow label="Visit" value={VISIT_LABELS[visitType]} />
          </dl>
          <div className="mt-5 border-t border-line pt-4">
            <p className="text-sm text-muted">Payable fee</p>
            <p className="mt-0.5 text-[32px] font-bold leading-none tabular-nums tracking-tight text-ink" aria-live="polite">
              {payableFee === null ? '—' : formatCurrency(payableFee)}
            </p>
            {selectedDoctor && visitType === 'video' && (
              <p className="mt-1.5 text-[13px] text-muted">
                {formatCurrency(selectedDoctor.consultationFee)} × 80%, rounded to the nearest rupee
              </p>
            )}
          </div>

          {submitError && (
            <p role="alert" className="mt-4 flex gap-2 rounded-lg bg-danger-soft px-3 py-2.5 text-sm text-danger">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              {submitError}
            </p>
          )}

          <Button type="submit" size="lg" className="mt-5 w-full" loading={submitting} disabled={doctorsLoading}>
            {submitting ? 'Booking…' : 'Confirm booking'}
          </Button>
        </aside>
      </form>
    </div>
  )
}

function Section({ title, error, id, children }: { title: string; error?: string; id: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`${id}-heading`} className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <h2 id={`${id}-heading`} className="mb-4 text-base font-semibold text-ink">
        {title}
      </h2>
      {children}
      {error && (
        <p role="alert" className="mt-3 flex items-center gap-1.5 text-[13px] font-medium text-danger">
          <AlertCircle className="h-3.5 w-3.5" aria-hidden />
          {error}
        </p>
      )}
    </section>
  )
}

function SummaryRow({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 text-right">
        <span className="block font-medium text-ink">{value}</span>
        {sub && <span className="block text-xs text-muted">{sub}</span>}
      </dd>
    </div>
  )
}

function BookingConfirmed({
  appointment,
  doctorName,
  onBookAnother,
}: {
  appointment: Appointment
  doctorName: string
  onBookAnother: () => void
}) {
  return (
    <div className="mx-auto max-w-xl py-4 sm:py-10">
      <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8" role="status">
        <CheckCircle2 className="h-10 w-10 text-success" aria-hidden />
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-ink">Appointment booked</h1>
        <p className="mt-1 text-[15px] text-muted">
          {doctorName} will see you on {formatDateLong(appointment.date)} at {formatTime12h(appointment.timeSlot)}.
        </p>

        <div className="mt-6 rounded-lg bg-sunken px-4 py-3">
          <p className="text-xs font-medium text-muted">Appointment number</p>
          <p className="mt-0.5 break-all font-mono text-lg font-medium text-ink">{appointment.appointmentNo}</p>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
          <div>
            <dt className="text-muted">Date</dt>
            <dd className="font-medium text-ink">{formatDateDMY(appointment.date)}</dd>
          </div>
          <div>
            <dt className="text-muted">Time</dt>
            <dd className="font-medium text-ink">{appointment.timeSlot}</dd>
          </div>
          <div>
            <dt className="text-muted">Visit</dt>
            <dd className="font-medium text-ink">{VISIT_LABELS[appointment.visitType]}</dd>
          </div>
          <div>
            <dt className="text-muted">Payable fee</dt>
            <dd className="font-semibold text-ink">{formatCurrency(appointment.fee)}</dd>
          </div>
        </dl>

        <div className="mt-8 flex flex-col gap-2 sm:flex-row">
          <Link
            to="/my-appointments"
            className="inline-flex h-11 flex-1 items-center justify-center rounded-lg bg-brand px-5 text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-brand-strong"
          >
            Go to My Appointments
          </Link>
          <Button variant="secondary" size="lg" onClick={onBookAnother} className="h-11 flex-1">
            Book another
          </Button>
        </div>
      </div>
    </div>
  )
}
