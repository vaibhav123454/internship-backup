'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { AlertCircle, CalendarDays, CheckCircle2, Clock, MessageSquareText, Search, Users, Video, X, XCircle } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { extractApiErrorMessage } from '@/lib/api';
import { cn, formatInterviewDate, formatInterviewTime } from '@/lib/utils';
import { useReviewInterviewReschedule } from '@/hooks/use-applications';
import { useSearchParams } from 'next/navigation';
import { useSidebarCounts } from '@/hooks/use-analytics';
import { markSidebarBucketsSeen } from '@/lib/sidebar-seen';

function getEffectiveInterviewStatus(interview: any) {
  const rawStatus = String(interview?.status ?? '').toUpperCase();
  const scheduledAt = interview?.scheduledAt ? new Date(interview.scheduledAt) : null;
  const isPast = !!scheduledAt && !Number.isNaN(scheduledAt.getTime()) && scheduledAt.getTime() < Date.now();

  if (isPast && ['SCHEDULED', 'CONFIRMED'].includes(rawStatus)) {
    return 'COMPLETED';
  }

  return rawStatus || 'UNKNOWN';
}

function useMyInterviews() {
  return useQuery({
    queryKey: ['companies', 'me', 'interviews'],
    queryFn: async () => {
      try {
        return await apiClient.get('/companies/me/interviews');
      } catch (error: any) {
        const status = Number(error?.response?.status ?? 0);
        const message = extractApiErrorMessage(error).toLowerCase();
        if (status === 404 || (status === 403 && message.includes('no company associated')) || message.includes('no company found')) {
          return [];
        }
        throw error;
      }
    },
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });
}

function normalizeInterviews(payload: any): any[] {
  const seen = new Set<any>();
  const collected = new Map<string, any>();
  const isInterviewRecord = (value: any) =>
    !!value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    ('scheduledAt' in value || 'applicationId' in value || 'status' in value || 'meetingUrl' in value);

  function collect(value: any) {
    if (!value || typeof value !== 'object') return;
    if (seen.has(value)) return;
    seen.add(value);

    if (Array.isArray(value)) {
      value.forEach(collect);
      return;
    }

    if (isInterviewRecord(value)) {
      const key = String(value.id ?? value.applicationId ?? `${value.status}-${value.scheduledAt ?? collected.size}`);
      if (!collected.has(key)) {
        collected.set(key, value);
      }
    }

    Object.values(value).forEach(collect);
  }

  collect(payload);
  return Array.from(collected.values());
}

const STATUS_CONFIG: Record<string, { badge: string; label: string }> = {
  SCHEDULED: { badge: 'bg-blue-50 text-blue-700', label: 'Awaiting Response' },
  CONFIRMED: { badge: 'bg-green-50 text-green-700', label: 'Accepted' },
  RESCHEDULED: { badge: 'bg-amber-50 text-amber-700', label: 'Reschedule Requested' },
  CANCELLED: { badge: 'bg-red-50 text-red-700', label: 'Declined' },
  COMPLETED: { badge: 'bg-emerald-50 text-emerald-700', label: 'Completed' },
  NO_SHOW: { badge: 'bg-surface-100 text-surface-600', label: 'No Show' },
};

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

function getStatusMeta(status: string | undefined) {
  if (!status) return { badge: 'bg-surface-100 text-surface-700', label: 'Unknown' };
  return STATUS_CONFIG[status] ?? {
    badge: 'bg-surface-100 text-surface-700',
    label: status.replace(/_/g, ' '),
  };
}

function parseCandidateResponseNote(rawNote: string) {
  const lines = rawNote
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const reasonLine = lines.find((line) => line.startsWith('Reason:'));
  const preferredDateLine = lines.find((line) => line.startsWith('Preferred date:'));
  const preferredTimeLine = lines.find((line) => line.startsWith('Preferred time:'));
  const preferredIsoLine = lines.find((line) => line.startsWith('Preferred ISO:'));

  const note =
    reasonLine?.replace(/^Reason:\s*/, '') ||
    lines
      .filter(
        (line) =>
          !line.startsWith('Preferred date:') &&
          !line.startsWith('Preferred time:') &&
          !line.startsWith('Preferred ISO:')
      )
      .join('\n');

  return {
    note,
    preferredDate: preferredDateLine?.replace(/^Preferred date:\s*/, '') || '',
    preferredTime: preferredTimeLine?.replace(/^Preferred time:\s*/, '') || '',
    preferredIso: preferredIsoLine?.replace(/^Preferred ISO:\s*/, '') || '',
  };
}

