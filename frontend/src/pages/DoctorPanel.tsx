/**
 * Doctor Panel — loaded with React.lazy from App.tsx, so it ships as its own chunk.
 * Routes: /doctor (overview), /doctor/appointments, /doctor/availability
 */
import { AnimatePresence, motion } from 'framer-motion'
import { CalendarClock, Check, ChevronRight, MapPin, Phone, RotateCcw, Video, X } from 'lucide-react'
import React, { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'

import Button from '../components/Button'
import DoctorAvatar from '../components/DoctorAvatar'
import EmptyState from '../components/EmptyState'
import LoadingSpinner from '../components/LoadingSpinner'
import StatusBadge from '../components/StatusBadge'
import { useAuth } from '../context/AuthContext'
import { getDoctorAppointments, updateAppointmentStatus } from '../services/appointmentService'
import { getDoctorById, updateDoctorAvailability } from '../services/doctorService'
import type { Appointment, Doctor } from '../types'
import {
  ALL_STATUSES,
  STATUS_FLOW,
  STATUS_STYLES,
  VISIT_LABELS,
  getNextStatus,
  sortBySchedule,
  type StatusFilter,
} from '../utils/appointmentHelpers'
import { addDaysISO, formatDateDMY, formatDateLong, formatDateShort, todayISO } from '../utils/dateFormatter'
import { formatCurrency } from '../utils/feeCalculator'

type Section = 'overview' | 'appointments' | 'availability'

export default function DoctorPanel() {
  const { user, token } = useAuth()
  const location = useLocation()
  const section: Section = location.pathname.startsWith('/doctor/appointments')
    ? 'appointments'
    : location.pathname.startsWith('/doctor/availability')
      ? 'availability'
      : 'overview'

  const [doctor, setDoctor] = useState<Doctor | null>(null)
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [savingAvailability, setSavingAvailability] = useState(false)
  const [detailId, setDetailId] = useState<string | null>(null)

  useEffect(() => {
    if (!user?.doctorId) {
      setError('Your doctor account is not linked to a Doctor profile.')
      setLoading(false)
      return
    }
    let active = true
    setLoading(true)
    setError(null)
    Promise.all([getDoctorById(user.doctorId), getDoctorAppointments(token)])
      .then(([doc, appts]) => {
        if (!active) return
        setDoctor(doc)
        setAppointments(appts)
      })
      .catch((err) => active && setError(err instanceof Error ? err.message : 'Unable to load your schedule. Please try again.'))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [user?.doctorId, token, reloadKey])

  const advance = async (appt: Appointment) => {
    const next = getNextStatus(appt.status)
    if (!next) return
    setUpdatingId(appt.id)
    setActionError(null)
    try {
      const updated = await updateAppointmentStatus(token, appt.id, next)
      setAppointments((list) =>
        list.map((a) =>
          a.id === updated.id
            ? {
                ...a,
                ...updated,
                patientName: updated.patientName ?? a.patientName,
                patientPhone: updated.patientPhone ?? a.patientPhone,
              }
            : a
        )
      )
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update the status.')
    } finally {
      setUpdatingId(null)
    }
  }

  const toggleAvailability = async () => {
    if (!doctor) return
    setSavingAvailability(true)
    setActionError(null)
    try {
      setDoctor(await updateDoctorAvailability(token, doctor.id, !doctor.isAvailable))
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update availability.')
    } finally {
      setSavingAvailability(false)
    }
  }

  if (loading) return <LoadingSpinner label="Loading your schedule…" fullPage />
  if (error || !doctor) {
    return (
      <div role="alert" className="mx-auto max-w-md py-16 text-center">
        <p className="font-semibold text-ink">{error ?? 'Doctor profile not found.'}</p>
        <Button className="mt-4" variant="secondary" onClick={() => setReloadKey((k) => k + 1)}>
          <RotateCcw className="h-4 w-4" aria-hidden /> Retry
        </Button>
      </div>
    )
  }

  const today = todayISO()
  const todays = appointments.filter((a) => a.date === today).sort(sortBySchedule)
  const upcoming = appointments
    .filter((a) => a.date > today && a.status !== 'cancelled')
    .sort(sortBySchedule)
  const detail = appointments.find((a) => a.id === detailId) ?? null

  const rowProps = {
    updatingId,
    onAdvance: advance,
    onOpen: (a: Appointment) => setDetailId(a.id),
  }

  return (
    <div>
      <ProfileHeader doctor={doctor} saving={savingAvailability} onToggle={toggleAvailability} compact={section === 'availability'} />

      {actionError && (
        <p role="alert" className="mb-6 flex items-center justify-between gap-3 rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger">
          {actionError}
          <button type="button" onClick={() => setActionError(null)} aria-label="Dismiss" className="rounded p-1 hover:bg-danger/10">
            <X className="h-4 w-4" />
          </button>
        </p>
      )}

      {section === 'overview' && (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <section aria-labelledby="today-heading">
            <div className="mb-3 flex items-baseline justify-between">
              <h2 id="today-heading" className="text-lg font-semibold text-ink">
                Today's queue
              </h2>
              <span className="text-sm text-muted">{formatDateLong(today)}</span>
            </div>
            {todays.length === 0 ? (
              <EmptyState icon={CalendarClock} title="No appointments today" description="Patients who book for today will appear here in slot order." />
            ) : (
              <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
                {todays.map((a) => (
                  <QueueRow key={a.id} appt={a} {...rowProps} />
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="upcoming-heading">
            <h2 id="upcoming-heading" className="mb-3 text-lg font-semibold text-ink">
              Upcoming
            </h2>
            {upcoming.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line-strong bg-surface px-4 py-8 text-center text-sm text-muted">
                No future appointments booked.
              </p>
            ) : (
              <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
                {upcoming.map((a) => (
                  <li key={a.id}>
                    <button
                      type="button"
                      onClick={() => setDetailId(a.id)}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-sunken/60"
                    >
                      <div className="w-24 shrink-0">
                        <p className="text-sm font-semibold text-ink">{a.date === addDaysISO(1) ? 'Tomorrow' : formatDateShort(a.date)}</p>
                        <p className="font-mono text-xs text-muted">{a.timeSlot}</p>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-ink">{a.patientName || 'Patient'}</p>
                        <p className="truncate font-mono text-xs text-muted">#{a.appointmentNo}</p>
                      </div>
                      {a.visitType === 'video' && <Video className="h-4 w-4 shrink-0 text-muted" aria-label="Video" />}
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {section === 'appointments' && <AllAppointments appointments={appointments} {...rowProps} />}

      {section === 'availability' && (
        <AvailabilityPanel doctor={doctor} saving={savingAvailability} onToggle={toggleAvailability} upcomingCount={upcoming.length + todays.filter((a) => a.status === 'booked').length} />
      )}

      <DetailDrawer appt={detail} updating={updatingId === detail?.id} onAdvance={advance} onClose={() => setDetailId(null)} />
    </div>
  )
}

/* ---------------------------------------------------------------- */

function ProfileHeader({ doctor, saving, onToggle, compact }: { doctor: Doctor; saving: boolean; onToggle: () => void; compact: boolean }) {
  return (
    <section className="mb-8 flex flex-col gap-5 border-b border-line pb-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-4">
        <DoctorAvatar name={doctor.name} size="lg" />
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold tracking-tight text-ink">{doctor.name}</h1>
          <p className="text-[15px] text-muted">
            {doctor.specialization}{doctor.qualification ? ` · ${doctor.qualification}` : ''}
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-sm text-muted">
            <MapPin className="h-3.5 w-3.5" aria-hidden />
            {doctor.room ? `${doctor.room} · ` : ''}Fee {formatCurrency(doctor.consultationFee)}
          </p>
        </div>
      </div>
      {!compact && <AvailabilitySwitch doctor={doctor} saving={saving} onToggle={onToggle} />}
    </section>
  )
}

function AvailabilitySwitch({ doctor, saving, onToggle }: { doctor: Doctor; saving: boolean; onToggle: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-line bg-surface px-4 py-2.5">
      <span className="text-sm">
        <span className="block font-semibold text-ink" id="avail-label">
          {doctor.isAvailable ? 'Accepting bookings' : 'Not accepting bookings'}
        </span>
        <span className="block text-xs text-muted">{saving ? 'Saving…' : 'Visible to patients'}</span>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={doctor.isAvailable}
        aria-labelledby="avail-label"
        disabled={saving}
        onClick={onToggle}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60 ${
          doctor.isAvailable ? 'bg-success' : 'bg-line-strong'
        }`}
      >
        <span
          className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
            doctor.isAvailable ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  )
}

interface RowProps {
  updatingId: string | null
  onAdvance: (a: Appointment) => void
  onOpen: (a: Appointment) => void
}

function NextStatusButton({ appt, updating, onAdvance, full = false }: { appt: Appointment; updating: boolean; onAdvance: (a: Appointment) => void; full?: boolean }) {
  const next = getNextStatus(appt.status)
  if (appt.status === 'cancelled') return <span className="text-sm text-muted">Cancelled by patient</span>
  if (!next)
    return (
      <span className="inline-flex items-center gap-1 text-sm font-medium text-success">
        <Check className="h-4 w-4" aria-hidden /> Visit complete
      </span>
    )
  return (
    <Button size="sm" variant={next === 'completed' ? 'primary' : 'secondary'} loading={updating} onClick={() => onAdvance(appt)} className={full ? 'w-full' : ''}>
      {updating ? 'Updating…' : `Move to ${STATUS_STYLES[next].label}`}
    </Button>
  )
}

function QueueRow({ appt, updatingId, onAdvance, onOpen }: RowProps & { appt: Appointment }) {
  return (
    <li className={`grid grid-cols-[3.5rem_1fr] gap-x-3 gap-y-3 px-4 py-4 sm:grid-cols-[4rem_1fr_auto] sm:items-center sm:px-5 ${appt.status === 'cancelled' ? 'opacity-60' : ''}`}>
      <p className="font-mono text-[15px] font-medium tabular-nums text-ink">{appt.timeSlot}</p>
      <button type="button" onClick={() => onOpen(appt)} className="min-w-0 rounded text-left hover:underline focus-visible:outline-2 focus-visible:outline-brand">
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-ink">{appt.patientName || 'Patient'}</span>
          {appt.visitType === 'video' && (
            <span className="rounded bg-ink px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-white">VIDEO</span>
          )}
        </span>
        <span className="block truncate font-mono text-xs text-muted">#{appt.appointmentNo}</span>
      </button>
      <div className="col-span-2 flex items-center justify-between gap-3 sm:col-span-1 sm:justify-end">
        <StatusBadge status={appt.status} />
        <NextStatusButton appt={appt} updating={updatingId === appt.id} onAdvance={onAdvance} />
      </div>
    </li>
  )
}

function AllAppointments({ appointments, updatingId, onAdvance, onOpen }: RowProps & { appointments: Appointment[] }) {
  const [status, setStatus] = useState<StatusFilter>('All')
  const sorted = [...appointments].sort((a, b) => -sortBySchedule(a, b))
  const shown = sorted.filter((a) => status === 'All' || a.status === status)

  return (
    <section aria-labelledby="all-heading">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="all-heading" className="text-lg font-semibold text-ink">
            All assigned appointments
          </h2>
          <p className="text-sm text-muted">{appointments.length} in total · select a patient for details</p>
        </div>
        <div className="sm:w-52">
          <label htmlFor="doc-status" className="mb-1.5 block text-sm font-medium text-ink">
            Status
          </label>
          <select
            id="doc-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as StatusFilter)}
            className="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-sm focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15"
          >
            <option value="All">All</option>
            {ALL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {shown.length === 0 ? (
        <EmptyState icon={CalendarClock} title="Nothing here" description="No appointments have this status." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line bg-surface">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-line bg-sunken/60 text-xs font-semibold text-muted">
              <tr>
                <th className="px-4 py-3">Patient</th>
                <th className="px-4 py-3">Appointment no.</th>
                <th className="px-4 py-3">Date & time</th>
                <th className="px-4 py-3">Visit</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {shown.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-3">
                    <button type="button" onClick={() => onOpen(a)} className="font-semibold text-ink hover:underline">
                      {a.patientName || 'Patient'}
                    </button>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-ink-soft">{a.appointmentNo}</td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums text-ink">
                    {formatDateDMY(a.date)} · {a.timeSlot}
                  </td>
                  <td className="px-4 py-3 text-ink-soft">{a.visitType}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={a.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <NextStatusButton appt={a} updating={updatingId === a.id} onAdvance={onAdvance} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

function AvailabilityPanel({ doctor, saving, onToggle, upcomingCount }: { doctor: Doctor; saving: boolean; onToggle: () => void; upcomingCount: number }) {
  return (
    <section aria-labelledby="availability-heading" className="max-w-2xl">
      <h2 id="availability-heading" className="text-lg font-semibold text-ink">
        Availability
      </h2>
      <p className="mt-1 text-sm text-muted">
        When you're unavailable, patients see you marked as Unavailable and can't select you. Appointments already booked are kept.
      </p>
      <div className="mt-5">
        <AvailabilitySwitch doctor={doctor} saving={saving} onToggle={onToggle} />
      </div>
      <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-line pt-5 text-sm">
        <div>
          <dt className="text-muted">Status shown to patients</dt>
          <dd className={`mt-0.5 font-semibold ${doctor.isAvailable ? 'text-success' : 'text-danger'}`}>
            {doctor.isAvailable ? 'Available' : 'Unavailable'}
          </dd>
        </div>
        <div>
          <dt className="text-muted">Bookings still on your calendar</dt>
          <dd className="mt-0.5 font-semibold text-ink">{upcomingCount}</dd>
        </div>
      </dl>
    </section>
  )
}

function DetailDrawer({ appt, updating, onAdvance, onClose }: { appt: Appointment | null; updating: boolean; onAdvance: (a: Appointment) => void; onClose: () => void }) {
  useEffect(() => {
    if (!appt) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [appt, onClose])

  const stepIndex = appt ? STATUS_FLOW.indexOf(appt.status) : -1

  return (
    <AnimatePresence>
      {appt && (
        <motion.div className="fixed inset-0 z-40 flex justify-end bg-ink/30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="drawer-title"
            initial={{ x: 32, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 32, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
            className="flex h-full w-full max-w-md flex-col overflow-y-auto bg-surface shadow-[0_0_48px_rgba(23,33,31,0.2)]"
          >
            <div className="flex items-start justify-between border-b border-line p-5">
              <div>
                <p className="text-sm text-muted">Patient</p>
                <h2 id="drawer-title" className="text-xl font-semibold text-ink">
                  {appt.patientName || 'Patient'}
                </h2>
                {appt.patientPhone && (
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-soft">
                    <Phone className="h-3.5 w-3.5" aria-hidden /> {appt.patientPhone.replace(/(\d{5})(\d{5})/, '$1 $2')}
                  </p>
                )}
              </div>
              <button type="button" onClick={onClose} aria-label="Close details" className="rounded-md p-2 text-muted hover:bg-sunken hover:text-ink">
                <X className="h-5 w-5" />
              </button>
            </div>

            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 p-5 text-sm">
              <div className="col-span-2">
                <dt className="text-muted">Appointment no.</dt>
                <dd className="break-all font-mono font-medium text-ink">{appt.appointmentNo}</dd>
              </div>
              <div>
                <dt className="text-muted">Date</dt>
                <dd className="font-medium text-ink">{formatDateDMY(appt.date)}</dd>
              </div>
              <div>
                <dt className="text-muted">Time</dt>
                <dd className="font-medium text-ink">{appt.timeSlot}</dd>
              </div>
              <div>
                <dt className="text-muted">Visit type</dt>
                <dd className="font-medium text-ink">{VISIT_LABELS[appt.visitType]}</dd>
              </div>
              <div>
                <dt className="text-muted">Fee</dt>
                <dd className="font-medium text-ink">{formatCurrency(appt.fee)}</dd>
              </div>
            </dl>

            <div className="border-t border-line p-5">
              <h3 className="text-sm font-semibold text-ink">Visit progress</h3>
              {appt.status === 'cancelled' ? (
                <p className="mt-3 text-sm text-muted">This appointment was cancelled by the patient. No status changes are possible.</p>
              ) : (
                <ol className="mt-4 space-y-0">
                  {STATUS_FLOW.map((s, i) => {
                    const done = i < stepIndex
                    const current = i === stepIndex
                    return (
                      <li key={s} className="relative flex gap-3 pb-5 last:pb-0">
                        {i < STATUS_FLOW.length - 1 && (
                          <span className={`absolute left-[9px] top-5 h-[calc(100%-12px)] w-0.5 ${done ? 'bg-brand' : 'bg-line'}`} aria-hidden />
                        )}
                        <span
                          className={`relative z-10 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                            done ? 'border-brand bg-brand text-white' : current ? 'border-brand bg-surface' : 'border-line-strong bg-surface'
                          }`}
                          aria-hidden
                        >
                          {done && <Check className="h-3 w-3" />}
                          {current && <span className="h-2 w-2 rounded-full bg-brand" />}
                        </span>
                        <span className={`text-sm ${current ? 'font-semibold text-ink' : done ? 'text-ink-soft' : 'text-muted'}`}>
                          {STATUS_STYLES[s].label}
                          {current && <span className="sr-only"> (current)</span>}
                        </span>
                      </li>
                    )
                  })}
                </ol>
              )}
            </div>

            <div className="mt-auto border-t border-line p-5">
              <NextStatusButton appt={appt} updating={updating} onAdvance={onAdvance} full />
              <p className="mt-2 text-center text-xs text-muted">Status moves one step forward at a time and can't be reversed.</p>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
