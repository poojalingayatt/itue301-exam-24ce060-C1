import React from 'react'

export default function DoctorAvatar({ name, muted = false, size = 'md' }: { name: string; muted?: boolean; size?: 'md' | 'lg' }) {
  const letters = name
    .replace(/^Dr\.\s*/, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${
        size === 'lg' ? 'h-14 w-14 text-lg' : 'h-10 w-10 text-sm'
      } ${muted ? 'bg-sunken text-muted' : 'bg-brand-soft text-brand-ink'}`}
    >
      {letters}
    </span>
  )
}
