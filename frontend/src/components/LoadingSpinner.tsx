import React from 'react'

export default function LoadingSpinner({ label = 'Loading…', fullPage = false }: { label?: string; fullPage?: boolean }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-3 text-muted ${fullPage ? 'min-h-[50vh] py-24' : 'py-12'}`}
    >
      <span className="h-7 w-7 animate-spin rounded-full border-[3px] border-line border-t-brand" aria-hidden />
      <span className="text-sm font-medium">{label}</span>
    </div>
  )
}
