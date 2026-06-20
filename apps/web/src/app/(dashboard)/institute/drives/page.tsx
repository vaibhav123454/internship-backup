'use client'

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Calendar, CheckCircle2, Clock, Eye, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useCampusDriveParticipants, useInstituteApprovedCampusDrives } from '@/hooks/use-campus-drives'

const STATUS_COLORS: Record<string, string> = {
  UPCOMING: 'bg-blue-50 text-blue-700',
  REGISTRATION_OPEN: 'bg-green-50 text-green-700',
  REGISTRATION_CLOSED: 'bg-amber-50 text-amber-700',
  IN_PROGRESS: 'bg-purple-50 text-purple-700',
  COMPLETED: 'bg-surface-100 text-surface-600',
  CANCELLED: 'bg-red-50 text-red-600',
}

export default function InstituteDrivesPage() {
  const [selectedDriveId, setSelectedDriveId] = useState<string | null>(null)
  const [filter, setFilter] = useState('All')

  const { data: drivesResponse, isLoading } = useInstituteApprovedCampusDrives({
    limit: 100,
    upcoming: false,
  })

  const { data: participantsResponse, isLoading: participantsLoading } = useCampusDriveParticipants(selectedDriveId ?? undefined, !!selectedDriveId)

  const drives: any[] = (drivesResponse as any)?.data ?? []
  const filteredDrives = filter === 'All' ? drives : drives.filter((drive) => drive.status === filter)
  const participants: any[] = (participantsResponse as any)?.data ?? []
  const selectedDrive = (participantsResponse as any)?.drive ?? filteredDrives.find((drive) => drive.id === selectedDriveId) ?? null
  const participantMeta = (participantsResponse as any)?.meta ?? { totalParticipants: 0, totalApplications: 0 }

  const stats = useMemo(() => {
    const active = drives.filter((drive) => ['UPCOMING', 'REGISTRATION_OPEN', 'REGISTRATION_CLOSED', 'IN_PROGRESS'].includes(drive.status)).length
    const completed = drives.filter((drive) => drive.status === 'COMPLETED').length
    const totalParticipants = drives.reduce((sum, drive) => sum + Number(drive?._count?.registrations ?? 0), 0)
    return { active, completed, totalParticipants }
  }, [drives])

  return (
    <>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-navy-900">Approved Campus Drives</h1>
        <p className="mt-0.5 text-sm text-surface-500">Monitor approved drives for your institute and track participating candidates.</p>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        {[
          { label: 'Active Drives', value: stats.active, icon: Calendar, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Completed', value: stats.completed, icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Participants', value: stats.totalParticipants, icon: Users, color: 'text-purple-600', bg: 'bg-purple-50' },
        ].map((item, index) => (
          <motion.div key={item.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} className="ia-stat-card">
            <div className="flex items-start justify-between">
              <div>
                <div className="ia-stat-value">{item.value}</div>
                <div className="ia-stat-label mt-1">{item.label}</div>
              </div>
              <div className={cn('flex h-10 w-10 items-center justify-center rounded-xl', item.bg)}>
                <item.icon className={cn('h-5 w-5', item.color)} />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {['All', 'UPCOMING', 'REGISTRATION_OPEN', 'COMPLETED'].map((item) => (
          <button
            key={item}
            onClick={() => setFilter(item)}
            className={cn(
              'rounded-full px-3 py-1.5 text-xs font-semibold transition-colors',
              filter === item ? 'bg-navy-800 text-white' : 'bg-surface-100 text-surface-600 hover:bg-surface-200',
            )}
          >
            {item === 'All' ? 'All' : item.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-3">
          {isLoading ? (
            <div className="ia-card divide-y divide-surface-100">
              {[1, 2, 3].map((item) => (
                <div key={item} className="flex items-center gap-4 p-4 animate-pulse">
                  <div className="h-10 w-10 rounded-xl bg-surface-100" />
                  <div className="flex-1">
                    <div className="mb-2 h-4 w-1/3 rounded bg-surface-100" />
                    <div className="h-3 w-1/4 rounded bg-surface-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredDrives.length === 0 ? (
            <div className="ia-card py-14 text-center text-sm text-surface-400">No approved campus drives found for this filter.</div>
          ) : (
            filteredDrives.map((drive: any, index: number) => (
              <motion.button
                key={drive.id}
                type="button"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04 }}
                onClick={() => setSelectedDriveId(drive.id)}
                className={cn(
                  'ia-card w-full p-5 text-left transition-all hover:-translate-y-0.5 hover:shadow-card-md',
                  selectedDriveId === drive.id && 'ring-2 ring-navy-600/20',
                )}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-sm font-bold text-navy-900">{drive.title}</div>
                    <div className="mt-1 text-xs text-surface-500">{drive.company?.name ?? 'Company'}</div>
                  </div>
                  <span className={cn('rounded-full px-2.5 py-1 text-[11px] font-semibold', STATUS_COLORS[drive.status] ?? 'bg-surface-100 text-surface-600')}>
                    {String(drive.status).replace(/_/g, ' ')}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-surface-500">
                  <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" />{drive.driveDate ? new Date(drive.driveDate).toLocaleDateString('en-IN') : '-'}</span>
                  <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" />{Number(drive?._count?.registrations ?? 0)} participants</span>
                  {drive.registrationDeadline && (
                    <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />Deadline {new Date(drive.registrationDeadline).toLocaleDateString('en-IN')}</span>
                  )}
                </div>
              </motion.button>
            ))
          )}
        </div>

        <div className="ia-card p-5">
          {!selectedDriveId ? (
            <div className="py-10 text-center text-sm text-surface-400">
              Select a drive to inspect participating candidates and linked applications.
            </div>
          ) : participantsLoading ? (
            <div className="py-10 text-center text-sm text-surface-400">Loading drive participants...</div>
          ) : (
            <>
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-navy-900">{selectedDrive?.title ?? 'Campus Drive'}</h2>
                  <p className="mt-1 text-xs text-surface-500">{selectedDrive?.company?.name ?? 'Company'}</p>
                </div>
                <div className="text-right text-xs text-surface-500">
                  <div>{participantMeta.totalParticipants} participants</div>
                  <div>{participantMeta.totalApplications} linked applications</div>
                </div>
              </div>

              {participants.length === 0 ? (
                <div className="rounded-xl bg-surface-50 px-4 py-8 text-center text-sm text-surface-400">
                  No candidates have applied for this drive yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {participants.map((participant: any) => (
                    <div key={participant.id} className="rounded-xl border border-surface-100 p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-sm font-semibold text-navy-900">
                            {participant.candidate?.displayName || [participant.candidate?.firstName, participant.candidate?.lastName].filter(Boolean).join(' ') || 'Candidate'}
                          </div>
                          <div className="mt-1 text-xs text-surface-500">
                            {participant.candidate?.email || 'No email'}
                            {participant.candidate?.studentId ? ` • ${participant.candidate.studentId}` : ''}
                          </div>
                        </div>
                        <span className="rounded-full bg-surface-100 px-2.5 py-1 text-[11px] font-semibold text-surface-600">
                          {participant.status}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center gap-2 text-xs text-surface-500">
                        <Eye className="h-3.5 w-3.5" />
                        {participant.applications?.length ?? 0} linked application(s)
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </>
  )
}
