'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { ExternalLink, X } from 'lucide-react';
import { cn, APPLICATION_STATUS_COLORS, timeAgo } from '@/lib/utils';
import { useMyApplications, useWithdrawApplication } from '@/hooks/use-applications';
import { useSidebarCounts } from '@/hooks/use-analytics';
import { markSidebarBucketsSeen } from '@/lib/sidebar-seen';

const STATUS_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'APPLIED', label: 'Applied' },
  { value: 'UNDER_REVIEW', label: 'Under Review' },
  { value: 'INTERVIEW_SCHEDULED', label: 'Interview Scheduled' },
  { value: 'SHORTLISTED', label: 'Shortlisted' },
  { value: 'ON_HOLD', label: 'On Hold' },
  { value: 'OFFER_EXTENDED', label: 'Offer Received' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'WITHDRAWN', label: 'Withdrawn' },
];

const STATUS_LABELS: Record<string, string> = {
  APPLIED: 'Applied',
  UNDER_REVIEW: 'Under Review',
  SHORTLISTED: 'Shortlisted',
  ON_HOLD: 'On Hold',
  INTERVIEW_SCHEDULED: 'Interview Scheduled',
  OFFER_EXTENDED: 'Offer Received',
  OFFER_ACCEPTED: 'Offer Accepted',
  REJECTED: 'Rejected',
  WITHDRAWN: 'Withdrawn',
};

function getApplicationDisplayStatus(application: any) {
  if (application?.status === 'INTERVIEW_SCHEDULED' || application?.status === 'INTERVIEW_COMPLETED') {
    return 'SHORTLISTED';
  }

  return application?.status;
}

export default function ApplicationsPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading, isError } = useMyApplications({ page, status: statusFilter || undefined });
  const withdraw = useWithdrawApplication();
  const sidebarCounts = useSidebarCounts('candidate');

  const applications: any[] = (data as any)?.data ?? [];
  const meta: any = (data as any)?.meta ?? {};

  useEffect(() => {
    if (!sidebarCounts.readiness?.candidate?.applications) return;

    const bucketTotals = sidebarCounts.candidate.applicationStatusCounts ?? {};
    const activeBuckets = statusFilter ? [statusFilter] : Object.keys(bucketTotals);
    markSidebarBucketsSeen('candidate', '/candidate/applications', bucketTotals, activeBuckets);
  }, [sidebarCounts, statusFilter]);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-navy-800">My Applications</h1>
        <p className="text-surface-500 mt-1">Track your job and internship applications</p>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-6">
        {STATUS_OPTIONS.map((s) => (
          <button
            key={s.value}
            onClick={() => { setStatusFilter(s.value); setPage(1); }}
            className={cn(
              'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
              statusFilter === s.value
                ? 'bg-crimson-500 text-white'
                : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
            )}
          >
            {s.label}
          </button>
        ))}
      </div>

      {isLoading && (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="ia-card p-4 animate-pulse">
              <div className="h-4 bg-surface-100 rounded w-1/3 mb-2" />
              <div className="h-3 bg-surface-100 rounded w-1/4" />
            </div>
          ))}
        </div>
      )}

      {isError && (
        <div className="ia-card p-8 text-center text-surface-400">
          Failed to load applications. Please try again.
        </div>
      )}

      {!isLoading && !isError && applications.length === 0 && (
        <div className="ia-card p-12 text-center">
          <div className="text-lg font-semibold text-navy-800 mb-3">Application Tracker</div>
          <h3 className="text-lg font-semibold text-navy-800 mb-2">No applications yet</h3>
          <p className="text-surface-500 mb-4">Start applying to internships and jobs to track them here.</p>
          <Link href="/opportunities" className="btn-primary inline-flex items-center gap-2 px-6 py-2.5">
            Browse Opportunities
          </Link>
        </div>
      )}

      <div className="space-y-3">
        {applications.map((app: any, i: number) => {
          const rejectionNote = app.history?.find((entry: any) => entry.toStatus === 'REJECTED')?.note;
          const offerLetter = Array.isArray(app.offerLetters) ? app.offerLetters[0] : null;
          const offerLink = offerLetter?.candidateToken ? `/offer/${offerLetter.candidateToken}` : null;
          const onboardingRecord = offerLetter?.onboarding;
          const onboardingVisible = Boolean(onboardingRecord?.metadata?.candidateVisible);
          const latestInterview = Array.isArray(app.interviews) ? app.interviews[0] : null;
          const displayStatus = getApplicationDisplayStatus(app);

          return (
            <motion.div
              key={app.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="ia-card p-4"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-navy-100 text-navy-700 font-bold text-lg shrink-0 overflow-hidden">
                  {app.opportunity?.company?.logoUrl ? (
                    <img src={app.opportunity.company.logoUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    (app.opportunity?.company?.name?.[0] ?? '?')
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-navy-800 truncate">{app.opportunity?.title}</div>
                  <div className="text-xs text-surface-500 mt-0.5">
                    {app.opportunity?.company?.name}
                    {app.opportunity?.workMode && <span className="ml-2 text-surface-400">&middot; {app.opportunity.workMode}</span>}
                  </div>
                  <div className="text-xs text-surface-400 mt-1">Applied {timeAgo(app.createdAt)}</div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className={cn(
                    'text-xs font-medium px-2.5 py-1 rounded-full',
                    APPLICATION_STATUS_COLORS[displayStatus] || 'bg-surface-100 text-surface-600',
                  )}>
                    {STATUS_LABELS[displayStatus] || displayStatus}
                  </span>

                  {latestInterview && (
                    <span className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700">
                      {latestInterview.status === 'COMPLETED' ? 'Interview Completed' : 'Interview Scheduled'}
                    </span>
                  )}

                  {offerLink && ['OFFER_EXTENDED', 'OFFER_ACCEPTED'].includes(app.status) && (
                    <Link
                      href={offerLink}
                      className="inline-flex items-center gap-1 rounded-lg border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-medium text-green-700 hover:bg-green-100 transition-colors"
                    >
                      Review Offer
                    </Link>
                  )}

                  {onboardingVisible && (
                    <Link
                      href="/candidate/onboarding"
                      className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100 transition-colors"
                    >
                      View Onboarding
                    </Link>
                  )}

                  {app.opportunity?.slug && (
                    <Link
                      href={`/opportunities/${app.opportunity.slug}`}
                      className="text-surface-400 hover:text-navy-700 transition-colors"
                      title="View opportunity"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Link>
                  )}

                  {!['OFFER_EXTENDED', 'OFFER_ACCEPTED', 'REJECTED', 'WITHDRAWN'].includes(app.status) && (
                    <button
                      onClick={() => withdraw.mutate(app.id)}
                      disabled={withdraw.isPending}
                      className="text-surface-300 hover:text-red-500 transition-colors"
                      title="Withdraw application"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {app.status === 'REJECTED' && rejectionNote && (
                <div className="mt-4 rounded-lg border border-red-100 bg-red-50 px-3 py-3 text-sm text-red-700">
                  <span className="font-semibold">Employer note:</span> {rejectionNote}
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {meta.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-4 py-2 rounded-lg bg-surface-100 text-surface-600 text-sm disabled:opacity-40 hover:bg-surface-200 transition-colors"
          >
            Previous
          </button>
          <span className="text-sm text-surface-500">Page {page} of {meta.totalPages}</span>
          <button
            onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
            disabled={page === meta.totalPages}
            className="px-4 py-2 rounded-lg bg-surface-100 text-surface-600 text-sm disabled:opacity-40 hover:bg-surface-200 transition-colors"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
