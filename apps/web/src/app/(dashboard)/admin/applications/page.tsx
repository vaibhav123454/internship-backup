'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Send, Search, Filter, MoreHorizontal, TrendingUp, CheckCircle2,
  Clock, Eye, UserX, Loader2, X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { AdminPagination } from '@/components/admin/admin-pagination';
import { useSidebarCounts } from '@/hooks/use-analytics';
import { markSidebarBucketsSeen } from '@/lib/sidebar-seen';

const PAGE_SIZE = 20;
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://internship.interviewaxis.com';

type AppStatus =
  | 'APPLIED' | 'UNDER_REVIEW' | 'SHORTLISTED' | 'ASSESSMENT_PENDING'
  | 'INTERVIEW_SCHEDULED' | 'OFFER_EXTENDED' | 'OFFER_ACCEPTED'
  | 'HIRED' | 'REJECTED' | 'WITHDRAWN' | 'ON_HOLD';

const STATUS_CONFIG: Record<string, { cls: string }> = {
  APPLIED: { cls: 'bg-blue-50 text-blue-700' },
  UNDER_REVIEW: { cls: 'bg-amber-50 text-amber-700' },
  SHORTLISTED: { cls: 'bg-purple-50 text-purple-700' },
  ASSESSMENT_PENDING: { cls: 'bg-indigo-50 text-indigo-700' },
  INTERVIEW_SCHEDULED: { cls: 'bg-indigo-50 text-indigo-700' },
  OFFER_EXTENDED: { cls: 'bg-green-50 text-green-700' },
  OFFER_ACCEPTED: { cls: 'bg-emerald-50 text-emerald-700' },
  HIRED: { cls: 'bg-teal-50 text-teal-700' },
  REJECTED: { cls: 'bg-red-50 text-red-600' },
  WITHDRAWN: { cls: 'bg-surface-100 text-surface-500' },
  ON_HOLD: { cls: 'bg-yellow-50 text-yellow-700' },
};

const STATUS_TRANSITIONS: { label: string; next: AppStatus }[] = [
  { label: 'Mark Under Review', next: 'UNDER_REVIEW' },
  { label: 'Shortlist', next: 'SHORTLISTED' },
  { label: 'Schedule Interview', next: 'INTERVIEW_SCHEDULED' },
  { label: 'Extend Offer', next: 'OFFER_EXTENDED' },
  { label: 'Put On Hold', next: 'ON_HOLD' },
  { label: 'Reject', next: 'REJECTED' },
];

