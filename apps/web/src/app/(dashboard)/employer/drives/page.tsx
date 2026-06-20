'use client'

import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CalendarDays, CheckCircle2, Clock, Edit3, GraduationCap, Loader2, Plus, Send, Users, X } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/lib/api'
import { cn } from '@/lib/utils'
import { useCreateCampusDrive, useEmployerCampusDrives, useUpdateCampusDrive } from '@/hooks/use-campus-drives'

const APPROVAL_STYLES: Record<string, string> = {
  PENDING: 'bg-amber-50 text-amber-700',
  APPROVED: 'bg-green-50 text-green-700',
  DECLINED: 'bg-red-50 text-red-700',
}

const STATUS_STYLES: Record<string, string> = {
  UPCOMING: 'bg-blue-50 text-blue-700',
  REGISTRATION_OPEN: 'bg-green-50 text-green-700',
  REGISTRATION_CLOSED: 'bg-amber-50 text-amber-700',
  IN_PROGRESS: 'bg-purple-50 text-purple-700',
  COMPLETED: 'bg-surface-100 text-surface-600',
  CANCELLED: 'bg-red-50 text-red-700',
}

export default function EmployerCampusDrivesPage() {
  const [showModal, setShowModal] = useState(false)
  const [editingDriveId, setEditingDriveId] = useState<string | null>(null)
  const [selectedInstituteIds, setSelectedInstituteIds] = useState<string[]>([])
  const [form, setForm] = useState({
    companyId: '',
    title: '',
    driveDate: '',
    registrationDeadline: '',
    description: '',
    venue: '',
  })

  const { data: companyRes, isLoading: companyLoading } = useQuery({
    queryKey: ['companies', 'me'],
    queryFn: () => apiClient.get('/companies/me'),
    staleTime: 5 * 60 * 1000,
  })

  const company: any = companyRes?.data ?? companyRes ?? null
  const companyId = String(company?.id ?? '').trim()
  const { data: institutesRes } = useQuery({
    queryKey: ['institutes', 'campus-drives', 'select-list'],
    queryFn: () => apiClient.get('/institutes?limit=100'),
    staleTime: 5 * 60 * 1000,
  })
  const institutes: any[] = institutesRes?.data ?? institutesRes ?? []

  const { data: drivesResponse, isLoading: drivesLoading } = useEmployerCampusDrives({
    limit: 100,
  })
  const createDrive = useCreateCampusDrive()
  const updateDrive = useUpdateCampusDrive()

  const drives: any[] = (drivesResponse as any)?.data ?? []

  const stats = useMemo(() => {
    const pending = drives.filter((drive) => drive.approvalStatus === 'PENDING').length
    const approved = drives.filter((drive) => drive.approvalStatus === 'APPROVED').length
    const declined = drives.filter((drive) => drive.approvalStatus === 'DECLINED').length
    const totalRegistered = drives.reduce((sum, drive) => sum + Number(drive?._count?.registrations ?? 0), 0)
    return { pending, approved, declined, totalRegistered }
  }, [drives])

  const resetForm = () => {
    setEditingDriveId(null)
    setShowModal(false)
    setForm({
      companyId: '',
      title: '',
      driveDate: '',
      registrationDeadline: '',
      description: '',
      venue: '',
    })
    setSelectedInstituteIds([])
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!companyId || !form.title || !form.driveDate || selectedInstituteIds.length === 0) return

    const payload = {
      companyId,
      instituteIds: selectedInstituteIds,
      title: form.title,
      driveDate: form.driveDate,
      registrationDeadline: editingDriveId ? form.registrationDeadline : form.registrationDeadline || undefined,
      description: editingDriveId ? form.description : form.description || undefined,
      venue: editingDriveId ? form.venue : form.venue || undefined,
    }

    if (editingDriveId) {
      updateDrive.mutate(
        {
          driveId: editingDriveId,
          data: payload,
        },
        {
          onSuccess: () => {
            resetForm()
          },
        },
      )
      return
    }

    createDrive.mutate(payload, {
      onSuccess: () => {
        resetForm()
      },
    })
  }

  const toggleInstitute = (instituteId: string) => {
    setSelectedInstituteIds((current) =>
      current.includes(instituteId)
        ? current.filter((item) => item !== instituteId)
        : [...current, instituteId]
    )
  }

  const handleEdit = (drive: any) => {
    setEditingDriveId(drive.id)
    setSelectedInstituteIds(
      Array.isArray(drive?.institutes)
        ? drive.institutes
            .map((item: any) => String(item?.institute?.id ?? item?.instituteId ?? '').trim())
            .filter(Boolean)
        : []
    )
    setForm({
      companyId,
      title: drive.title ?? '',
      driveDate: drive.driveDate ? new Date(drive.driveDate).toISOString().slice(0, 10) : '',
      registrationDeadline: drive.registrationDeadline ? new Date(drive.registrationDeadline).toISOString().slice(0, 10) : '',
      description: drive.description ?? '',
      venue: drive.venueDetails?.address ?? '',
    })
    setShowModal(true)
  }

  const isLoading = companyLoading || drivesLoading
  const isSubmitting = createDrive.isPending || updateDrive.isPending
  const editableDrive = editingDriveId ? drives.find((drive) => drive.id === editingDriveId) : null

  return (
    <>
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onClick={() => setShowModal(false)}
          >
            <motion.div
              initial={{ scale: 0.96, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 12 }}
              className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-surface-100 px-6 py-5">
                <div>
                  <h2 className="text-base font-bold text-navy-900">{editingDriveId ? 'Edit Campus Drive' : 'Create Campus Drive'}</h2>
                  <p className="mt-1 text-xs text-surface-500">
                    {editingDriveId
                      ? 'Update the details and resubmit this drive for admin approval.'
                      : 'The drive will go to admin for approval before it is published.'}
                  </p>
                </div>
                <button onClick={resetForm} className="rounded-lg p-1.5 hover:bg-surface-100">
                  <X className="h-4 w-4 text-surface-500" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto px-6 py-5">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-surface-700">Drive Title</label>
                  <input
                    required
                    value={form.title}
                    onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                    className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400"
                    placeholder="Campus Hiring Drive 2026"
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-surface-700">Drive Date</label>
                    <input
                      required
                      type="date"
                      value={form.driveDate}
                      onChange={(event) => setForm((prev) => ({ ...prev, driveDate: event.target.value }))}
                      className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-surface-700">Registration Deadline</label>
                    <input
                      type="date"
                      value={form.registrationDeadline}
                      onChange={(event) => setForm((prev) => ({ ...prev, registrationDeadline: event.target.value }))}
                      className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-surface-700">Venue</label>
                  <input
                    value={form.venue}
                    onChange={(event) => setForm((prev) => ({ ...prev, venue: event.target.value }))}
                    className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400"
                    placeholder="Main auditorium / virtual link"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-surface-700">Target Institutes</label>
                  <div className="max-h-40 space-y-2 overflow-y-auto rounded-lg border border-surface-200 p-3">
                    {institutes.length === 0 ? (
                      <p className="text-xs text-surface-400">No institutes available right now.</p>
                    ) : (
                      institutes.map((institute: any) => {
                        const instituteId = String(institute?.id ?? '').trim()
                        const isSelected = selectedInstituteIds.includes(instituteId)

                        return (
                          <label key={instituteId} className="flex items-start gap-2 text-sm text-surface-700">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleInstitute(instituteId)}
                              className="mt-0.5"
                            />
                            <span>
                              {institute?.name ?? 'Institute'}
                              {(institute?.city || institute?.state) ? ` - ${[institute.city, institute.state].filter(Boolean).join(', ')}` : ''}
                            </span>
                          </label>
                        )
                      })
                    )}
                  </div>
                  <p className="mt-1.5 text-xs text-surface-500">Approved drives will be visible to TPOs and candidates for the selected institutes.</p>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-surface-700">Description</label>
                  <textarea
                    rows={4}
                    value={form.description}
                    onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
                    className="w-full resize-none rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400"
                    placeholder="Share drive highlights, target roles, or instructions for candidates."
                  />
                </div>
                <div className="flex flex-col gap-2 border-t border-surface-100 pt-4 sm:flex-row">
                  <button type="button" onClick={resetForm} className="rounded-lg border border-surface-200 px-4 py-2.5 text-sm font-semibold text-surface-600 hover:bg-surface-50">
                    Cancel
                  </button>
                  <button disabled={isSubmitting || !companyId || selectedInstituteIds.length === 0} className="btn-primary flex w-full items-center justify-center gap-2 text-sm sm:flex-1">
                    {isSubmitting ? <><Loader2 className="h-4 w-4 animate-spin" />Submitting...</> : <><Send className="h-4 w-4" />{editingDriveId ? 'Update And Resubmit' : 'Submit For Approval'}</>}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-navy-900">Campus Drives</h1>
          <p className="mt-0.5 text-sm text-surface-500">Create campus drives, track admin approval, edit pending requests, and monitor applications.</p>
        </div>
        <button onClick={() => setShowModal(true)} disabled={!companyId} className="btn-primary flex items-center gap-2 text-sm">
          <Plus className="h-4 w-4" /> New Drive
        </button>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Pending Approval', value: stats.pending, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Approved', value: stats.approved, icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Declined', value: stats.declined, icon: X, color: 'text-red-600', bg: 'bg-red-50' },
          { label: 'Applications', value: stats.totalRegistered, icon: Users, color: 'text-purple-600', bg: 'bg-purple-50' },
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
      ) : drives.length === 0 ? (
        <div className="ia-card py-16 text-center text-sm text-surface-400">
          No campus drives yet. Create your first request to start the approval flow.
        </div>
      ) : (
        <div className="space-y-4">
          {drives.map((drive: any, index: number) => (
            <motion.div key={drive.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.04 }} className="ia-card p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex min-w-0 flex-1 gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-800 text-sm font-bold text-white">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-sm font-bold text-navy-900">{drive.title}</h3>
                      <span className={cn('rounded-full px-2.5 py-1 text-[11px] font-semibold', APPROVAL_STYLES[drive.approvalStatus] ?? 'bg-surface-100 text-surface-600')}>
                        {drive.approvalStatus}
                      </span>
                      <span className={cn('rounded-full px-2.5 py-1 text-[11px] font-semibold', STATUS_STYLES[drive.status] ?? 'bg-surface-100 text-surface-600')}>
                        {String(drive.status).replace(/_/g, ' ')}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-surface-500">
                      <span className="flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />Drive: {drive.driveDate ? new Date(drive.driveDate).toLocaleDateString('en-IN') : '-'}</span>
                      <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" />{Number(drive?._count?.registrations ?? 0)} applications</span>
                      {drive.registrationDeadline && (
                        <span>Deadline: {new Date(drive.registrationDeadline).toLocaleDateString('en-IN')}</span>
                      )}
                    </div>
                    {drive.venueDetails?.address && (
                      <p className="mt-2 text-xs text-surface-500">Venue: {drive.venueDetails.address}</p>
                    )}
                    {drive.description && (
                      <p className="mt-2 line-clamp-2 text-sm text-surface-600">{drive.description}</p>
                    )}
                    {Array.isArray(drive?.institutes) && drive.institutes.length > 0 && (
                      <p className="mt-2 text-xs text-surface-500">
                        Institutes: {drive.institutes.map((item: any) => item?.institute?.name ?? 'Institute').join(', ')}
                      </p>
                    )}
                    {drive.approvalStatus === 'DECLINED' && drive.approvalReason && (
                      <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">Admin note: {drive.approvalReason}</p>
                    )}
                    {drive.approvalStatus === 'PENDING' && (
                      <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">Waiting for admin approval. Candidates and TPOs cannot see this drive yet.</p>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-start gap-2 lg:items-end">
                  <div className="text-xs text-surface-400">
                    Created {drive.createdAt ? new Date(drive.createdAt).toLocaleDateString('en-IN') : '-'}
                  </div>
                  {(drive.approvalStatus === 'PENDING' || drive.approvalStatus === 'DECLINED') && (
                    <button
                      type="button"
                      disabled={isSubmitting && editableDrive?.id === drive.id}
                      onClick={() => handleEdit(drive)}
                      className="inline-flex items-center gap-2 rounded-lg border border-surface-200 px-3 py-2 text-xs font-semibold text-surface-600 transition-colors hover:bg-surface-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit Request
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </>
  )
}
