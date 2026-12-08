import React from 'react'

/** Wordmark: a slot in a day grid — the product in one glyph. */
export default function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg viewBox="0 0 28 28" className="h-7 w-7" aria-hidden>
        <rect x="1" y="1" width="26" height="26" rx="7" className={inverted ? 'fill-white' : 'fill-brand'} />
        <rect x="7" y="7" width="4" height="4" rx="1" className={inverted ? 'fill-brand/35' : 'fill-white/40'} />
        <rect x="12" y="7" width="4" height="4" rx="1" className={inverted ? 'fill-brand/35' : 'fill-white/40'} />
        <rect x="17" y="7" width="4" height="4" rx="1" className={inverted ? 'fill-brand/35' : 'fill-white/40'} />
        <rect x="7" y="12" width="4" height="4" rx="1" className={inverted ? 'fill-brand/35' : 'fill-white/40'} />
        <rect x="12" y="12" width="9" height="4" rx="1" className={inverted ? 'fill-brand' : 'fill-white'} />
        <rect x="7" y="17" width="4" height="4" rx="1" className={inverted ? 'fill-brand/35' : 'fill-white/40'} />
        <rect x="12" y="17" width="4" height="4" rx="1" className={inverted ? 'fill-brand/35' : 'fill-white/40'} />
      </svg>
      <span className={`text-[17px] font-bold tracking-tight ${inverted ? 'text-white' : 'text-ink'}`}>
        Medi<span className={inverted ? 'text-white/70' : 'text-brand'}>Slot</span>
      </span>
    </span>
  )
}
