import { Clock, Stethoscope, Video } from 'lucide-react'
import React from 'react'

import type { AppointmentStatus, VisitType } from '../types'
import { VISIT_LABELS } from '../utils/appointmentHelpers'
import { formatDateDMY, formatTime12h } from '../utils/dateFormatter'
import { formatCurrency } from '../utils/feeCalculator'
import Button from './Button'
import StatusBadge from './StatusBadge'

export interface AppointmentCardProps {
  appointmentNo: string
  doctorName: string
  date: string
  timeSlot: string
  visitType: VisitType
  status: AppointmentStatus
  fee: number
  onCancel: () => void
}

/** Presentational only: it renders what it is given and reports a cancel request upward. */
export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}: AppointmentCardProps) {
  const muted = status === 'cancelled'

  return (
    <article
      className={`grid gap-4 rounded-xl border border-line bg-surface p-4 sm:grid-cols-[auto_1fr_auto] sm:items-center sm:gap-5 sm:p-5 ${
        muted ? 'opacity-75' : ''
      }`}
    >
      <div className="flex items-center gap-3 sm:block sm:w-28 sm:border-r sm:border-line sm:pr-5">
        <p className="font-mono text-[15px] font-medium tabular-nums text-ink">{formatDateDMY(date)}</p>
        <p className="flex items-center gap-1 text-sm text-muted sm:mt-1">
          <Clock className="h-3.5 w-3.5" aria-hidden />
          {timeSlot}
          <span className="sr-only">({formatTime12h(timeSlot)})</span>
        </p>
      </div>

      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className={`text-base font-semibold text-ink ${muted ? 'line-through decoration-muted/60' : ''}`}>{doctorName}</h3>
          {visitType === 'video' && (
            <span className="inline-flex items-center gap-1 rounded bg-ink px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-white">
              <Video className="h-3 w-3" aria-hidden />
              VIDEO
            </span>
          )}
        </div>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
          <span className="inline-flex items-center gap-1">
            <Stethoscope className="h-3.5 w-3.5" aria-hidden />
            {VISIT_LABELS[visitType]}
          </span>
          <span className="font-mono text-xs text-ink-soft">#{appointmentNo}</span>
        </p>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-line pt-3 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
        <div className="flex items-center gap-3">
          <span className="text-base font-semibold tabular-nums text-ink" aria-label={`Fee ${formatCurrency(fee)}`}>
            {formatCurrency(fee)}
          </span>
          <StatusBadge status={status} />
        </div>
        {status === 'booked' && (
          <Button variant="secondary" size="sm" onClick={onCancel} className="text-danger hover:bg-danger-soft">
            Cancel
          </Button>
        )}
      </div>
    </article>
  )
}