function ActionMenu({ app, onStatusChange }: {
  app: any;
  onStatusChange: (id: string, status: AppStatus) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const available = STATUS_TRANSITIONS.filter((t) => t.next !== app.status);

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((v) => !v)} className="p-1.5 rounded-lg hover:bg-surface-100 transition-colors">
        <MoreHorizontal className="w-4 h-4 text-surface-400" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -4 }}
            transition={{ duration: 0.1 }}
            className="absolute right-0 top-full mt-1 z-20 w-52 bg-white border border-surface-200 rounded-xl shadow-lg py-1"
          >
            <div className="px-3 py-1.5 text-[10px] font-bold text-surface-400 uppercase tracking-wider">Change Status</div>
            {available.map((t) => (
              <button
                key={t.next}
                onClick={() => { onStatusChange(app.id, t.next); setOpen(false); }}
                className={cn(
                  'w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-surface-50 transition-colors',
                  t.next === 'REJECTED' ? 'text-red-600 hover:bg-red-50' : 'text-navy-800',
                )}
              >
                {t.next === 'REJECTED' ? <UserX className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5 text-surface-400" />}
                {t.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function FilterPanel({ open, statusFilter, onStatus, onClose }: {
  open: boolean;
  statusFilter: string;
  onStatus: (v: string) => void;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="absolute right-0 top-full mt-1 z-30 bg-white border border-surface-200 rounded-xl shadow-lg p-4 w-56"
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-bold text-surface-600 uppercase tracking-wider">Filter</span>
        <button onClick={onClose}><X className="w-3.5 h-3.5 text-surface-400" /></button>
      </div>
      <div>
        <label className="text-xs font-medium text-surface-500 mb-1 block">Status</label>
        <select value={statusFilter} onChange={(e) => onStatus(e.target.value)}
          className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 bg-white outline-none">
          <option value="">All</option>
          <option value="APPLIED">Applied</option>
          <option value="UNDER_REVIEW">Under Review</option>
          <option value="SHORTLISTED">Shortlisted</option>
          <option value="INTERVIEW_SCHEDULED">Interview Scheduled</option>
          <option value="OFFER_EXTENDED">Offer Extended</option>
          <option value="REJECTED">Rejected</option>
          <option value="WITHDRAWN">Withdrawn</option>
          <option value="ON_HOLD">On Hold</option>
        </select>
      </div>
      <button onClick={() => { onStatus(''); onClose(); }} className="mt-2 w-full text-xs text-surface-500 hover:text-navy-700 py-1">
        Clear
      </button>
    </motion.div>
  );
}

function getCandidateResumeShareLink(app: any) {
  const shareCode = String(app?.candidateProfile?.primaryResume?.shareCode ?? '').trim();
  if (!shareCode) return '';
  return `${APP_URL.replace(/\/$/, '')}/r/${shareCode}`;
}

export default function AdminApplicationsPage() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState<any>(null);
  const [page, setPage] = useState(1);
  const filterRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const sidebarCounts = useSidebarCounts('admin');

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter]);

  const { data: res, isLoading } = useQuery({
    queryKey: ['admin-applications', debouncedSearch, statusFilter, page],
    queryFn: () =>
      api.get('/admin/applications', {
        params: {
          page,
          limit: PAGE_SIZE,
          search: debouncedSearch || undefined,
          status: statusFilter || undefined,
        },
      }),
  });

  const { data: statsRes } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: () => api.get('/admin/stats'),
  });

  const applications: any[] = res?.data ?? [];
  const total = res?.meta?.total ?? 0;
  const totalPages = Math.max(1, res?.meta?.totalPages ?? 1);
  const stats = statsRes?.data ?? statsRes ?? {};

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/admin/applications/${id}/status`, { status }),
    onSuccess: (_, { status }) => {
      queryClient.invalidateQueries({ queryKey: ['admin-applications'] });
      toast.success(`Application: ${status.replace(/_/g, ' ').toLowerCase()}`);
    },
    onError: (err: any) => toast.error(err?.response?.data?.message ?? 'Action failed'),
  });

  const offersCount = applications.filter((a) => a.status === 'OFFER_EXTENDED' || a.status === 'OFFER_ACCEPTED').length;
  const pendingCount = applications.filter((a) => a.status === 'APPLIED' || a.status === 'UNDER_REVIEW').length;

  useEffect(() => {
    if (!sidebarCounts.readiness?.admin?.stats) return;

    const bucketTotals = stats?.applicationStatusCounts ?? {};
    const activeBuckets = statusFilter ? [statusFilter] : Object.keys(bucketTotals);
    markSidebarBucketsSeen('admin', '/admin/applications', bucketTotals, activeBuckets);
  }, [sidebarCounts.readiness?.admin?.stats, stats, statusFilter]);

  return (
    <>
      <AnimatePresence>
        {selectedCandidate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onClick={() => setSelectedCandidate(null)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-bold text-navy-900">
                    {`${selectedCandidate.candidate?.firstName ?? ''} ${selectedCandidate.candidate?.lastName ?? ''}`.trim() || 'Candidate'}
                  </h3>
                  <div className="text-sm text-surface-500">
                    {selectedCandidate.candidateProfile?.headline ?? 'Candidate Profile'}
                  </div>
                </div>
                <button onClick={() => setSelectedCandidate(null)} className="rounded-lg p-1.5 hover:bg-surface-100">
                  <X className="h-4 w-4 text-surface-400" />
                </button>
              </div>

              <div className="space-y-3">
                {selectedCandidate.candidateProfile?.currentLocation && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-surface-600">Location</span>
                    <span className="font-medium text-navy-800">{selectedCandidate.candidateProfile.currentLocation}</span>
                  </div>
                )}
                {selectedCandidate.candidateProfile?.primaryResume?.shareCode && (
                  <div className="rounded-xl border border-surface-200 bg-surface-50 p-3">
                    <div className="mb-1 text-sm font-semibold text-navy-900">Resume Link</div>
                    <a
                      href={getCandidateResumeShareLink(selectedCandidate)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="break-all text-xs text-crimson-600 hover:underline"
                    >
                      {getCandidateResumeShareLink(selectedCandidate)}
                    </a>
                  </div>
                )}
                {selectedCandidate.candidateProfile?.primaryResume?.pdfUrl && (
                  <div className="pt-1">
                    <a
                      href={selectedCandidate.candidateProfile.primaryResume.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary inline-flex items-center gap-1.5 py-1.5 text-sm"
                    >
                      <Eye className="h-3.5 w-3.5" /> View Resume
                    </a>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-navy-900">Applications</h1>
          <p className="text-sm text-surface-500 mt-0.5">Platform-wide application management</p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Applications', href: '/admin/applications', value: stats.totalApplications?.toLocaleString('en-IN') ?? '—', icon: Send, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Active Opportunities', href: '/admin/opportunities', value: stats.activeOpportunities?.toLocaleString('en-IN') ?? '—', icon: TrendingUp, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Offers Extended', href: '/admin/applications', value: offersCount.toString(), icon: CheckCircle2, color: 'text-purple-600', bg: 'bg-purple-50' },
          { label: 'Pending Review', href: '/admin/applications', value: pendingCount.toString(), icon: Clock, color: 'text-amber-500', bg: 'bg-amber-50' },
        ].map((s, i) => (
          <Link key={s.label} href={s.href} className="block">
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="ia-stat-card cursor-pointer transition-transform hover:-translate-y-0.5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="ia-stat-value">{s.value}</div>
                  <div className="ia-stat-label mt-1">{s.label}</div>
                </div>
                <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', s.bg)}>
                  <s.icon className={cn('w-5 h-5', s.color)} />
                </div>
              </div>
            </motion.div>
          </Link>
        ))}
      </div>

      <div className="ia-card">
        <div className="flex items-center gap-3 p-4 border-b border-surface-100">
          <div className="flex items-center gap-2 flex-1 bg-surface-50 border border-surface-200 rounded-lg px-3 py-2">
            <Search className="w-4 h-4 text-surface-400" />
            <input
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-surface-400"
              placeholder="Search by job or company..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div ref={filterRef} className="relative">
            <button
              onClick={() => setFilterOpen((v) => !v)}
              className={cn(
                'p-2 rounded-lg border transition-colors flex items-center gap-1',
                statusFilter ? 'border-navy-600 bg-navy-50 text-navy-700' : 'border-surface-200 hover:bg-surface-50 text-surface-500',
              )}
            >
              <Filter className="w-4 h-4" />
              {statusFilter && <span className="text-xs font-semibold">Filtered</span>}
            </button>
            <AnimatePresence>
              <FilterPanel
                open={filterOpen}
                statusFilter={statusFilter}
                onStatus={setStatusFilter}
                onClose={() => setFilterOpen(false)}
              />
            </AnimatePresence>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-surface-100">
                {['Candidate', 'Job', 'Company', 'AI Score', 'Status', 'Applied', 'Actions'].map((h) => (
                  <th key={h} className="text-left text-xs font-semibold text-surface-500 uppercase tracking-wider px-4 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-50">
              {isLoading ? (
                <tr><td colSpan={7} className="px-4 py-10 text-center"><Loader2 className="w-6 h-6 animate-spin text-navy-600 mx-auto" /></td></tr>
              ) : applications.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-sm text-surface-400">No applications found</td></tr>
              ) : applications.map((app) => {
                const name = app.candidate
                  ? `${app.candidate.firstName ?? ''} ${app.candidate.lastName ?? ''}`.trim() || 'Unknown'
                  : 'Unknown';
                return (
                  <tr key={app.id} className="hover:bg-surface-50 transition-colors">
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => setSelectedCandidate(app)}
                        className="flex items-center gap-3 rounded-lg text-left transition-colors hover:text-crimson-600"
                      >
                        <div className="w-7 h-7 rounded-full bg-navy-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
                          {name.slice(0, 2).toUpperCase()}
                        </div>
                        <span className="text-sm font-medium text-navy-800">{name}</span>
                      </button>
                    </td>
                    <td className="px-4 py-3 text-sm text-surface-700">{app.opportunity?.title ?? '—'}</td>
                    <td className="px-4 py-3 text-sm text-surface-600">{app.opportunity?.company?.name ?? '—'}</td>
                    <td className="px-4 py-3">
                      {app.aiScore != null ? (
                        <span className={cn('text-xs font-bold px-2 py-0.5 rounded-full',
                          app.aiScore >= 90 ? 'bg-green-50 text-green-700'
                          : app.aiScore >= 80 ? 'bg-blue-50 text-blue-700'
                          : 'bg-surface-100 text-surface-600',
                        )}>
                          {app.aiScore}%
                        </span>
                      ) : <span className="text-xs text-surface-400">—</span>}
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn('text-xs font-medium px-2.5 py-0.5 rounded-full', STATUS_CONFIG[app.status]?.cls || 'bg-surface-100 text-surface-600')}>
                        {app.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-surface-500">{app.createdAt?.slice(0, 10)}</td>
                    <td className="px-4 py-3">
                      <ActionMenu
                        app={app}
                        onStatusChange={(id, status) => updateStatus.mutate({ id, status })}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <AdminPagination
          page={page}
          totalPages={totalPages}
          totalRecords={total}
          pageSize={PAGE_SIZE}
          currentCount={applications.length}
          itemLabel="applications"
          onPrevious={() => setPage((current) => Math.max(1, current - 1))}
          onNext={() => setPage((current) => Math.min(totalPages, current + 1))}
        />
      </div>
    </>
  );
}
