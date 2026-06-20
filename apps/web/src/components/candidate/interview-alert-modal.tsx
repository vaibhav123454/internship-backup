'use client'

import { useEffect, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarDays, CheckCircle2, Clock, MapPin, RefreshCw, Video, X, XCircle } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { apiClient } from '@/lib/api'
import { cn, formatInterviewDate, formatInterviewTime, parseLocalDateTimeToIso } from '@/lib/utils'
import { useMyApplications, useRespondToInterview } from '@/hooks/use-applications'

function useMyInterviews() {
  return useQuery({
    queryKey: ['interviews', 'mine', 'global-alert'],
    queryFn: () => apiClient.get('/users/me/interviews'),
    staleTime: 0,
    refetchInterval: 15 * 1000,
    refetchIntervalInBackground: true,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  })
}

function normalizeInterviews(payload: any): any[] {
  const candidates = [payload, payload?.data, payload?.data?.data, payload?.items, payload?.results]
  const list = candidates.find(Array.isArray)
  return Array.isArray(list) ? list.filter(Boolean) : []
}

const INTERVIEW_TYPE_LABELS: Record<string, string> = {
  PHONE_SCREEN: 'Phone Screen',
  VIDEO_CALL: 'Video Call',
  IN_PERSON: 'In Person',
  TECHNICAL: 'Technical',
  HR: 'HR Round',
  PANEL: 'Panel',
  CASE_STUDY: 'Case Study',
  GROUP_DISCUSSION: 'Group Discussion',
}

function formatSelectedReschedule(value: string) {
  if (!value) return null

  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return null

  return {
    date: formatInterviewDate(parsed),
    time: formatInterviewTime(parsed),
  }
}

