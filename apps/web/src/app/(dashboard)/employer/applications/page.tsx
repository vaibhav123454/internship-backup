'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useSearchParams } from 'next/navigation';
import { Users, Search, CheckCircle2, Clock, XCircle, Loader2, CalendarPlus2, Eye, PauseCircle, FileText } from 'lucide-react';
import { cn, parseLocalDateTimeToIso } from '@/lib/utils';
import {
  useCompanyApplications,
  useMarkResumeViewed,
  useScheduleInterview,
  useUpdateApplicationStatus,
} from '@/hooks/use-applications';
import { useSidebarCounts } from '@/hooks/use-analytics';
import { markSidebarBucketsSeen } from '@/lib/sidebar-seen';

const STATUS_CONFIG: Record<string, string> = {
  APPLIED: 'bg-blue-50 text-blue-700',
  UNDER_REVIEW: 'bg-amber-50 text-amber-700',
  SHORTLISTED: 'bg-purple-50 text-purple-700',
  INTERVIEW_SCHEDULED: 'bg-indigo-50 text-indigo-700',
  ON_HOLD: 'bg-orange-50 text-orange-700',
  OFFER_EXTENDED: 'bg-green-50 text-green-700',
  OFFER_ACCEPTED: 'bg-emerald-50 text-emerald-700',
  REJECTED: 'bg-red-50 text-red-600',
  WITHDRAWN: 'bg-surface-100 text-surface-500',
};

const INTERVIEW_MODES = [
  { value: 'ONLINE', label: 'Online Interview' },
  { value: 'OFFLINE', label: 'Offline Interview' },
];

const ROUND_TYPES = [
  { value: 'HR', label: 'HR Round' },
  { value: 'TECHNICAL', label: 'Technical' },
  { value: 'PANEL', label: 'Panel Round' },
  { value: 'CASE_STUDY', label: 'Case Study' },
  { value: 'GROUP_DISCUSSION', label: 'Group Discussion' },
  { value: 'PHONE_SCREEN', label: 'Phone Screen' },
];

const DEFAULT_FORM = {
  applicationId: '',
  scheduledAt: '',
  interviewMode: 'ONLINE',
  type: 'HR',
  round: 1,
  location: '',
  meetingLink: '',
  notes: '',
};

function getApplicationDisplayStatus(application: any) {
  if (application?.status === 'INTERVIEW_SCHEDULED' || application?.status === 'INTERVIEW_COMPLETED') {
    return 'SHORTLISTED';
  }

  return application?.status;
}

