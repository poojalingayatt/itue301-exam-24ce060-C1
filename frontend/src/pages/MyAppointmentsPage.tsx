import { CalendarPlus, CalendarX2, RotateCcw, SearchX, WifiOff } from 'lucide-react'
import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import AppointmentCard from '../components/AppointmentCard'
import Button from '../components/Button'
import ConfirmationModal from '../components/ConfirmationModal'
import EmptyState from '../components/EmptyState'
import PageHeader from '../components/PageHeader'
import { useAuth } from '../context/AuthContext'
import { cancelAppointment, getMyAppointments } from '../services/appointmentService'
import type { Appointment } from '../types'
import { ALL_STATUSES, STATUS_STYLES, countByStatus, type StatusFilter, type TypeFilter } from '../utils/appointmentHelpers'
import { formatDateLong } from '../utils/dateFormatter'

export const LOAD_ERROR_MESSAGE = 'Unable to load your appointments. Please try again.'

export default function MyAppointmentsPage() {
  const { token } = useAuth()

  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [status, setStatus] = useState<StatusFilter>('All')
  const [type, setType] = useState<TypeFilter>('All')

  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null)
  const [cancelling, setCancelling] = useState(false)
  const [cancelError, setCancelError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    getMyAppointments(token)
      .then((list) => active && setAppointments(list))
      .catch((err) => active && setError(err instanceof Error ? err.message : LOAD_ERROR_MESSAGE))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [token, reloadKey])

  // Filters run on the already-fetched array — no refetch.
  const filtered = appointments.filter(
    (a) => (status === 'All' || a.status === status) && (type === 'All' || a.visitType === type)
  )
  const counts = countByStatus(appointments)
  const filtersActive = status !== 'All' || type !== 'All'

  const clearFilters = () => {
    setStatus('All')
    setType('All')
  }

  const confirmCancel = async () => {
    if (!cancelTarget) return
    setCancelling(true)
    setCancelError(null)
    try {
      const updated = await cancelAppointment(token, cancelTarget.id)
      // Update the one appointment in place without refetching.
      setAppointments((list) =>
        list.map((a) =>
          a.id === updated.id
            ? {
                ...a,
                ...updated,
                doctorName: updated.doctorName !== 'Doctor' ? updated.doctorName : a.doctorName,
                specialization: updated.specialization ?? a.specialization,
              }
            : a
        )
      )
      setCancelTarget(null)
    } catch (err) {
      setCancelError(err instanceof Error ? err.message : 'Could not cancel this appointment.')
    } finally {
      setCancelling(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="My Appointments"
        description="Every visit you've booked, with its current status."
        actions={
          <Link
            to="/book"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand-strong"
          >
            <CalendarPlus className="h-4 w-4" aria-hidden />
            Book appointment
          </Link>
        }
      />

      {loading ? (
        <ListSkeleton />
      ) : error ? (
        <div role="alert" className="flex flex-col items-center rounded-xl border border-danger/25 bg-surface px-6 py-12 text-center">
          <span className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-full bg-danger-soft text-danger">
            <WifiOff className="h-5 w-5" aria-hidden />
          </span>
          <p className="text-base font-semibold text-ink">{error}</p>
          <Button className="mt-5" variant="secondary" onClick={() => setReloadKey((k) => k + 1)}>
            <RotateCcw className="h-4 w-4" aria-hidden />
            Retry
          </Button>
        </div>
      ) : appointments.length === 0 ? (
        <EmptyState
          icon={CalendarX2}
          title="No appointments yet"
          description="When you book a visit it will appear here, with its status and fee."
          action={
            <Link to="/book" className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-strong">
              Book your first appointment
            </Link>
          }
        />
      ) : (
        <>
          {/* Summary */}
          <section aria-label="Appointment summary" className="mb-6 flex flex-col gap-4 border-b border-line pb-6 md:flex-row md:items-end md:gap-10">
            <div className="shrink-0">
              <p className="text-sm text-muted">Total appointments</p>
              <p className="text-[40px] font-bold leading-none tabular-nums tracking-tight text-ink">{appointments.length}</p>
            </div>
            <ul className="flex flex-wrap gap-2">
              {ALL_STATUSES.map((s) => (
                <li key={s}>
                  <button
                    type="button"
                    onClick={() => setStatus(status === s ? 'All' : s)}
                    aria-pressed={status === s}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors duration-150 ${
                      status === s ? 'border-ink bg-ink text-white' : 'border-line bg-surface text-ink-soft hover:border-line-strong'
                    }`}
                  >
                    <span className={`h-2 w-2 rounded-full ${STATUS_STYLES[s].dot}`} aria-hidden />
                    {STATUS_STYLES[s].label}
                    <span className="font-semibold tabular-nums">{counts[s]}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          {/* Filters */}
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end">
            <FilterSelect
              id="status-filter"
              label="Status"
              value={status}
              onChange={(v) => setStatus(v as StatusFilter)}
              options={[['All', 'All'], ...ALL_STATUSES.map((s) => [s, s] as [string, string])]}
            />
            <FilterSelect
              id="type-filter"
              label="Visit type"
              value={type}
              onChange={(v) => setType(v as TypeFilter)}
              options={[
                ['All', 'All'],
                ['in-person', 'in-person'],
                ['video', 'video'],
              ]}
            />
            <div className="flex items-center gap-3 sm:ml-auto">
              <p className="text-sm text-muted" aria-live="polite">
                Showing <span className="font-semibold text-ink">{filtered.length}</span> of {appointments.length}
              </p>
              <Button variant="ghost" size="sm" onClick={clearFilters} disabled={!filtersActive}>
                Clear filters
              </Button>
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No appointments match these filters"
              description="Try a different status or visit type, or clear the filters to see everything."
              action={
                <Button variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <ul className="space-y-3">
              {filtered.map((a) => (
                <li key={a.id}>
                  <AppointmentCard
                    appointmentNo={a.appointmentNo}
                    doctorName={a.doctorName}
                    date={a.date}
                    timeSlot={a.timeSlot}
                    visitType={a.visitType}
                    status={a.status}
                    fee={a.fee}
                    onCancel={() => {
                      setCancelError(null)
                      setCancelTarget(a)
                    }}
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <ConfirmationModal
        open={!!cancelTarget}
        title="Cancel this appointment?"
        description={
          cancelTarget && (
            <>
              Your visit with <strong className="text-ink">{cancelTarget.doctorName}</strong> on{' '}
              {formatDateLong(cancelTarget.date)} at {cancelTarget.timeSlot} will be cancelled and the slot released to other
              patients. This can't be undone.
            </>
          )
        }
        confirmLabel="Cancel appointment"
        cancelLabel="Keep appointment"
        loading={cancelling}
        error={cancelError}
        onConfirm={confirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  )
}

function FilterSelect({
  id,
  label,
  value,
  onChange,
  options,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  options: [string, string][]
}) {
  return (
    <div className="sm:w-52">
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full cursor-pointer rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15"
      >
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </div>
  )
}

function ListSkeleton() {
  return (
    <div role="status" aria-label="Loading your appointments" className="space-y-3">
      <span className="sr-only">Loading your appointments…</span>
      <div className="mb-6 h-16 w-40 animate-pulse rounded-lg bg-sunken" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center gap-5 rounded-xl border border-line bg-surface p-5">
          <div className="h-10 w-24 animate-pulse rounded bg-sunken" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-1/3 animate-pulse rounded bg-sunken" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-sunken" />
          </div>
          <div className="h-6 w-20 animate-pulse rounded-full bg-sunken" />
        </div>
      ))}
    </div>
  )
}