function formatPreferredRescheduleSlot(preferredIso?: string) {
  if (!preferredIso) return null;

  const parsed = new Date(preferredIso);
  if (Number.isNaN(parsed.getTime())) return null;

  return {
    date: formatInterviewDate(parsed),
    time: formatInterviewTime(parsed),
  };
}

function InterviewCard({
  interview,
  onJoin,
}: {
  interview: any;
  onJoin: (interview: any) => void;
}) {
  const candidate = interview.application?.candidate;
  const candidateName = `${candidate?.firstName ?? ''} ${candidate?.lastName ?? ''}`.trim() || 'Candidate';
  const title = interview.application?.opportunity?.title ?? 'Interview';
  const interviewType = INTERVIEW_TYPE_LABELS[interview.type] ?? interview.type ?? 'Interview';
  const scheduledAt = interview.scheduledAt ? new Date(interview.scheduledAt) : null;
  const effectiveStatus = getEffectiveInterviewStatus(interview);
  const dateLabel = scheduledAt
    ? formatInterviewDate(scheduledAt)
    : '-';
  const timeLabel = scheduledAt
    ? formatInterviewTime(scheduledAt)
    : '-';
  const status = getStatusMeta(effectiveStatus);
  const responseNote = interview.candidateNotes || interview.notes || interview.feedback || '';
  const parsedResponse = responseNote ? parseCandidateResponseNote(responseNote) : null;
  const canJoin = !!interview.meetingUrl && effectiveStatus === 'CONFIRMED';
  const showPendingReview = effectiveStatus === 'RESCHEDULED';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="ia-card p-5"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-navy-700 text-sm font-bold text-white">
              {candidateName.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-base font-bold text-navy-900">{candidateName}</div>
              <div className="mt-0.5 text-sm text-surface-600">{title}</div>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-surface-200 bg-surface-50 px-3 py-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-surface-400">Date</div>
              <div className="mt-1 text-sm font-semibold text-navy-800">{dateLabel}</div>
            </div>
            <div className="rounded-xl border border-surface-200 bg-surface-50 px-3 py-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-surface-400">Time</div>
              <div className="mt-1 text-sm font-semibold text-navy-800">{timeLabel}</div>
            </div>
            <div className="rounded-xl border border-surface-200 bg-surface-50 px-3 py-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-surface-400">Interview Type</div>
              <div className="mt-1 text-sm font-semibold text-navy-800">
                {(interview.meetingUrl ? 'Online' : 'Offline')} - {interviewType}
              </div>
            </div>
            <div className="rounded-xl border border-surface-200 bg-surface-50 px-3 py-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-surface-400">Round</div>
              <div className="mt-1 text-sm font-semibold text-navy-800">Round {interview.round ?? 1}</div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <div className={cn('inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold', status.badge)}>
              {status.label}
            </div>
            {interview.status && effectiveStatus !== interview.status && (
              <div className="inline-flex items-center gap-2 rounded-full bg-surface-100 px-3 py-1 text-xs font-medium text-surface-700">
                Recorded: {String(interview.status).replace(/_/g, ' ')}
              </div>
            )}
          </div>

          {interview.instructions && (
            <div className="mt-4 rounded-xl border border-surface-200 px-4 py-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-surface-400">Instructions</div>
              <div className="mt-1 text-sm text-surface-700">{interview.instructions}</div>
            </div>
          )}

          {responseNote && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-amber-700">
                <MessageSquareText className="h-3.5 w-3.5" />
                Candidate Note
              </div>
              <div className="mt-1 whitespace-pre-line text-sm text-amber-900">
                {parsedResponse?.note || responseNote}
              </div>
              {(parsedResponse?.preferredDate || parsedResponse?.preferredTime) && (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {parsedResponse.preferredDate && (
                    <div className="rounded-lg border border-amber-200 bg-white/70 px-3 py-2">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">Preferred Date</div>
                      <div className="mt-1 text-sm font-semibold text-amber-950">{parsedResponse.preferredDate}</div>
                    </div>
                  )}
                  {parsedResponse.preferredTime && (
                    <div className="rounded-lg border border-amber-200 bg-white/70 px-3 py-2">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">Preferred Time</div>
                      <div className="mt-1 text-sm font-semibold text-amber-950">{parsedResponse.preferredTime}</div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex shrink-0 flex-col gap-2 lg:w-36">
          {showPendingReview && (
            <>
              <button
                type="button"
                onClick={() => onJoin({ ...interview, __reviewAction: 'ACCEPT' })}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-green-600 px-3 py-2 text-sm font-semibold text-white hover:bg-green-700"
              >
                <CheckCircle2 className="h-4 w-4" />
                Accept
              </button>
              <button
                type="button"
                onClick={() => onJoin({ ...interview, __reviewAction: 'DECLINE' })}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
              >
                <XCircle className="h-4 w-4" />
                Decline
              </button>
            </>
          )}
          {showPendingReview && !canJoin && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-center text-xs font-semibold text-amber-800">
              Join Meeting will appear after you accept this request.
            </div>
          )}
          {canJoin && (
            <button
              type="button"
              onClick={() => onJoin(interview)}
              className="btn-primary flex items-center justify-center gap-2 text-sm"
            >
              <Video className="h-4 w-4" />
              Join
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

export default function EmployerInterviewsPage() {
  const searchParams = useSearchParams();
  const initialStatusFilter = searchParams.get('status') ?? 'ALL';
  const scopeFilter = (searchParams.get('scope') ?? 'ALL').toUpperCase();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);
  const [reviewTarget, setReviewTarget] = useState<any | null>(null);
  const [reviewAction, setReviewAction] = useState<'ACCEPT' | 'DECLINE'>('ACCEPT');
  const [declineReason, setDeclineReason] = useState('');
  const { data: response, isLoading, isError } = useMyInterviews();
  const reviewReschedule = useReviewInterviewReschedule();
  const sidebarCounts = useSidebarCounts('employer');
  useEffect(() => {
    setStatusFilter(initialStatusFilter);
  }, [initialStatusFilter]);

  useEffect(() => {
    if (!sidebarCounts.readiness?.employer?.interviews) return;

    const bucketTotals = sidebarCounts.employer.interviewStatusCounts ?? {};
    const activeBuckets = statusFilter === 'ALL' ? Object.keys(bucketTotals) : [statusFilter];
    markSidebarBucketsSeen('employer', '/employer/interviews', bucketTotals, activeBuckets);
  }, [sidebarCounts, statusFilter]);

  const interviews = normalizeInterviews(response).sort((a: any, b: any) => {
    const aTime = a?.scheduledAt ? new Date(a.scheduledAt).getTime() : 0;
    const bTime = b?.scheduledAt ? new Date(b.scheduledAt).getTime() : 0;
    return aTime - bTime;
  });

  const filteredInterviews = useMemo(() => {
    return interviews.filter((item: any) => {
      const effectiveStatus = getEffectiveInterviewStatus(item);
      const candidate = item?.application?.candidate;
      const title = item?.application?.opportunity?.title ?? '';
      const candidateName = `${candidate?.firstName ?? ''} ${candidate?.lastName ?? ''}`.trim();
      const searchableText = [
        candidateName,
        title,
        effectiveStatus,
        item?.type,
        item?.candidateNotes,
        item?.instructions,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      const matchesSearch = !searchQuery.trim() || searchableText.includes(searchQuery.trim().toLowerCase());
      const matchesStatus = statusFilter === 'ALL' || effectiveStatus === statusFilter;
      const matchesScope =
        scopeFilter === 'ALL'
          ? true
          : scopeFilter === 'TODAY'
            ? item?.scheduledAt?.slice(0, 10) === new Date().toISOString().slice(0, 10)
            : scopeFilter === 'NOTES'
              ? Boolean(item?.candidateNotes || item?.notes || item?.feedback)
              : true;
      return matchesSearch && matchesStatus && matchesScope;
    });
  }, [interviews, searchQuery, statusFilter, scopeFilter]);

  const totalCount = interviews.length;
  const filteredCount = filteredInterviews.length;
  const todayKey = new Date().toISOString().slice(0, 10);
  const todayCount = interviews.filter((item: any) => item?.scheduledAt?.slice(0, 10) === todayKey).length;
  const completedCount = interviews.filter((item: any) => getEffectiveInterviewStatus(item) === 'COMPLETED').length;
  const acceptedCount = interviews.filter((item: any) => getEffectiveInterviewStatus(item) === 'CONFIRMED').length;
  const awaitingCount = interviews.filter((item: any) => getEffectiveInterviewStatus(item) === 'SCHEDULED').length;
  const rescheduleCount = interviews.filter((item: any) => getEffectiveInterviewStatus(item) === 'RESCHEDULED').length;
  const declinedCount = interviews.filter((item: any) => getEffectiveInterviewStatus(item) === 'CANCELLED').length;
  const noteCount = interviews.filter((item: any) => !!(item?.candidateNotes || item?.notes || item?.feedback)).length;

  const sections = [
    { title: 'Completed Interviews', items: filteredInterviews.filter((item: any) => getEffectiveInterviewStatus(item) === 'COMPLETED') },
    { title: 'Accepted By Candidates', items: filteredInterviews.filter((item: any) => getEffectiveInterviewStatus(item) === 'CONFIRMED') },
    { title: 'Awaiting Candidate Response', items: filteredInterviews.filter((item: any) => getEffectiveInterviewStatus(item) === 'SCHEDULED') },
    { title: 'Reschedule Requests', items: filteredInterviews.filter((item: any) => getEffectiveInterviewStatus(item) === 'RESCHEDULED') },
    { title: 'Declined By Candidates', items: filteredInterviews.filter((item: any) => getEffectiveInterviewStatus(item) === 'CANCELLED') },
    { title: 'Other Status Records', items: filteredInterviews.filter((item: any) => !['COMPLETED', 'SCHEDULED', 'CONFIRMED', 'RESCHEDULED', 'CANCELLED'].includes(getEffectiveInterviewStatus(item))) },
  ].filter((section) => section.items.length > 0);
  const hasActiveFilter = statusFilter !== 'ALL' || !!searchQuery.trim();

  const handleJoin = (interview: any) => {
    if (interview?.__reviewAction) {
      setReviewTarget(interview);
      setReviewAction(interview.__reviewAction);
      setDeclineReason('');
      return;
    }

    window.open(interview.meetingUrl ?? 'https://meet.google.com/new', '_blank', 'noopener');
  };

  const closeReviewModal = () => {
    setReviewTarget(null);
    setReviewAction('ACCEPT');
    setDeclineReason('');
  };

  const handleReviewSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!reviewTarget) return;

    await reviewReschedule.mutateAsync({
      interviewId: reviewTarget.id,
      action: reviewAction,
      reason: reviewAction === 'DECLINE' ? declineReason.trim() || undefined : undefined,
    });

    closeReviewModal();
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-1/4 animate-pulse rounded bg-surface-100" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {[1, 2, 3, 4, 5].map((item) => (
            <div key={item} className="ia-stat-card h-20 animate-pulse bg-surface-50" />
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="ia-card p-8 text-center text-surface-400">
        Failed to load interviews. Please try again.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-navy-900">Interviews</h1>
        <p className="mt-0.5 text-sm text-surface-500">All employer interview records, candidate status, and notes</p>
      </div>

      <div className="grid gap-3 lg:grid-cols-[1fr_220px]">
        <label className="flex items-center gap-2 rounded-2xl border border-surface-200 bg-white px-4 py-3">
          <Search className="h-4 w-4 text-surface-400" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search candidate, role, note, status"
            className="w-full bg-transparent text-sm text-navy-900 outline-none placeholder:text-surface-400"
          />
        </label>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-2xl border border-surface-200 bg-white px-4 py-3 text-sm font-medium text-navy-900 outline-none"
        >
          <option value="ALL">All Status</option>
          <option value="CONFIRMED">Accepted</option>
          <option value="SCHEDULED">Awaiting</option>
          <option value="RESCHEDULED">Reschedule</option>
          <option value="CANCELLED">Declined</option>
          <option value="COMPLETED">Completed</option>
          <option value="NO_SHOW">No Show</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-7">
        {[
          { label: 'Total', value: totalCount, icon: Users, color: 'text-navy-700', bg: 'bg-navy-50', href: '/employer/interviews' },
          { label: 'Today', value: todayCount, icon: CalendarDays, color: 'text-blue-600', bg: 'bg-blue-50', href: '/employer/interviews?scope=TODAY' },
          { label: 'Completed', value: completedCount, icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50', href: '/employer/interviews?status=COMPLETED' },
          { label: 'Accepted', value: acceptedCount, icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50', href: '/employer/interviews?status=CONFIRMED' },
          { label: 'Awaiting', value: awaitingCount, icon: Clock, color: 'text-indigo-600', bg: 'bg-indigo-50', href: '/employer/interviews?status=SCHEDULED' },
          { label: 'Reschedule', value: rescheduleCount, icon: AlertCircle, color: 'text-amber-600', bg: 'bg-amber-50', href: '/employer/interviews?status=RESCHEDULED' },
          { label: 'Notes', value: noteCount, icon: MessageSquareText, color: 'text-rose-600', bg: 'bg-rose-50', href: '/employer/interviews?scope=NOTES' },
        ].map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <Link href={stat.href} className="ia-stat-card block transition-transform hover:-translate-y-0.5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="ia-stat-value">{stat.value}</div>
                  <div className="mt-1 ia-stat-label">{stat.label}</div>
                </div>
                <div className={cn('flex h-10 w-10 items-center justify-center rounded-xl', stat.bg)}>
                  <stat.icon className={cn('h-5 w-5', stat.color)} />
                </div>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>

      {totalCount === 0 ? (
        <div className="ia-card p-12 text-center">
          <div className="text-lg font-semibold text-navy-800">No interviews found</div>
          <p className="mt-2 text-sm text-surface-500">Schedule an interview from employer applications and it will appear here.</p>
        </div>
      ) : filteredCount === 0 ? (
        <div className="ia-card p-12 text-center">
          <div className="text-lg font-semibold text-navy-800">No matching interviews found</div>
          <p className="mt-2 text-sm text-surface-500">Try a different candidate name, role, note, or status filter.</p>
        </div>
      ) : hasActiveFilter ? (
        <div>
          <div className="mb-3 flex items-center gap-2">
            <h2 className="section-title">Filtered Records</h2>
            <span className="rounded-full bg-surface-100 px-2.5 py-1 text-xs font-semibold text-surface-600">
              {filteredCount}
            </span>
          </div>
          <div className="space-y-4">
            {filteredInterviews.map((interview: any) => (
              <InterviewCard
                key={`filtered-${interview.id ?? `${interview.status}-${interview.scheduledAt}`}`}
                interview={interview}
                onJoin={handleJoin}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {sections.map((section) => (
            <div key={section.title}>
              <div className="mb-3 flex items-center gap-2">
                <h2 className="section-title">{section.title}</h2>
                <span className="rounded-full bg-surface-100 px-2.5 py-1 text-xs font-semibold text-surface-600">
                  {section.items.length}
                </span>
              </div>
              <div className="space-y-4">
                {section.items.map((interview: any) => (
                  <InterviewCard
                    key={interview.id ?? `${interview.status}-${interview.scheduledAt}`}
                    interview={interview}
                    onJoin={handleJoin}
                  />
                ))}
              </div>
            </div>
          ))}

          {declinedCount > 0 && (
            <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
              <div className="flex items-center gap-2 font-semibold">
                <XCircle className="h-4 w-4" />
                Declined interviews are included above with candidate notes where available.
              </div>
            </div>
          )}
        </div>
      )}

      {reviewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-surface-100 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-navy-900">
                  {reviewAction === 'ACCEPT' ? 'Accept Reschedule Request' : 'Decline Reschedule Request'}
                </h2>
                <p className="mt-1 text-sm text-surface-500">
                  {reviewTarget.application?.candidate?.firstName} {reviewTarget.application?.candidate?.lastName} - {reviewTarget.application?.opportunity?.title}
                </p>
              </div>
              <button
                type="button"
                onClick={closeReviewModal}
                className="rounded-lg p-1 text-surface-400 transition-colors hover:bg-surface-100 hover:text-surface-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleReviewSubmit} className="space-y-4 px-6 py-5">
              {(() => {
                const parsed = parseCandidateResponseNote(reviewTarget.candidateNotes || '');
                const preferredSlot = formatPreferredRescheduleSlot(parsed.preferredIso);
                return (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">Candidate Reason</div>
                    <div className="mt-1 text-sm text-amber-950">{parsed.note || '-'}</div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <div className="rounded-lg border border-amber-200 bg-white/70 px-3 py-2">
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">Preferred Date</div>
                        <div className="mt-1 text-sm font-semibold text-amber-950">
                          {preferredSlot?.date || parsed.preferredDate || '-'}
                        </div>
                      </div>
                      <div className="rounded-lg border border-amber-200 bg-white/70 px-3 py-2">
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">Preferred Time</div>
                        <div className="mt-1 text-sm font-semibold text-amber-950">
                          {preferredSlot?.time || parsed.preferredTime || '-'}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {reviewAction === 'DECLINE' && (
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-navy-800">Decline reason</span>
                  <textarea
                    rows={3}
                    required
                    value={declineReason}
                    onChange={(e) => setDeclineReason(e.target.value)}
                    placeholder="Add the reason that should be shown to the candidate"
                    className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-navy-400"
                  />
                </label>
              )}

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={closeReviewModal}
                  className="rounded-lg border border-surface-200 px-4 py-2 text-sm font-semibold text-surface-600 hover:bg-surface-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reviewReschedule.isPending || (reviewAction === 'DECLINE' && !declineReason.trim())}
                  className={cn(
                    'rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-60',
                    reviewAction === 'ACCEPT' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'
                  )}
                >
                  {reviewReschedule.isPending ? 'Submitting...' : reviewAction === 'ACCEPT' ? 'Accept Request' : 'Decline Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
