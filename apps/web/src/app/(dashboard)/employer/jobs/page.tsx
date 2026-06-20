'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { BriefcaseBusiness, Plus, Search, Users, Clock, TrendingUp, Loader2, Building2, PencilLine, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDeleteOpportunity, useMyCompanyOpportunities } from '@/hooks/use-opportunities';
import { hasMissingCompanyError, useMyCompany } from '@/hooks/use-companies';
import { getOpportunityEditLockReason, isOpportunityEditLocked } from '@/lib/opportunity-edit-window';

const STATUS_CONFIG: Record<string, { cls: string; label: string }> = {
  ACTIVE: { cls: 'bg-green-50 text-green-700', label: 'Active' },
  DRAFT: { cls: 'bg-surface-100 text-surface-500', label: 'Draft' },
  PAUSED: { cls: 'bg-amber-50 text-amber-600', label: 'Paused' },
  CLOSED: { cls: 'bg-surface-100 text-surface-500', label: 'Closed' },
  EXPIRED: { cls: 'bg-red-50 text-red-600', label: 'Expired' },
  PENDING_APPROVAL: { cls: 'bg-blue-50 text-blue-600', label: 'Pending Approval' },
  PENDING: { cls: 'bg-blue-50 text-blue-600', label: 'Pending' },
  REJECTED: { cls: 'bg-red-50 text-red-600', label: 'Rejected' },
};

