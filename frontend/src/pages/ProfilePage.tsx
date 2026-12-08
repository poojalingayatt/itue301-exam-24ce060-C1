import { LogOut } from 'lucide-react'
import React from 'react'
import { useNavigate } from 'react-router-dom'

import Button from '../components/Button'
import PageHeader from '../components/PageHeader'
import { useAuth } from '../context/AuthContext'

export default function ProfilePage() {
  const { user, role, logout } = useAuth()
  const navigate = useNavigate()

  if (!user) return null

  const rows: [string, string][] = [
    ['Full name', user.name],
    ['Email', user.email],
    ['Phone', user.phone.replace(/(\d{5})(\d{5})/, '$1 $2')],
    ['Account type', role === 'patient' ? 'Patient' : role === 'doctor' ? 'Doctor' : 'Administrator'],
  ]

  if (user.createdAt && !Number.isNaN(Date.parse(user.createdAt))) {
    rows.push([
      'Member since',
      new Date(user.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
    ])
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Profile" description="Your account details as registered with the clinic." />

      <section className="rounded-xl border border-line bg-surface">
        <div className="flex items-center gap-4 border-b border-line p-5">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-lg font-semibold text-brand-ink">
            {initials(user.name)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold text-ink">{user.name}</p>
            <p className="truncate text-sm text-muted">{user.email}</p>
          </div>
        </div>
        <dl className="divide-y divide-line">
          {rows.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[8.5rem_1fr] gap-4 px-5 py-3.5 text-sm">
              <dt className="text-muted">{k}</dt>
              <dd className="min-w-0 break-words font-medium text-ink">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="flex justify-end border-t border-line p-4">
          <Button
            variant="secondary"
            onClick={() => {
              logout()
              navigate('/', { replace: true })
            }}
          >
            <LogOut className="h-4 w-4" aria-hidden />
            Log out
          </Button>
        </div>
      </section>
    </div>
  )
}

function initials(name: string) {
  return name
    .replace(/^Dr\.\s*/, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')
}
