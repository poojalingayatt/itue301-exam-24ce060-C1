import { Compass } from 'lucide-react'
import React from 'react'
import { Link } from 'react-router-dom'

import EmptyState from '../components/EmptyState'
import { homePathFor, useAuth } from '../context/AuthContext'

export default function NotFoundPage() {
  const { role } = useAuth()
  return (
    <div className="mx-auto max-w-lg py-12">
      <EmptyState
        icon={Compass}
        title="This page doesn't exist"
        description="The link may be old or mistyped. Head back to your dashboard to continue."
        action={
          <Link
            to={homePathFor(role)}
            className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-strong"
          >
            {role ? 'Back to dashboard' : 'Go to sign in'}
          </Link>
        }
      />
    </div>
  )
}
