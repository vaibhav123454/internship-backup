'use client'

export const dynamic = 'force-dynamic'

import { Suspense, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Building2, Calendar, Clock, GraduationCap, MapPin, Search, Users } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { PublicHeader } from '@/components/layout/public-header'
import { PublicFooter } from '@/components/layout/public-footer'
import { useCampusDrives, useRegisterCampusDrive } from '@/hooks/use-campus-drives'
import { useAuthStore } from '@/store/auth.store'
import { cn } from '@/lib/utils'

function CampusDrivesInner() {
  const router = useRouter()
  const { user, hasHydrated, isAuthenticated } = useAuthStore()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [location, setLocation] = useState('')

  const { data: drivesResponse, isLoading } = useCampusDrives({
    limit: 100,
    upcoming: true,
  })
  const registerDrive = useRegisterCampusDrive()

  const drives: any[] = (drivesResponse as any)?.data ?? []

  const filtered = useMemo(() => {
    return drives.filter((drive) => {
      const query = search.trim().toLowerCase()
      const venue = [
        drive?.venueDetails?.address,
        drive?.company?.name,
        drive?.title,
        drive?.description,
        ...(drive?.branchesAllowed ?? []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      const locationText = String(drive?.venueDetails?.address ?? '').toLowerCase()
      const matchesSearch = !query || venue.includes(query)
      const matchesStatus = !status || drive.status === status
      const matchesLocation = !location || locationText.includes(location.trim().toLowerCase())
      return matchesSearch && matchesStatus && matchesLocation
    })
  }, [drives, location, search, status])

  const handleRegister = (driveId: string) => {
    const role = String(user?.role ?? '').toUpperCase()
    if (!hasHydrated || !isAuthenticated) {
      router.push('/auth/login?redirect=/campus-drives')
      return
    }
    if (!['CANDIDATE', 'STUDENT'].includes(role)) {
      router.push('/candidate/dashboard')
      return
    }

    registerDrive.mutate(driveId)
  }

  return (
    <>
      <PublicHeader />
      <div className="min-h-screen bg-gray-50 pt-16">
        <div className="bg-white border-b border-gray-200 sticky top-16 z-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex gap-3 items-center flex-wrap">
              <div className="flex-1 min-w-[240px] relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by role, company, branch..."
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#C41E3A] focus:ring-2 focus:ring-[#C41E3A]/10"
                />
              </div>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Venue / City"
                className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#C41E3A] focus:ring-2 focus:ring-[#C41E3A]/10"
              />
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#C41E3A] bg-white"
              >
                <option value="">All Statuses</option>
                <option value="UPCOMING">Upcoming</option>
                <option value="REGISTRATION_OPEN">Registration Open</option>
                <option value="REGISTRATION_CLOSED">Registration Closed</option>
                <option value="IN_PROGRESS">In Progress</option>
              </select>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-xl font-bold text-gray-900">Campus Drives</h1>
              <p className="text-sm text-gray-500 mt-0.5">
                <span className="font-semibold text-gray-900">{filtered.length}</span> approved drives
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {[1, 2, 3].map((item) => (
                <div key={item} className="ia-card p-5 animate-pulse">
                  <div className="h-4 bg-surface-100 rounded w-2/3 mb-3" />
                  <div className="h-3 bg-surface-100 rounded w-1/2 mb-2" />
                  <div className="h-3 bg-surface-100 rounded w-1/3" />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-20">
              <Building2 className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-700 mb-2">No campus drives found</h3>
              <p className="text-gray-500 text-sm max-w-xs mx-auto">
                Try adjusting your search or filters to find matching drives.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filtered.map((drive, index) => {
                const deadlineText = drive.registrationDeadline
                  ? new Date(drive.registrationDeadline).toLocaleDateString('en-IN')
                  : 'Open until filled'
                const registrationDeadlinePassed = Boolean(
                  drive.registrationDeadline && new Date(drive.registrationDeadline).getTime() < Date.now()
                )
                const isAvailable = ['UPCOMING', 'REGISTRATION_OPEN'].includes(String(drive.status ?? '').toUpperCase()) && !registrationDeadlinePassed

                return (
                  <motion.div
                    key={drive.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="ia-card hover:shadow-card-md transition-all group flex flex-col"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center font-bold text-gray-700 text-sm flex-shrink-0 overflow-hidden">
                          {drive.company?.logoUrl ? (
                            <img src={drive.company.logoUrl} alt={drive.company?.name ?? ''} className="w-full h-full object-cover" />
                          ) : (
                            (drive.company?.name ?? drive.title ?? 'D').slice(0, 2).toUpperCase()
                          )}
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900 text-sm leading-tight line-clamp-1">{drive.title}</h3>
                          <p className="text-xs text-gray-500 mt-0.5">{drive.company?.name ?? 'Company'}</p>
                        </div>
                      </div>
                      <span className={cn('px-2 py-0.5 rounded-md text-xs font-medium', drive.status === 'REGISTRATION_OPEN' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700')}>
                        {drive.status.replace(/_/g, ' ')}
                      </span>
                    </div>

                    <div className="space-y-1.5 mb-4 text-xs text-gray-500">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        Drive: {drive.driveDate ? new Date(drive.driveDate).toLocaleDateString('en-IN') : '-'}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        Register by: {deadlineText}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5" />
                        {Number(drive?._count?.registrations ?? 0)} registered
                      </div>
                      <div className="flex items-center gap-1.5">
                        <GraduationCap className="w-3.5 h-3.5" />
                        {(drive.branchesAllowed ?? []).slice(0, 3).join(', ') || 'All branches'}
                      </div>
                      {drive?.venueDetails?.address && (
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5" />
                          {drive.venueDetails.address}
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => handleRegister(drive.id)}
                      disabled={registerDrive.isPending || !isAvailable}
                      className={cn(
                        'mt-auto text-sm',
                        isAvailable
                          ? 'btn-primary'
                          : 'cursor-not-allowed rounded-xl border border-surface-300 bg-surface-300 text-surface-600'
                      )}
                    >
                      {registerDrive.isPending ? 'Applying...' : 'Apply Now'}
                    </button>
                  </motion.div>
                )
              })}
            </div>
          )}
        </div>
      </div>
      <PublicFooter />
    </>
  )
}

export default function CampusDrivesPage() {
  return (
    <Suspense>
      <CampusDrivesInner />
    </Suspense>
  )
}