export default function EmployerJobsPage() {
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') ?? '');
  const [currentTimeMs, setCurrentTimeMs] = useState(() => Date.now());

  const { isError: isCompanyError, error: companyError } = useMyCompany();
  const { data, isLoading, isError } = useMyCompanyOpportunities({
    search: search || undefined,
    status: statusFilter || undefined,
    limit: 50,
  });
  const deleteOpportunity = useDeleteOpportunity();
  const jobs: any[] = Array.isArray(data) ? data : (data as any)?.data ?? [];
  const noCompanyFound = isCompanyError && hasMissingCompanyError(companyError);

  const activeCount = jobs.filter((job) => job.status === 'ACTIVE').length;
  const totalApps = jobs.reduce((sum, job) => sum + (job.applicationCount ?? 0), 0);
  const totalViews = jobs.reduce((sum, job) => sum + (job.viewCount ?? 0), 0);
  const statCards = [
    { label: 'Active Jobs', value: activeCount.toString(), icon: BriefcaseBusiness, color: 'text-blue-600', bg: 'bg-blue-50', href: '/employer/jobs?status=ACTIVE' },
    { label: 'Total Applications', value: totalApps.toLocaleString('en-IN'), icon: Users, color: 'text-purple-600', bg: 'bg-purple-50', href: '/employer/applications' },
    { label: 'Total Views', value: totalViews.toLocaleString('en-IN'), icon: TrendingUp, color: 'text-green-600', bg: 'bg-green-50', href: '/employer/jobs' },
    { label: 'Total Roles', value: jobs.length.toString(), icon: TrendingUp, color: 'text-amber-500', bg: 'bg-amber-50', href: '/employer/jobs' },
  ];

  useEffect(() => {
    setSearch(searchParams.get('search') ?? '');
    setStatusFilter(searchParams.get('status') ?? '');
  }, [searchParams]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setCurrentTimeMs(Date.now());
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, []);

  if (noCompanyFound) {
    return (
      <div className="ia-card max-w-2xl p-8">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-50 text-navy-700">
          <Building2 className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-navy-900">Create your company profile first</h1>
        <p className="mt-2 text-sm text-surface-500">
          Job postings are attached to your company. Add your company details once, then you can publish roles from here.
        </p>
        <div className="mt-6">
          <Link href="/employer/company" className="btn-primary inline-flex items-center gap-2 text-sm">
            <Building2 className="h-4 w-4" />
            Go to Company Profile
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-navy-900">Job Postings</h1>
          <p className="mt-0.5 text-sm text-surface-500">{activeCount} active roles</p>
        </div>
        <Link href="/employer/jobs/new" className="btn-primary flex items-center gap-2 text-sm">
          <Plus className="h-4 w-4" /> Post a Job
        </Link>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {statCards.map((stat, index) => (
          <Link key={stat.label} href={stat.href} className="block">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.06 }}
              className="ia-stat-card cursor-pointer transition-transform hover:-translate-y-0.5"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="ia-stat-value">{stat.value}</div>
                  <div className="ia-stat-label mt-1">{stat.label}</div>
                </div>
                <div className={cn('flex h-10 w-10 items-center justify-center rounded-xl', stat.bg)}>
                  <stat.icon className={cn('h-5 w-5', stat.color)} />
                </div>
              </div>
            </motion.div>
          </Link>
        ))}
      </div>

      <div className="ia-card">
        <div className="flex flex-wrap items-center gap-3 border-b border-surface-100 p-4">
          <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded-lg border border-surface-200 bg-surface-50 px-3 py-2">
            <Search className="h-4 w-4 text-surface-400" />
            <input
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-surface-400"
              placeholder="Search jobs..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="rounded-lg border border-surface-200 bg-white px-3 py-2 text-sm outline-none"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Status</option>
            {Object.keys(STATUS_CONFIG).map((status) => (
              <option key={status} value={status}>
                {STATUS_CONFIG[status].label}
              </option>
            ))}
          </select>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-surface-400" />
          </div>
        ) : isError ? (
          <div className="py-10 text-center text-sm text-surface-400">Failed to load jobs</div>
        ) : jobs.length === 0 ? (
          <div className="py-16 text-center">
            <BriefcaseBusiness className="mx-auto mb-3 h-10 w-10 text-surface-200" />
            <p className="text-sm text-surface-500">
              No jobs found.{' '}
              <Link href="/employer/jobs/new" className="font-semibold text-crimson-500">
                Post your first job ->
              </Link>
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-surface-100">
                  {['Job Title', 'Type', 'Applications', 'Views', 'Deadline', 'Status', 'Actions'].map((heading) => (
                    <th key={heading} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-surface-500">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-50">
                {jobs.map((job: any) => {
                  const deleteRequest = job.metadata?.deleteRequest ?? null;
                  const isDeletePending = deleteRequest?.status === 'PENDING';
                  const isDeleteDeclined = deleteRequest?.status === 'DECLINED';
                  const isEditLocked = isOpportunityEditLocked(job, currentTimeMs);
                  const editLockReason = getOpportunityEditLockReason(job, currentTimeMs);
                  const deadlineMs = job.applicationDeadline ? new Date(job.applicationDeadline).getTime() : null;
                  const isDeadlineExpired = typeof deadlineMs === 'number' && !Number.isNaN(deadlineMs) && deadlineMs < currentTimeMs;

                  return (
                    <tr key={job.id} className="transition-colors hover:bg-surface-50">
                      <td className="px-4 py-3 text-sm font-semibold text-navy-800">{job.title}</td>
                      <td className="px-4 py-3">
                        <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-medium', job.type === 'INTERNSHIP' ? 'bg-blue-50 text-blue-700' : 'bg-purple-50 text-purple-700')}>
                          {job.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-navy-800">
                        <Link
                          href={`/employer/applications?opportunityId=${job.id}`}
                          className="inline-flex rounded-md px-1 py-0.5 text-crimson-600 transition-colors hover:bg-crimson-50 hover:text-crimson-700"
                        >
                          {job.applicationCount ?? 0}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-sm text-surface-600">{job.viewCount ?? 0}</td>
                      <td className={cn('px-4 py-3 text-sm', isDeadlineExpired ? 'text-red-600' : 'text-surface-500')}>
                        {job.applicationDeadline ? (
                          <span className="flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {new Date(job.applicationDeadline).toLocaleDateString()}
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-medium', (STATUS_CONFIG[job.status] ?? STATUS_CONFIG.DRAFT).cls)}>
                            {(STATUS_CONFIG[job.status] ?? STATUS_CONFIG.DRAFT).label}
                          </span>
                          {isDeletePending && (
                            <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                              Delete Approval Pending
                            </span>
                          )}
                          {isDeleteDeclined && (
                            <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-600">
                              Delete Request Declined
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          {isEditLocked ? (
                            <span
                              className="inline-flex cursor-not-allowed rounded-lg p-1.5 opacity-40"
                              title={editLockReason}
                              aria-label={editLockReason}
                            >
                              <PencilLine className="h-4 w-4 text-surface-500" />
                            </span>
                          ) : (
                            <Link href={`/employer/jobs/${job.slug}/edit`} className="inline-flex rounded-lg p-1.5 transition-colors hover:bg-surface-100" title="Edit job">
                              <PencilLine className="h-4 w-4 text-surface-500" />
                            </Link>
                          )}
                          <button
                            type="button"
                            disabled={isDeletePending || deleteOpportunity.isPending}
                            onClick={() => {
                              const confirmed = window.confirm('This will send a delete request to admin. The job will be removed only after admin approval.');
                              if (!confirmed) return;
                              deleteOpportunity.mutate(job.id);
                            }}
                            className="inline-flex rounded-lg p-1.5 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                            title={isDeletePending ? 'Delete request already pending' : 'Request delete approval'}
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
