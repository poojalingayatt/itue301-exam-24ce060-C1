import { MapPin, Phone } from 'lucide-react'
import React from 'react'

import Logo from './Logo'

const DEPARTMENTS = ['Cardiology', 'Dermatology', 'Paediatrics', 'Orthopaedics', 'General Medicine']

/** Two-column shell for sign-in and registration; the clinic panel folds away on small screens. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen bg-canvas lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <aside className="hidden flex-col justify-between bg-brand-ink p-10 text-white lg:flex">
        <Logo inverted />
        <div>
          <p className="max-w-sm text-[32px] font-semibold leading-tight tracking-tight">
            Book the right specialist, at a time that suits you.
          </p>
          <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-white/70">
            In-clinic or by video, with fees shown before you confirm. Manage, reschedule or cancel from one place.
          </p>
          <ul className="mt-10 grid max-w-sm grid-cols-2 gap-x-6 gap-y-2 border-t border-white/15 pt-6 text-sm text-white/80">
            {DEPARTMENTS.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </div>
        <div className="space-y-1.5 text-sm text-white/60">
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4" aria-hidden /> MediSlot Multi-Speciality Clinic, Pune
          </p>
          <p className="flex items-center gap-2">
            <Phone className="h-4 w-4" aria-hidden /> OPD hours 9:00 AM – 1:00 PM, Mon–Sat
          </p>
        </div>
      </aside>
      <div className="flex flex-col px-4 py-8 sm:px-8 lg:py-12">
        <div className="mb-8 lg:hidden">
          <Logo />
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">{children}</div>
      </div>
    </div>
  )
}
