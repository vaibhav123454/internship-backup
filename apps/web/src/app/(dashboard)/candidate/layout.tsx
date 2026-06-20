'use client'

import { Sidebar } from '@/components/layout/sidebar'
import { DashboardHeader } from '@/components/layout/dashboard-header'
import { CandidateInterviewAlertModal } from '@/components/candidate/interview-alert-modal'
import { useAuthStore } from '@/store/auth.store'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

export default function CandidateLayout({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated } = useAuthStore()
  const router = useRouter()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return

    const hasToken =
      typeof window !== 'undefined' && !!window.localStorage.getItem('access_token')

    if (!isAuthenticated && !hasToken) {
      router.replace('/auth/login')
    }
  }, [mounted, isAuthenticated, router])

  if (!mounted) return null

  const hasToken =
    typeof window !== 'undefined' && !!window.localStorage.getItem('access_token')

  if (!isAuthenticated && !hasToken) return null

  return (
    <div className="dashboard-layout min-h-screen bg-gray-50">
      <Sidebar role="CANDIDATE" user={user as any} />
      <div className="flex flex-col flex-1 min-h-screen">
        <DashboardHeader user={user} />
        <main className="flex-1 p-6 overflow-auto">
          {children}
        </main>
        <CandidateInterviewAlertModal />
      </div>
    </div>
  )
}