export function CandidateInterviewAlertModal() {
  const pathname = usePathname()
  const queryClient = useQueryClient()
  const { data, refetch } = useMyInterviews()
  const { data: applicationsData } = useMyApplications({
    status: 'INTERVIEW_SCHEDULED',
    limit: 100,
  })
  const respondToInterview = useRespondToInterview()
  const [isOpen, setIsOpen] = useState(false)
  const [selectedAction, setSelectedAction] = useState<'ACCEPT' | 'DECLINE' | 'RESCHEDULE' | null>(null)
  const [note, setNote] = useState('')
  const [proposedScheduledAt, setProposedScheduledAt] = useState('')
  const [successState, setSuccessState] = useState<'ACCEPT' | 'DECLINE' | 'RESCHEDULE' | null>(null)
  const [resolvedInterview, setResolvedInterview] = useState<any | null>(null)

  const interviews = normalizeInterviews(data)
  const applications = Array.isArray(applicationsData)
    ? applicationsData
    : (applicationsData as any)?.data ?? []
  const fallbackInterviews = applications.flatMap((application: any) =>
    Array.isArray(application?.interviews)
      ? application.interviews.map((iv: any) => ({
          ...iv,
          application: iv.application ?? application,
        }))
      : []
  )
  const mergedInterviews = Array.from(
    new Map(
      [...fallbackInterviews, ...interviews]
        .filter((iv: any) => iv?.id)
        .map((iv: any) => [iv.id, iv])
    ).values()
  )
  const pendingInterview = useMemo(() => {
    const currentTime = new Date()
    const upcomingInterviews = mergedInterviews
      .filter((iv: any) => {
        if (!iv?.scheduledAt) return false
        return new Date(iv.scheduledAt) >= currentTime && iv.status === 'SCHEDULED'
      })
      .sort((a: any, b: any) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
    return upcomingInterviews[0] ?? null
  }, [mergedInterviews])
  const pendingInterviewId = pendingInterview?.id ?? null

  useEffect(() => {
    refetch()
    queryClient.invalidateQueries({ queryKey: ['applications', 'mine'] })
  }, [pathname, queryClient, refetch])

  useEffect(() => {
    if (!pendingInterviewId) {
      if (!successState) {
        setIsOpen(false)
      }
      return
    }

    if (resolvedInterview?.id === pendingInterviewId) {
      return
    }

    setResolvedInterview(pendingInterview)
    setSuccessState(null)
    setIsOpen(true)
    setSelectedAction(null)
    setNote('')
    setProposedScheduledAt('')
  }, [pendingInterviewId, pendingInterview, resolvedInterview?.id, successState])

  const closeModal = () => {
    setIsOpen(false)
    setSelectedAction(null)
    setNote('')
    setProposedScheduledAt('')
    setSuccessState(null)
  }

  const handleSubmit = async () => {
    if (!pendingInterview || !selectedAction) return

    await respondToInterview.mutateAsync({
      interviewId: pendingInterview.id,
      action: selectedAction,
      note: note.trim() || undefined,
      proposedScheduledAt:
        selectedAction === 'RESCHEDULE' && proposedScheduledAt
          ? parseLocalDateTimeToIso(proposedScheduledAt)
          : undefined,
    })

    if (selectedAction === 'ACCEPT') {
      setResolvedInterview(pendingInterview)
      setSuccessState('ACCEPT')
      setSelectedAction(null)
      setNote('')
      setProposedScheduledAt('')
      await refetch()
      return
    }

    closeModal()
  }

  const displayInterview = pendingInterview ?? resolvedInterview

  if (!displayInterview || !isOpen) return null

  const scheduledAt = new Date(displayInterview.scheduledAt)
  const showNoteInput = selectedAction === 'DECLINE' || selectedAction === 'RESCHEDULE'
  const selectedReschedulePreview = selectedAction === 'RESCHEDULE' ? formatSelectedReschedule(proposedScheduledAt) : null

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-950/45 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-surface-100 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-navy-900">Interview Invitation</h2>
            <p className="mt-1 text-xs text-surface-500">
              {displayInterview.application?.opportunity?.title} - {displayInterview.application?.opportunity?.company?.name}
            </p>
          </div>
          <button
            type="button"
            onClick={closeModal}
            className="rounded-lg p-1 text-surface-400 transition-colors hover:bg-surface-100 hover:text-surface-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          {successState === 'ACCEPT' && (
            <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 text-green-600" />
                <div>
                  <div className="text-sm font-semibold text-green-800">Interview accepted</div>
                  <div className="mt-1 text-xs text-green-700">
                    Your confirmation has been sent to the employer.
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="grid gap-3 rounded-xl border border-surface-200 bg-surface-50 p-4 sm:grid-cols-2">
            <div className="flex items-start gap-2">
              <CalendarDays className="mt-0.5 h-4 w-4 text-surface-400" />
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-surface-400">Date</div>
                <div className="text-sm font-semibold text-navy-800">
                  {formatInterviewDate(scheduledAt)}
                </div>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Clock className="mt-0.5 h-4 w-4 text-surface-400" />
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-surface-400">Time</div>
                <div className="text-sm font-semibold text-navy-800">
                  {formatInterviewTime(scheduledAt)}
                </div>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Video className="mt-0.5 h-4 w-4 text-surface-400" />
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-surface-400">Interview</div>
                <div className="text-sm font-semibold text-navy-800">
                  {(displayInterview.meetingUrl ? 'Online' : 'Offline')} - {INTERVIEW_TYPE_LABELS[displayInterview.type] || displayInterview.type}
                </div>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 text-surface-400" />
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-surface-400">Round</div>
                <div className="text-sm font-semibold text-navy-800">Round {displayInterview.round ?? 1}</div>
              </div>
            </div>
          </div>

          {displayInterview.location && (
            <div className="flex items-start gap-2 rounded-xl border border-surface-200 px-4 py-3">
              <MapPin className="mt-0.5 h-4 w-4 text-surface-400" />
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-surface-400">Location</div>
                <div className="text-sm text-surface-700">{displayInterview.location}</div>
              </div>
            </div>
          )}

          {displayInterview.instructions && (
            <div className="rounded-xl border border-surface-200 px-4 py-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-surface-400">Instructions</div>
              <div className="mt-1 text-sm text-surface-700">{displayInterview.instructions}</div>
            </div>
          )}

          {!successState && (
            <div className="grid gap-2 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedAction('ACCEPT')
                  setNote('')
                  setProposedScheduledAt('')
                }}
                className={cn(
                  'inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors',
                  selectedAction === 'ACCEPT'
                    ? 'bg-green-600 text-white'
                    : 'border border-green-200 text-green-700 hover:bg-green-50',
                )}
              >
                <CheckCircle2 className="h-4 w-4" />
                Accept
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedAction('DECLINE')
                  setNote('')
                  setProposedScheduledAt('')
                }}
                className={cn(
                  'inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors',
                  selectedAction === 'DECLINE'
                    ? 'bg-red-600 text-white'
                    : 'border border-red-200 text-red-700 hover:bg-red-50',
                )}
              >
                <XCircle className="h-4 w-4" />
                Decline
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedAction('RESCHEDULE')
                  setNote('')
                  setProposedScheduledAt('')
                }}
                className={cn(
                  'inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors',
                  selectedAction === 'RESCHEDULE'
                    ? 'bg-amber-500 text-white'
                    : 'border border-amber-200 text-amber-700 hover:bg-amber-50',
                )}
              >
                <RefreshCw className="h-4 w-4" />
                Reschedule
              </button>
            </div>
          )}

          {showNoteInput && (
            <div className="rounded-xl border border-surface-200 p-4">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-navy-800">
                  {selectedAction === 'RESCHEDULE' ? 'Reschedule note' : 'Decline note'}
                </span>
                <textarea
                  rows={3}
                  required
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={
                    selectedAction === 'RESCHEDULE'
                      ? 'Share why you want to reschedule and your available time'
                      : 'Share why you are declining this interview'
                  }
                  className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-navy-400"
                />
              </label>

              {selectedAction === 'RESCHEDULE' && (
                <div className="mt-3 space-y-3">
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-medium text-navy-800">Preferred new date and time</span>
                    <input
                      type="datetime-local"
                      required
                      value={proposedScheduledAt}
                      onChange={(e) => setProposedScheduledAt(e.target.value)}
                      className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-navy-400"
                    />
                  </label>

                  {selectedReschedulePreview && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-3">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">Selected Reschedule Slot</div>
                      <div className="mt-2 grid gap-2 sm:grid-cols-2">
                        <div>
                          <div className="text-[11px] font-semibold uppercase tracking-wide text-amber-700/80">Date</div>
                          <div className="mt-1 text-sm font-semibold text-amber-950">{selectedReschedulePreview.date}</div>
                        </div>
                        <div>
                          <div className="text-[11px] font-semibold uppercase tracking-wide text-amber-700/80">Time</div>
                          <div className="mt-1 text-sm font-semibold text-amber-950">{selectedReschedulePreview.time}</div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="mt-3 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAction(null)
                    setNote('')
                    setProposedScheduledAt('')
                  }}
                  className="rounded-lg border border-surface-200 px-4 py-2 text-sm font-semibold text-surface-600 hover:bg-surface-50"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={respondToInterview.isPending || !note.trim() || (selectedAction === 'RESCHEDULE' && !proposedScheduledAt)}
                  className="rounded-lg bg-crimson-500 px-4 py-2 text-sm font-semibold text-white hover:bg-crimson-600 disabled:opacity-60"
                >
                  {respondToInterview.isPending ? 'Submitting...' : selectedAction === 'DECLINE' ? 'Send Decline' : 'Send Request'}
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={closeModal}
              className="rounded-lg border border-surface-200 px-4 py-2 text-sm font-semibold text-surface-600 hover:bg-surface-50"
            >
              {successState ? 'Done' : 'Close'}
            </button>
            {selectedAction === 'ACCEPT' && !successState && (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={respondToInterview.isPending}
                className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-60"
              >
                {respondToInterview.isPending ? 'Submitting...' : 'Accept Interview'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
