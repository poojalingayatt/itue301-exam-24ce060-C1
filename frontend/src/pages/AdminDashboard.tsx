import { Info, RotateCcw } from 'lucide-react'
import React, { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'

import Button from '../components/Button'
import LoadingSpinner from '../components/LoadingSpinner'
import PageHeader from '../components/PageHeader'
import { getDoctors } from '../services/doctorService'
import type { Doctor } from '../types'
import { calculateFee, formatCurrency } from '../utils/feeCalculator'

type Section = 'overview' | 'doctors' | 'appointments'

export default function AdminDashboard() {
  const location = useLocation()
  const section: Section = location.pathname.startsWith('/admin/doctors')
    ? 'doctors'
    : location.pathname.startsWith('/admin/appointments')
      ? 'appointments'
      : 'overview'

  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    getDoctors()
      .then((d) => {
        if (!active) return
        setDoctors(d)
      })
      .catch((err) => active && setError(err instanceof Error ? err.message : 'Unable to load clinic data. Please try again.'))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [reloadKey])

  if (loading) return <LoadingSpinner label="Loading clinic data…" fullPage />
  if (error) {
    return (
      <div role="alert" className="mx-auto max-w-md py-16 text-center">
        <p className="font-semibold text-ink">{error}</p>
        <Button className="mt-4" variant="secondary" onClick={() => setReloadKey((k) => k + 1)}>
          <RotateCcw className="h-4 w-4" aria-hidden /> Retry
        </Button>
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title={section === 'doctors' ? 'Doctors' : section === 'appointments' ? 'Appointments' : 'Clinic overview'}
        description="Doctor directory is loaded live from MongoDB."
      />

      <div
        role="status"
        className="mb-6 flex items-start gap-3 rounded-xl border border-line bg-surface px-4 py-3.5 text-sm text-ink-soft"
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
        <p>
          Clinic-wide admin statistics, patient listing, and global appointment tables require dedicated backend admin endpoints
          (<code className="font-mono text-xs">GET /api/v1/appointments</code>,{' '}
          <code className="font-mono text-xs">GET /api/v1/users?role=patient</code>) which are not part of the current backend specification.
        </p>
      </div>

      {section !== 'appointments' && (
        <section aria-labelledby="admin-doctors-heading">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 id="admin-doctors-heading" className="text-lg font-semibold text-ink">
              Doctors ({doctors.length})
            </h2>
            <span className="text-sm text-muted">
              {doctors.filter((d) => d.isAvailable).length} available
            </span>
          </div>
          <div className="overflow-x-auto rounded-xl border border-line bg-surface">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-line bg-sunken/60 text-xs font-semibold text-muted">
                <tr>
                  <th className="px-4 py-3">Doctor</th>
                  <th className="px-4 py-3">Specialization</th>
                  <th className="px-4 py-3 text-right">In-person</th>
                  <th className="px-4 py-3 text-right">Video</th>
                  <th className="px-4 py-3">Availability</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {doctors.map((d) => (
                  <tr key={d.id}>
                    <td className="px-4 py-3 font-semibold text-ink">{d.name}</td>
                    <td className="px-4 py-3 text-ink-soft">{d.specialization}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-ink">{formatCurrency(d.consultationFee)}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-ink">{formatCurrency(calculateFee(d.consultationFee, 'video'))}</td>
                    <td className="px-4 py-3">
                      <span className={`text-sm font-medium ${d.isAvailable ? 'text-success' : 'text-danger'}`}>
                        {d.isAvailable ? 'Available' : 'Unavailable'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
