'use client'

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { CalendarDays, CheckCircle2, Clock, GraduationCap, Search, Users, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAdminCampusDriveRequests, useReviewCampusDrive } from '@/hooks/use-campus-drives'

const APPROVAL_COLORS: Record<string, string> = {
  PENDING: 'bg-amber-50 text-amber-700',
  APPROVED: 'bg-green-50 text-green-700',
  DECLINED: 'bg-red-50 text-red-700',
}

const STATUS_COLORS: Record<string, string> = {
  UPCOMING: 'bg-blue-50 text-blue-700',
  REGISTRATION_OPEN: 'bg-green-50 text-green-700',
  REGISTRATION_CLOSED: 'bg-amber-50 text-amber-700',
  IN_PROGRESS: 'bg-purple-50 text-purple-700',
  COMPLETED: 'bg-surface-100 text-surface-600',
  CANCELLED: 'bg-red-50 text-red-700',
}

export default function AdminCampusDrivesPage() {
  const [approvalFilter, setApprovalFilter] = useState('PENDING')
  const [search, setSearch] = useState('')

  const { data: requestsResponse, isLoading } = useAdminCampusDriveRequests({
    limit: 200,
  })
  const reviewDrive = useReviewCampusDrive()

  const drives: any[] = (requestsResponse as any)?.data ?? []
  const filteredDrives = useMemo(() => {
    const query = search.trim().toLowerCase()
    const approvalMatched =
      approvalFilter === 'ALL'
        ? drives
        : drives.filter((drive) => drive.approvalStatus === approvalFilter)

    if (!query) return approvalMatched

    return approvalMatched.filter((drive) =>
      [drive.title, drive.company?.name, drive.description]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(query)
    )
  }, [approvalFilter, drives, search])

  const stats = useMemo(() => {
    const pending = drives.filter((drive) => drive.approvalStatus === 'PENDING').length
    const approved = drives.filter((drive) => drive.approvalStatus === 'APPROVED').length
    const declined = drives.filter((drive) => drive.approvalStatus === 'DECLINED').length
    const applications = drives.reduce((sum, drive) => sum + Number(drive?._count?.registrations ?? 0), 0)
    return { pending, approved, declined, applications }
  }, [drives])

  return (
    <>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-navy-900">Campus Drive Approvals</h1>
        <p className="mt-0.5 text-sm text-surface-500">Review employer campus drive requests here. Only approved drives become visible to TPOs and candidates.</p>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Pending', value: stats.pending, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Approved', value: stats.approved, icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Declined', value: stats.declined, icon: XCircle, color: 'text-red-600', bg: 'bg-red-50' },
          { label: 'Applications', value: stats.applications, icon: Users, color: 'text-purple-600', bg: 'bg-purple-50' },
        ].map((item, index) => (
          <motion.div key={item.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.04 }} className="ia-stat-card">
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

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2 rounded-lg border border-surface-200 bg-white px-3 py-2">
          <Search className="h-4 w-4 text-surface-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search campus drives..."
            className="w-64 bg-transparent text-sm outline-none placeholder:text-surface-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {['PENDING', 'APPROVED', 'DECLINED', 'ALL'].map((status) => (
            <button
              key={status}
              onClick={() => setApprovalFilter(status)}
              className={cn(
                'rounded-full px-3 py-1.5 text-xs font-semibold transition-colors',
                approvalFilter === status ? 'bg-navy-800 text-white' : 'bg-surface-100 text-surface-600 hover:bg-surface-200',
              )}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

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
        <div className="ia-card py-14 text-center text-sm text-surface-400">No campus drive requests found.</div>
      ) : (
        <div className="space-y-4">
          {filteredDrives.map((drive: any, index: number) => (
            <motion.div key={drive.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.03 }} className="ia-card p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex min-w-0 flex-1 gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-800 text-white">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-sm font-bold text-navy-900">{drive.title}</h2>
                      <span className={cn('rounded-full px-2.5 py-1 text-[11px] font-semibold', APPROVAL_COLORS[drive.approvalStatus] ?? 'bg-surface-100 text-surface-600')}>
                        {drive.approvalStatus}
                      </span>
                      <span className={cn('rounded-full px-2.5 py-1 text-[11px] font-semibold', STATUS_COLORS[drive.status] ?? 'bg-surface-100 text-surface-600')}>
                        {String(drive.status).replace(/_/g, ' ')}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-surface-500">{drive.company?.name ?? 'Company'}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-surface-500">
                      <span className="flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />Drive: {drive.driveDate ? new Date(drive.driveDate).toLocaleDateString('en-IN') : '-'}</span>
                      <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" />{Number(drive?._count?.registrations ?? 0)} applications</span>
                    </div>
                    {drive.description && (
                      <p className="mt-3 line-clamp-2 text-sm text-surface-600">{drive.description}</p>
                    )}
                    {drive.approvalReason && (
                      <p className="mt-3 rounded-lg bg-surface-50 px-3 py-2 text-xs text-surface-600">Reason: {drive.approvalReason}</p>
                    )}
                  </div>
                </div>

                {drive.approvalStatus === 'PENDING' ? (
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      disabled={reviewDrive.isPending}
                      onClick={() => reviewDrive.mutate({ driveId: drive.id, approved: false })}
                      className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
                    >
                      Decline
                    </button>
                    <button
                      type="button"
                      disabled={reviewDrive.isPending}
                      onClick={() => reviewDrive.mutate({ driveId: drive.id, approved: true })}
                      className="rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-60"
                    >
                      Approve
                    </button>
                  </div>
                ) : (
                  <div className="text-xs text-surface-400">
                    Reviewed {drive.approvedAt ? new Date(drive.approvedAt).toLocaleDateString('en-IN') : '-'}
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </>
  )
}
