import React from 'react'

import type { AppointmentStatus } from '../types'
import { STATUS_STYLES } from '../utils/appointmentHelpers'

export default function StatusBadge({ status }: { status: AppointmentStatus }) {
  const style = STATUS_STYLES[status]
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold transition-colors duration-200 ${style.className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden />
      {style.label}
    </span>
  )
}
