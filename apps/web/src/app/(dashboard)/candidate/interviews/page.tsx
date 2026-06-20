'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarDays, Video, MapPin, Clock, CheckCircle2, XCircle, RefreshCw } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { extractApiErrorMessage } from '@/lib/api';
import { cn, formatInterviewDate, formatInterviewTime, parseLocalDateTimeToIso } from '@/lib/utils';
import { useCompleteInterview, useMyApplications, useRespondToInterview } from '@/hooks/use-applications';

const INTERVIEW_JOIN_EARLY_MS = 5 * 60 * 1000;
const INTERVIEW_ACTIVE_WINDOW_MS = 2 * 60 * 60 * 1000;
const RESCHEDULE_DEADLINE_ERROR = 'Application deadline ke baad interview reschedule nahi kiya ja sakta.';

function canJoinInterview(scheduledAt: string, now: number) {
  const start = new Date(scheduledAt).getTime();
  return now >= start - INTERVIEW_JOIN_EARLY_MS && now <= start + INTERVIEW_ACTIVE_WINDOW_MS;
}

function isInterviewPast(scheduledAt: string, now: number) {
  const start = new Date(scheduledAt).getTime();
  return now > start + INTERVIEW_ACTIVE_WINDOW_MS;
}

function hasApplicationDeadlinePassed(deadline: string | undefined, now: number) {
  if (!deadline) return false;

  const parsed = new Date(deadline).getTime();
  if (Number.isNaN(parsed)) return false;

  return now > parsed;
}

const ACTIVE_INTERVIEW_STORAGE_KEY = 'ia-active-interview';

function useMyInterviews() {
  return useQuery({
    queryKey: ['interviews', 'mine'],
    queryFn: async () => {
      try {
        return await apiClient.get('/users/me/interviews');
      } catch (error: any) {
        const status = Number(error?.response?.status ?? 0);
        const message = extractApiErrorMessage(error).toLowerCase();
        if (status === 404 || message.includes('not found')) {
          return [];
        }
        throw error;
      }
    },
    staleTime: 60 * 1000,
  });
}

function normalizeInterviews(payload: any): any[] {
  const candidates = [
    payload,
    payload?.data,
    payload?.data?.data,
    payload?.items,
    payload?.results,
  ];

  const list = candidates.find(Array.isArray);
  return Array.isArray(list) ? list.filter(Boolean) : [];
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
};

function formatSelectedReschedule(value: string) {
  if (!value) return null;

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;

  return {
    date: formatInterviewDate(parsed),
    time: formatInterviewTime(parsed),
  };
}

function parseCandidateResponseNote(rawNote?: string) {
  const note = (rawNote || '').trim();
  if (!note) return { reason: '', preferredDate: '', preferredTime: '' };

  const lines = note
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const reasonLine = lines.find((line) => line.startsWith('Reason:'));
  const preferredDateLine = lines.find((line) => line.startsWith('Preferred date:'));
  const preferredTimeLine = lines.find((line) => line.startsWith('Preferred time:'));

  return {
    reason:
      reasonLine?.replace(/^Reason:\s*/, '') ||
      lines
        .filter(
          (line) =>
            !line.startsWith('Preferred date:') &&
            !line.startsWith('Preferred time:') &&
            !line.startsWith('Preferred ISO:')
        )
        .join('\n'),
    preferredDate: preferredDateLine?.replace(/^Preferred date:\s*/, '') || '',
    preferredTime: preferredTimeLine?.replace(/^Preferred time:\s*/, '') || '',
  };
}

