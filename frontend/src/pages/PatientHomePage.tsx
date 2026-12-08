import { ArrowRight, CalendarPlus, Clock, Video } from 'lucide-react'
import React, { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

import DoctorAvatar from '../components/DoctorAvatar'
import LoadingSpinner from '../components/LoadingSpinner'
import StatusBadge from '../components/StatusBadge'
import { useAuth } from '../context/AuthContext'
import { getMyAppointments } from '../services/appointmentService'
import { getDoctors } from '../services/doctorService'
import type { Appointment, Doctor } from '../types'
import { VISIT_LABELS, isActive, sortBySchedule } from '../utils/appointmentHelpers'
import { formatDateDMY, relativeDayLabel, todayISO } from '../utils/dateFormatter'
import { calculateFee, formatCurrency } from '../utils/feeCalculator'

export default function PatientHomePage() {
  const { user, token } = useAuth()
  const location = useLocation()
  const welcome = (location.state as { welcome?: boolean } | null)?.welcome

  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    Promise.all([getDoctors(), getMyAppointments(token)])
      .then(([docs, appts]) => {
        if (!active) return
        setDoctors(docs)
        setAppointments(appts)
      })
      .catch((err) => active && setError(err instanceof Error ? err.message : 'Some information could not be loaded. Refresh to try again.'))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [token])

  const upcoming = appointments.filter((a) => isActive(a) && a.date >= todayISO()).sort(sortBySchedule)
  const next = upcoming[0]

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-[28px]">
          {welcome ? 'Welcome to MediSlot' : 'Hello'}, {user?.name.split(' ')[0]}
        </h1>
        <p className="mt-1 text-[15px] text-muted">
          {loading ? 'Checking your schedule…' : upcoming.length === 0 ? 'You have no upcoming visits.' : `You have ${upcoming.length} upcoming ${upcoming.length === 1 ? 'visit' : 'visits'}.`}
        </p>
      </div>

      {error && <p className="mb-6 rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {/* Next appointment — the thing a patient checks first */}
        <section aria-labelledby="next-heading" className="rounded-2xl bg-brand-ink p-6 text-white sm:p-7">
          <h2 id="next-heading" className="text-sm font-medium text-white/70">
            Next appointment
          </h2>
          {loading ? (
            <div className="py-8">
              <span className="block h-7 w-2/3 animate-pulse rounded bg-white/15" />
              <span className="mt-3 block h-4 w-1/3 animate-pulse rounded bg-white/10" />
            </div>
          ) : next ? (
            <>
              <p className="mt-3 text-[28px] font-semibold leading-tight tracking-tight">
                {relativeDayLabel(next.date)}, {next.timeSlot}
              </p>
              <p className="mt-1 text-white/80">
                {next.doctorName}{next.specialization ? ` · ${next.specialization}` : ''}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/75">
                <span className="inline-flex items-center gap-1.5">
                  {next.visitType === 'video' ? <Video className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
                  {VISIT_LABELS[next.visitType]}
                </span>
                <span className="font-mono">{formatDateDMY(next.date)}</span>
                <span className="font-mono text-white/60">#{next.appointmentNo}</span>
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <StatusBadge status={next.status} />
                <Link to="/my-appointments" className="inline-flex items-center gap-1 text-sm font-semibold text-white underline-offset-4 hover:underline">
                  Manage appointments <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
            </>
          ) : (
            <>
              <p className="mt-3 text-[24px] font-semibold leading-tight">Nothing scheduled</p>
              <p className="mt-1 text-white/75">Book a visit with one of our specialists — in person or by video.</p>
              <Link
                to="/book"
                className="mt-6 inline-flex h-11 items-center gap-2 rounded-lg bg-white px-5 text-[15px] font-semibold text-brand-ink transition-colors duration-150 hover:bg-brand-soft"
              >
                <CalendarPlus className="h-4 w-4" aria-hidden /> Book an appointment
              </Link>
            </>
          )}
        </section>

        <section aria-labelledby="later-heading" className="rounded-2xl border border-line bg-surface p-6">
          <div className="flex items-center justify-between">
            <h2 id="later-heading" className="text-base font-semibold text-ink">
              Coming up
            </h2>
            <Link to="/book" className="text-sm font-semibold text-brand hover:underline">
              Book new
            </Link>
          </div>
          {loading ? (
            <LoadingSpinner label="Loading…" />
          ) : upcoming.length <= 1 ? (
            <p className="mt-4 text-sm text-muted">No other visits scheduled.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {upcoming.slice(1, 5).map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{a.doctorName}</p>
                    <p className="text-[13px] text-muted">
                      {relativeDayLabel(a.date)} · {a.timeSlot}
                    </p>
                  </div>
                  <StatusBadge status={a.status} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Doctor directory */}
      <section aria-labelledby="doctors-heading" className="mt-10">
        <h2 id="doctors-heading" className="text-lg font-semibold text-ink">
          Our doctors
        </h2>
        <p className="mt-0.5 text-sm text-muted">Video consultations are charged at 80% of the listed fee.</p>
        {loading ? (
          <LoadingSpinner label="Loading doctors…" />
        ) : (
          <div className="mt-4 overflow-hidden rounded-xl border border-line bg-surface">
            <ul className="divide-y divide-line">
              {doctors.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center gap-4 px-4 py-4 sm:flex-nowrap sm:px-5">
                  <DoctorAvatar name={d.name} muted={!d.isAvailable} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink">{d.name}</p>
                    <p className="text-sm text-muted">
                      {d.specialization}{d.qualification ? ` · ${d.qualification}` : ''}
                    </p>
                  </div>
                  <div className="text-sm sm:w-40 sm:text-right">
                    <p className="font-semibold tabular-nums text-ink">{formatCurrency(d.consultationFee)}</p>
                    <p className="text-[13px] text-muted">Video {formatCurrency(calculateFee(d.consultationFee, 'video'))}</p>
                  </div>
                  <div className="ml-auto sm:ml-0 sm:w-32 sm:text-right">
                    {d.isAvailable ? (
                      <Link
                        to={`/book?doctor=${d.id}`}
                        className="inline-flex h-9 items-center rounded-lg border border-line-strong px-3.5 text-sm font-semibold text-ink transition-colors duration-150 hover:border-brand hover:bg-brand-soft"
                      >
                        Book
                      </Link>
                    ) : (
                      <span className="inline-flex h-9 items-center text-sm font-semibold text-danger">Unavailable</span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  )
}