export default function EmployerApplicationsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const opportunityId = searchParams.get('opportunityId') ?? undefined;
  const initialStatusFilter = searchParams.get('status') ?? 'ALL';
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);
  const [instituteFilter, setInstituteFilter] = useState('ALL');
  const [scheduleForm, setScheduleForm] = useState(DEFAULT_FORM);
  const [scheduleTarget, setScheduleTarget] = useState<any | null>(null);
  const [rejectTarget, setRejectTarget] = useState<any | null>(null);
  const [rejectNote, setRejectNote] = useState('');

  useEffect(() => {
    setStatusFilter(initialStatusFilter);
  }, [initialStatusFilter]);

  const { data, isLoading, isError } = useCompanyApplications({
    limit: 100,
    instituteId: instituteFilter !== 'ALL' ? instituteFilter : undefined,
    opportunityId,
  });
  const updateStatus = useUpdateApplicationStatus();
  const markResumeViewed = useMarkResumeViewed();
  const scheduleInterview = useScheduleInterview();
  const sidebarCounts = useSidebarCounts('employer');

  const allApplications: any[] = Array.isArray(data) ? data : (data as any)?.data ?? [];
  const instituteOptions = useMemo(() => {
    const map = new Map<string, string>();
    allApplications.forEach((application) => {
      const instituteId = String(application?.candidate?.institute?.id ?? '').trim();
      const instituteName = String(application?.candidate?.institute?.name ?? '').trim();
      if (instituteId && instituteName) {
        map.set(instituteId, instituteName);
      }
    });
    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [allApplications]);

  const filtered = useMemo(() => {
    return allApplications.filter((a) => {
      const name = `${a.candidate?.firstName ?? ''} ${a.candidate?.lastName ?? ''}`.toLowerCase();
      const role = a.opportunity?.title?.toLowerCase() ?? '';
      const matchSearch = !search || name.includes(search.toLowerCase()) || role.includes(search.toLowerCase());
      const matchStatus = statusFilter === 'ALL' || getApplicationDisplayStatus(a) === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [allApplications, search, statusFilter]);

  const shortlisted = allApplications.filter((a) => getApplicationDisplayStatus(a) === 'SHORTLISTED').length;
  const interviews = allApplications.filter((a) => Array.isArray(a.interviews) && a.interviews.length > 0).length;
  const rejected = allApplications.filter((a) => a.status === 'REJECTED').length;
  const onHold = allApplications.filter((a) => a.status === 'ON_HOLD').length;
  const focusedOpportunityTitle =
    opportunityId
      ? allApplications.find((application) => application?.opportunity?.id === opportunityId)?.opportunity?.title ?? 'Selected Job'
      : '';

  useEffect(() => {
    if (!sidebarCounts.readiness?.employer?.applications) return;

    const bucketTotals = sidebarCounts.employer.applicationStatusCounts ?? {};
    const activeBuckets = statusFilter === 'ALL' ? Object.keys(bucketTotals) : [statusFilter];
    markSidebarBucketsSeen('employer', '/employer/applications', bucketTotals, activeBuckets);
  }, [sidebarCounts, statusFilter]);

  const openScheduleModal = (app: any) => {
    setScheduleTarget(app);
    setScheduleForm({
      ...DEFAULT_FORM,
      applicationId: app.id,
    });
  };

  const closeScheduleModal = () => {
    setScheduleTarget(null);
    setScheduleForm(DEFAULT_FORM);
  };

  const openRejectModal = (app: any) => {
    setRejectTarget(app);
    setRejectNote('');
  };

  const closeRejectModal = () => {
    setRejectTarget(null);
    setRejectNote('');
  };

  const handleSchedule = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await scheduleInterview.mutateAsync({
      applicationId: scheduleForm.applicationId,
      scheduledAt: parseLocalDateTimeToIso(scheduleForm.scheduledAt),
      type: scheduleForm.type,
      round: Number(scheduleForm.round) || 1,
      notes: scheduleForm.notes,
      meetingLink: scheduleForm.interviewMode === 'ONLINE' ? scheduleForm.meetingLink : undefined,
      location: scheduleForm.interviewMode === 'OFFLINE' ? scheduleForm.location : undefined,
    });
    closeScheduleModal();
  };

  const handleReject = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!rejectTarget) return;
    await updateStatus.mutateAsync({
      id: rejectTarget.id,
      status: 'REJECTED',
      feedback: rejectNote.trim(),
    });
    closeRejectModal();
  };

  const isBusy = updateStatus.isPending || scheduleInterview.isPending;

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-navy-900">Applications</h1>
          <p className="text-sm text-surface-500 mt-0.5">
            {opportunityId
              ? `${allApplications.length} applicants for ${focusedOpportunityTitle}`
              : `${allApplications.length} total applicants across all roles`}
          </p>
        </div>
        {opportunityId && (
          <Link href="/employer/applications" className="btn-secondary text-sm">
            View All Applications
          </Link>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        {[
          { label: 'Total', value: allApplications.length.toString(), icon: Users, color: 'text-blue-600', bg: 'bg-blue-50', href: '/employer/applications' },
          { label: 'Shortlisted', value: shortlisted.toString(), icon: CheckCircle2, color: 'text-purple-600', bg: 'bg-purple-50', href: '/employer/applications?status=SHORTLISTED' },
          { label: 'Interviews', value: interviews.toString(), icon: Clock, color: 'text-green-600', bg: 'bg-green-50', href: '/employer/interviews' },
          { label: 'On Hold', value: onHold.toString(), icon: PauseCircle, color: 'text-orange-600', bg: 'bg-orange-50', href: '/employer/applications?status=ON_HOLD' },
          { label: 'Rejected', value: rejected.toString(), icon: XCircle, color: 'text-red-500', bg: 'bg-red-50', href: '/employer/applications?status=REJECTED' },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
            <Link href={s.href} className="ia-stat-card block transition-transform hover:-translate-y-0.5">
              <div className="flex items-start justify-between">
                <div><div className="ia-stat-value">{s.value}</div><div className="ia-stat-label mt-1">{s.label}</div></div>
                <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', s.bg)}><s.icon className={cn('w-5 h-5', s.color)} /></div>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>

      <div className="ia-card">
        <div className="flex items-center gap-3 p-4 border-b border-surface-100 flex-wrap">
          <div className="flex items-center gap-2 flex-1 min-w-[200px] bg-surface-50 border border-surface-200 rounded-lg px-3 py-2">
            <Search className="w-4 h-4 text-surface-400" />
            <input className="flex-1 bg-transparent text-sm outline-none placeholder:text-surface-400" placeholder="Search applicants..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select
            className="text-sm border border-surface-200 rounded-lg px-3 py-2 bg-white outline-none"
            value={statusFilter}
            onChange={(e) => {
              const nextStatus = e.target.value;
              setStatusFilter(nextStatus);
              router.push(nextStatus === 'ALL' ? '/employer/applications' : `/employer/applications?status=${encodeURIComponent(nextStatus)}`);
            }}
          >
            <option value="ALL">All Status</option>
            {Object.keys(STATUS_CONFIG).map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
          <select
            className="text-sm border border-surface-200 rounded-lg px-3 py-2 bg-white outline-none"
            value={instituteFilter}
            onChange={(e) => setInstituteFilter(e.target.value)}
          >
            <option value="ALL">All Institutes</option>
            {instituteOptions.map((institute) => (
              <option key={institute.id} value={institute.id}>
                {institute.name}
              </option>
            ))}
          </select>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-surface-400" />
          </div>
        ) : isError ? (
          <div className="py-10 text-center text-sm text-surface-400">Failed to load applications</div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center">
            <Users className="w-10 h-10 text-surface-200 mx-auto mb-3" />
            <p className="text-sm text-surface-500">No applications yet</p>
          </div>
        ) : (
          <div className="divide-y divide-surface-50">
            {filtered.map((app: any, i: number) => {
              const firstName = app.candidate?.firstName ?? '';
              const lastName = app.candidate?.lastName ?? '';
              const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || '?';
              const instituteName = app.candidate?.institute?.name ?? '';
              const instituteEmail = app.candidate?.user?.email ?? '';
              const displayStatus = getApplicationDisplayStatus(app);
              const latestInterview = Array.isArray(app.interviews) ? app.interviews[0] : null;
              const candidateResume = app.resume ?? app.candidate?.resumes?.[0] ?? null;
              const candidateResumeUrl = candidateResume?.pdfUrl ?? null;
              const hasInterviewScheduled = Boolean(
                latestInterview && ['SCHEDULED', 'CONFIRMED', 'RESCHEDULED', 'COMPLETED'].includes(latestInterview.status)
              );
              const isShortlisted = displayStatus === 'SHORTLISTED';
              const canShowReview = !['UNDER_REVIEW', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'REJECTED', 'WITHDRAWN', 'OFFER_ACCEPTED', 'ON_HOLD'].includes(app.status);
              const canShowShortlist = !['SHORTLISTED', 'INTERVIEW_SCHEDULED', 'REJECTED', 'WITHDRAWN', 'OFFER_ACCEPTED'].includes(app.status);
              const canShowHold = !['ON_HOLD', 'INTERVIEW_SCHEDULED', 'REJECTED', 'WITHDRAWN', 'OFFER_ACCEPTED'].includes(app.status);
              const canShowSchedule = isShortlisted && !hasInterviewScheduled;
              const canShowReject = !isShortlisted && app.status !== 'REJECTED' && app.status !== 'WITHDRAWN' && app.status !== 'OFFER_ACCEPTED';

              return (
                <motion.div key={app.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }} className="flex items-center gap-4 p-4 hover:bg-surface-50 transition-colors">
                  <div className="w-9 h-9 rounded-full bg-navy-700 text-white text-xs font-bold flex items-center justify-center shrink-0">{initials}</div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-navy-800">{firstName} {lastName}</div>
                    <div className="text-xs text-surface-500">
                      {instituteName ? `${instituteName} - ` : ''}
                      {instituteEmail ? `${instituteEmail} - ` : ''}
                      {app.opportunity?.title ?? ''}
                    </div>
                  </div>
                  <span className={cn('text-xs font-medium px-2.5 py-0.5 rounded-full', STATUS_CONFIG[displayStatus] ?? 'bg-surface-100 text-surface-600')}>
                    {displayStatus.replace(/_/g, ' ')}
                  </span>
                  {hasInterviewScheduled && (
                    <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                      {latestInterview?.status === 'COMPLETED' ? 'Interview Completed' : 'Interview Scheduled'}
                    </span>
                  )}
                  <span className="text-xs text-surface-400">{new Date(app.createdAt).toLocaleDateString()}</span>
                  <div className="flex items-center gap-2 flex-wrap justify-end">
                    {candidateResumeUrl && (
                      <Link
                        href={candidateResumeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          void markResumeViewed.mutateAsync(app.id).catch(() => null);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        View Resume
                      </Link>
                    )}
                    {canShowReview && (
                      <button
                        onClick={() => updateStatus.mutate({ id: app.id, status: 'UNDER_REVIEW' })}
                        disabled={isBusy}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-surface-200 px-3 py-2 text-xs font-semibold text-surface-600 hover:bg-surface-100 disabled:opacity-60"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Review
                      </button>
                    )}
                    {canShowShortlist && (
                      <button
                        onClick={() => updateStatus.mutate({ id: app.id, status: 'SHORTLISTED' })}
                        disabled={isBusy}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-purple-200 px-3 py-2 text-xs font-semibold text-purple-700 hover:bg-purple-50 disabled:opacity-60"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Shortlist
                      </button>
                    )}
                    {canShowHold && (
                      <button
                        onClick={() => updateStatus.mutate({ id: app.id, status: 'ON_HOLD' })}
                        disabled={isBusy}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-orange-200 px-3 py-2 text-xs font-semibold text-orange-700 hover:bg-orange-50 disabled:opacity-60"
                      >
                        <PauseCircle className="w-3.5 h-3.5" />
                        Hold
                      </button>
                    )}
                    {canShowSchedule && (
                      <button
                        onClick={() => openScheduleModal(app)}
                        disabled={isBusy}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-navy-800 px-3 py-2 text-xs font-semibold text-white hover:bg-navy-700 disabled:opacity-60"
                      >
                        <CalendarPlus2 className="w-3.5 h-3.5" />
                        Interview
                      </button>
                    )}
                    {canShowReject && (
                      <button
                        onClick={() => openRejectModal(app)}
                        disabled={isBusy}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {scheduleTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white shadow-2xl">
            <div className="border-b border-surface-100 px-6 py-4">
              <h2 className="text-lg font-bold text-navy-900">Schedule Interview</h2>
              <p className="mt-1 text-sm text-surface-500">
                {scheduleTarget.candidate?.firstName} {scheduleTarget.candidate?.lastName} - {scheduleTarget.opportunity?.title}
              </p>
            </div>

            <form onSubmit={handleSchedule} className="space-y-4 px-6 py-5">
              <div className="grid gap-4 md:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-navy-800">Date & time</span>
                  <input
                    type="datetime-local"
                    required
                    value={scheduleForm.scheduledAt}
                    onChange={(e) => setScheduleForm((prev) => ({ ...prev, scheduledAt: e.target.value }))}
                    className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-navy-400"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-navy-800">Interview mode</span>
                  <select
                    value={scheduleForm.interviewMode}
                    onChange={(e) => setScheduleForm((prev) => ({ ...prev, interviewMode: e.target.value }))}
                    className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-navy-400"
                  >
                    {INTERVIEW_MODES.map((type) => (
                      <option key={type.value} value={type.value}>{type.label}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-navy-800">Round type</span>
                  <select
                    value={scheduleForm.type}
                    onChange={(e) => setScheduleForm((prev) => ({ ...prev, type: e.target.value }))}
                    className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-navy-400"
                  >
                    {ROUND_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>{type.label}</option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-navy-800">Round number</span>
                  <input
                    type="number"
                    min={1}
                    value={scheduleForm.round}
                    onChange={(e) => setScheduleForm((prev) => ({ ...prev, round: Number(e.target.value) || 1 }))}
                    className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-navy-400"
                  />
                </label>
              </div>

              {scheduleForm.interviewMode === 'ONLINE' ? (
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-navy-800">Meeting link</span>
                  <input
                    type="url"
                    required
                    value={scheduleForm.meetingLink}
                    onChange={(e) => setScheduleForm((prev) => ({ ...prev, meetingLink: e.target.value }))}
                    placeholder="https://meet.google.com/..."
                    className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-navy-400"
                  />
                </label>
              ) : (
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-navy-800">Location</span>
                  <input
                    type="text"
                    required
                    value={scheduleForm.location}
                    onChange={(e) => setScheduleForm((prev) => ({ ...prev, location: e.target.value }))}
                    placeholder="Office address or interview venue"
                    className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-navy-400"
                  />
                </label>
              )}

              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-navy-800">Instructions</span>
                <textarea
                  rows={4}
                  value={scheduleForm.notes}
                  onChange={(e) => setScheduleForm((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder="Share round details, documents to carry, or interview prep notes"
                  className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-navy-400"
                />
              </label>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button type="button" onClick={closeScheduleModal} className="rounded-lg border border-surface-200 px-4 py-2 text-sm font-semibold text-surface-600 hover:bg-surface-50">
                  Cancel
                </button>
                <button type="submit" disabled={scheduleInterview.isPending} className="rounded-lg bg-crimson-500 px-4 py-2 text-sm font-semibold text-white hover:bg-crimson-600 disabled:opacity-60">
                  {scheduleInterview.isPending ? 'Scheduling...' : 'Schedule Interview'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl">
            <div className="border-b border-surface-100 px-6 py-4">
              <h2 className="text-lg font-bold text-navy-900">Reject Application</h2>
              <p className="mt-1 text-sm text-surface-500">
                {rejectTarget.candidate?.firstName} {rejectTarget.candidate?.lastName} - {rejectTarget.opportunity?.title}
              </p>
            </div>

            <form onSubmit={handleReject} className="space-y-4 px-6 py-5">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-navy-800">Rejection note</span>
                <textarea
                  rows={5}
                  required
                  value={rejectNote}
                  onChange={(e) => setRejectNote(e.target.value)}
                  placeholder="Share a clear rejection reason for the candidate"
                  className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-navy-400"
                />
              </label>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button type="button" onClick={closeRejectModal} className="rounded-lg border border-surface-200 px-4 py-2 text-sm font-semibold text-surface-600 hover:bg-surface-50">
                  Cancel
                </button>
                <button type="submit" disabled={updateStatus.isPending} className="rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-60">
                  {updateStatus.isPending ? 'Rejecting...' : 'Reject Candidate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