export default function InterviewsPage() {
  const [currentTime, setCurrentTime] = useState(() => Date.now());
  const [responseTarget, setResponseTarget] = useState<any | null>(null);
  const [responseAction, setResponseAction] = useState<'ACCEPT' | 'DECLINE' | 'RESCHEDULE'>('ACCEPT');
  const [responseNote, setResponseNote] = useState('');
  const [responseProposedScheduledAt, setResponseProposedScheduledAt] = useState('');
  const [responseError, setResponseError] = useState('');

  const { data, isLoading, isError } = useMyInterviews();
  const { data: applicationsData, isLoading: isApplicationsLoading } = useMyApplications({ limit: 100 });
  const respondToInterview = useRespondToInterview();
  const completeInterview = useCompleteInterview();
  const selectedReschedulePreview = responseAction === 'RESCHEDULE' ? formatSelectedReschedule(responseProposedScheduledAt) : null;

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentTime(Date.now());
    }, 30 * 1000);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const markPendingInterviewComplete = async () => {
      const pendingInterviewId = window.sessionStorage.getItem(ACTIVE_INTERVIEW_STORAGE_KEY);
      if (!pendingInterviewId || completeInterview.isPending) return;

      try {
        await completeInterview.mutateAsync(pendingInterviewId);
      } finally {
        window.sessionStorage.removeItem(ACTIVE_INTERVIEW_STORAGE_KEY);
      }
    };

    const handleWindowFocus = () => {
      if (document.visibilityState === 'hidden') return;
      void markPendingInterviewComplete();
    };

    window.addEventListener('focus', handleWindowFocus);
    document.addEventListener('visibilitychange', handleWindowFocus);
    void markPendingInterviewComplete();

    return () => {
      window.removeEventListener('focus', handleWindowFocus);
      document.removeEventListener('visibilitychange', handleWindowFocus);
    };
  }, [completeInterview.isPending, completeInterview.mutateAsync]);

  const interviews = normalizeInterviews(data);
  const applications = Array.isArray(applicationsData)
    ? applicationsData
    : (applicationsData as any)?.data ?? [];
  const fallbackInterviews = applications.flatMap((application: any) =>
    Array.isArray(application?.interviews)
      ? application.interviews.map((iv: any) => ({
          ...iv,
          application: iv.application ?? application,
        }))
      : []
  );
  const finalInterviews = interviews.length > 0 ? interviews : fallbackInterviews;

  const now = new Date(currentTime);
  const upcoming = finalInterviews.filter(
    (iv: any) => iv?.scheduledAt && iv.status !== 'COMPLETED' && !isInterviewPast(iv.scheduledAt, currentTime)
  );
  const past = finalInterviews.filter(
    (iv: any) => iv?.scheduledAt && (iv.status === 'COMPLETED' || isInterviewPast(iv.scheduledAt, currentTime))
  );

  const openResponseModal = (iv: any, action: 'ACCEPT' | 'DECLINE' | 'RESCHEDULE') => {
    if (action === 'RESCHEDULE' && hasApplicationDeadlinePassed(iv?.application?.opportunity?.applicationDeadline, currentTime)) {
      setResponseError(RESCHEDULE_DEADLINE_ERROR);
      return;
    }

    setResponseTarget(iv);
    setResponseAction(action);
    setResponseNote('');
    setResponseProposedScheduledAt('');
    setResponseError('');
  };

  const closeResponseModal = () => {
    setResponseTarget(null);
    setResponseAction('ACCEPT');
    setResponseNote('');
    setResponseProposedScheduledAt('');
    setResponseError('');
  };

  const handleInterviewResponse = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!responseTarget) return;
    if (
      responseAction === 'RESCHEDULE' &&
      hasApplicationDeadlinePassed(responseTarget?.application?.opportunity?.applicationDeadline, Date.now())
    ) {
      setResponseError(RESCHEDULE_DEADLINE_ERROR);
      return;
    }

    await respondToInterview.mutateAsync({
      interviewId: responseTarget.id,
      action: responseAction,
      note: responseNote.trim() || undefined,
      proposedScheduledAt:
        responseAction === 'RESCHEDULE' && responseProposedScheduledAt
          ? parseLocalDateTimeToIso(responseProposedScheduledAt)
          : undefined,
    });

    closeResponseModal();
  };

  const handleStartInterview = (iv: any) => {
    if (!iv?.meetingUrl) return;

    window.sessionStorage.setItem(ACTIVE_INTERVIEW_STORAGE_KEY, iv.id);
    window.open(iv.meetingUrl, '_blank', 'noopener,noreferrer');
  };

  const InterviewCard = ({ iv }: { iv: any }) => {
    const date = new Date(iv.scheduledAt);
    const isPast = iv.status === 'COMPLETED' || isInterviewPast(iv.scheduledAt, currentTime);
    const isConfirmed = String(iv.status ?? '').toUpperCase() === 'CONFIRMED';
    const rescheduleDeadlinePassed = hasApplicationDeadlinePassed(iv.application?.opportunity?.applicationDeadline, currentTime);
    const canStart = isConfirmed && !!iv.meetingUrl && canJoinInterview(iv.scheduledAt, currentTime);
    const canRespond = !isPast && iv.status === 'SCHEDULED';
    const formattedDate = formatInterviewDate(date);
    const formattedTime = formatInterviewTime(date);
    const parsedCandidateNote = parseCandidateResponseNote(iv.candidateNotes);

    const statusClass =
      iv.status === 'CONFIRMED'
        ? 'bg-green-50 text-green-700'
        : iv.status === 'CANCELLED'
          ? 'bg-red-50 text-red-600'
          : iv.status === 'RESCHEDULED'
            ? 'bg-amber-50 text-amber-700'
            : isPast
              ? 'bg-surface-100 text-surface-500'
              : 'bg-purple-50 text-purple-700';

    return (
      <div className={cn('ia-card p-5', isPast && 'opacity-70')}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-navy-100 flex items-center justify-center text-navy-700 font-bold text-lg overflow-hidden shrink-0">
              {iv.application?.opportunity?.company?.logoUrl ? (
                <img src={iv.application.opportunity.company.logoUrl} alt="" className="w-full h-full object-cover" />
              ) : (
                iv.application?.opportunity?.company?.name?.[0] ?? '?'
              )}
            </div>
            <div>
              <div className="text-sm font-semibold text-navy-800">{iv.application?.opportunity?.title}</div>
              <div className="text-xs text-surface-500">{iv.application?.opportunity?.company?.name}</div>
            </div>
          </div>
          <div className={cn('text-xs font-medium px-2.5 py-1 rounded-full shrink-0', statusClass)}>
            {(iv.status ?? (isPast ? 'COMPLETED' : 'UPCOMING')).replace(/_/g, ' ')}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2 text-sm text-surface-600">
            <CalendarDays className="w-4 h-4 text-surface-400 shrink-0" />
            {formattedDate}
          </div>
          <div className="flex items-center gap-2 text-sm text-surface-600">
            <Clock className="w-4 h-4 text-surface-400 shrink-0" />
            {formattedTime}
          </div>
          <div className="flex items-center gap-2 text-sm text-surface-600">
            <Video className="w-4 h-4 text-surface-400 shrink-0" />
            {(iv.meetingUrl ? 'Online' : 'Offline')} - {INTERVIEW_TYPE_LABELS[iv.type] || iv.type} - Round {iv.round ?? 1}
          </div>
          {iv.location && (
            <div className="flex items-center gap-2 text-sm text-surface-600">
              <MapPin className="w-4 h-4 text-surface-400 shrink-0" />
              {iv.location}
            </div>
          )}
        </div>

        {(iv.instructions || iv.notes) && (
          <p className="mt-3 text-xs text-surface-500 bg-surface-50 rounded-lg p-3">{iv.instructions || iv.notes}</p>
        )}

        {iv.candidateNotes && (
          <div className="mt-3 rounded-lg border border-surface-200 p-3 text-xs text-surface-600">
            <div className="font-semibold text-surface-700">Your note</div>
            <div className="mt-1 whitespace-pre-line">{parsedCandidateNote.reason || iv.candidateNotes}</div>
            {(parsedCandidateNote.preferredDate || parsedCandidateNote.preferredTime) && (
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {parsedCandidateNote.preferredDate && (
                  <div className="rounded-md bg-surface-50 px-2 py-2">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-surface-500">Preferred Date</div>
                    <div className="mt-1 text-surface-700">{parsedCandidateNote.preferredDate}</div>
                  </div>
                )}
                {parsedCandidateNote.preferredTime && (
                  <div className="rounded-md bg-surface-50 px-2 py-2">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-surface-500">Preferred Time</div>
                    <div className="mt-1 text-surface-700">{parsedCandidateNote.preferredTime}</div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {iv.feedback && (
          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            <div className="font-semibold">Employer response</div>
            <div className="mt-1 whitespace-pre-line">{iv.feedback}</div>
          </div>
        )}

        {!isPast && canStart && (
          <div className="mt-4">
            <button
              type="button"
              onClick={() => handleStartInterview(iv)}
              disabled={completeInterview.isPending}
              className="btn-primary text-sm flex items-center justify-center gap-2 h-9 w-full"
            >
              <Video className="w-4 h-4" />
              {completeInterview.isPending ? 'Updating...' : 'Start Interview'}
            </button>
          </div>
        )}
        {!isPast && iv.meetingUrl && !canStart && (
          <div className="mt-4">
            <button
              disabled
              className="w-full h-9 rounded-lg border border-surface-200 text-sm font-semibold text-surface-400 bg-surface-50 cursor-not-allowed"
            >
              {isConfirmed ? 'Available 5 mins before start' : iv.status === 'RESCHEDULED' ? 'Waiting for employer approval' : 'Accept interview to enable join'}
            </button>
          </div>
        )}

        {canRespond && (
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            <button
              onClick={() => openResponseModal(iv, 'ACCEPT')}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-green-600 px-3 py-2 text-sm font-semibold text-white hover:bg-green-700"
            >
              <CheckCircle2 className="w-4 h-4" />
              Accept
            </button>
            <button
              onClick={() => openResponseModal(iv, 'DECLINE')}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
            >
              <XCircle className="w-4 h-4" />
              Decline
            </button>
            <button
              onClick={() => openResponseModal(iv, 'RESCHEDULE')}
              disabled={rescheduleDeadlinePassed}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-amber-200 px-3 py-2 text-sm font-semibold text-amber-700 hover:bg-amber-50"
            >
              <RefreshCw className="w-4 h-4" />
              Reschedule
            </button>
          </div>
        )}
        {canRespond && rescheduleDeadlinePassed && (
          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-3 text-xs font-medium text-red-700">
            {RESCHEDULE_DEADLINE_ERROR}
          </div>
        )}
      </div>
    );
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-navy-800">Interviews</h1>
        <p className="text-surface-500 mt-1">All your scheduled and past interviews</p>
      </div>

      {(isLoading || isApplicationsLoading) && (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="ia-card p-5 animate-pulse">
              <div className="flex gap-3 mb-4">
                <div className="w-12 h-12 rounded-xl bg-surface-100" />
                <div className="flex-1">
                  <div className="h-4 bg-surface-100 rounded w-1/2 mb-2" />
                  <div className="h-3 bg-surface-100 rounded w-1/3" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {isError && (
        <div className="ia-card p-8 text-center text-surface-400">
          Failed to load interviews. Please try again.
        </div>
      )}

      {!isLoading && !isApplicationsLoading && !isError && finalInterviews.length === 0 && (
        <div className="ia-card p-12 text-center">
          <div className="text-lg font-semibold text-navy-800 mb-2">No interviews yet</div>
          <p className="text-surface-500">Interviews will appear here once they are scheduled by employers.</p>
        </div>
      )}

      {!isLoading && upcoming.length > 0 && (
        <div className="mb-8">
          <h2 className="text-sm font-semibold text-surface-500 uppercase tracking-wider mb-3">Upcoming</h2>
          <div className="space-y-4">
            {upcoming.map((iv: any, i: number) => (
              <motion.div key={iv.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <InterviewCard iv={iv} />
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {!isLoading && past.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-surface-500 uppercase tracking-wider mb-3">Past</h2>
          <div className="space-y-4">
            {past.map((iv: any, i: number) => (
              <motion.div key={iv.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <InterviewCard iv={iv} />
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {responseTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl">
            <div className="border-b border-surface-100 px-6 py-4">
              <h2 className="text-lg font-bold text-navy-900">
                {responseAction === 'ACCEPT' ? 'Accept Interview' : responseAction === 'DECLINE' ? 'Decline Interview' : 'Request Reschedule'}
              </h2>
              <p className="mt-1 text-sm text-surface-500">
                {responseTarget.application?.opportunity?.title} - {responseTarget.application?.opportunity?.company?.name}
              </p>
            </div>

            <form onSubmit={handleInterviewResponse} className="space-y-4 px-6 py-5">
              {responseError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                  {responseError}
                </div>
              )}
              <div className="rounded-xl border border-surface-200 bg-surface-50 p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wide text-surface-400">Scheduled Date</div>
                    <div className="mt-1 text-sm font-semibold text-navy-800">
                      {formatInterviewDate(responseTarget.scheduledAt)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wide text-surface-400">Scheduled Time</div>
                    <div className="mt-1 text-sm font-semibold text-navy-800">
                      {formatInterviewTime(responseTarget.scheduledAt)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wide text-surface-400">Interview Type</div>
                    <div className="mt-1 text-sm font-semibold text-navy-800">
                      {(responseTarget.meetingUrl ? 'Online' : 'Offline')} - {INTERVIEW_TYPE_LABELS[responseTarget.type] || responseTarget.type}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wide text-surface-400">Round</div>
                    <div className="mt-1 text-sm font-semibold text-navy-800">Round {responseTarget.round ?? 1}</div>
                  </div>
                </div>

                {responseTarget.location && (
                  <div className="mt-3">
                    <div className="text-xs font-semibold uppercase tracking-wide text-surface-400">Location</div>
                    <div className="mt-1 text-sm text-surface-700">{responseTarget.location}</div>
                  </div>
                )}

                {responseTarget.instructions && (
                  <div className="mt-3">
                    <div className="text-xs font-semibold uppercase tracking-wide text-surface-400">Instructions</div>
                    <div className="mt-1 text-sm text-surface-700">{responseTarget.instructions}</div>
                  </div>
                )}
              </div>

              {(responseAction === 'DECLINE' || responseAction === 'RESCHEDULE') && (
                <div className="space-y-4">
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-medium text-navy-800">
                      {responseAction === 'RESCHEDULE' ? 'Reschedule note' : 'Decline note'}
                    </span>
                    <textarea
                      rows={3}
                      required
                      value={responseNote}
                      onChange={(e) => setResponseNote(e.target.value)}
                      placeholder={
                        responseAction === 'RESCHEDULE'
                          ? 'Share why you want to reschedule and your availability'
                          : 'Share why you are declining this interview'
                      }
                      className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-navy-400"
                    />
                  </label>

                  {responseAction === 'RESCHEDULE' && (
                    <div className="space-y-3">
                      <label className="block">
                        <span className="mb-1.5 block text-sm font-medium text-navy-800">Preferred new date and time</span>
                        <input
                          type="datetime-local"
                          required
                          value={responseProposedScheduledAt}
                          onChange={(e) => setResponseProposedScheduledAt(e.target.value)}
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
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button type="button" onClick={closeResponseModal} className="rounded-lg border border-surface-200 px-4 py-2 text-sm font-semibold text-surface-600 hover:bg-surface-50">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    respondToInterview.isPending ||
                    ((responseAction === 'DECLINE' || responseAction === 'RESCHEDULE') && !responseNote.trim()) ||
                    (responseAction === 'RESCHEDULE' && !responseProposedScheduledAt)
                  }
                  className="rounded-lg bg-crimson-500 px-4 py-2 text-sm font-semibold text-white hover:bg-crimson-600 disabled:opacity-60"
                >
                  {respondToInterview.isPending ? 'Submitting...' : responseAction === 'ACCEPT' ? 'Accept Interview' : responseAction === 'DECLINE' ? 'Send Decline' : 'Send Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
