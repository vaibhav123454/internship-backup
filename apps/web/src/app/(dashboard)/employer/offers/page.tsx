'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { FileText, Plus, Search, Clock, CheckCircle2, XCircle, Send, Eye, Award, ChevronRight, Loader2, RefreshCw, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { apiClient, extractApiErrorMessage } from '@/lib/api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; icon: any }> = {
  DRAFT:          { label: 'Draft',           color: 'text-surface-600', bg: 'bg-surface-100',  icon: FileText },
  PENDING_REVIEW: { label: 'Pending Review',  color: 'text-amber-700',   bg: 'bg-amber-50',     icon: Clock },
  APPROVED:       { label: 'Approved',        color: 'text-blue-700',    bg: 'bg-blue-50',      icon: CheckCircle2 },
  SENT:           { label: 'Sent',            color: 'text-indigo-700',  bg: 'bg-indigo-50',    icon: Send },
  VIEWED:         { label: 'Viewed',          color: 'text-purple-700',  bg: 'bg-purple-50',    icon: Eye },
  ACCEPTED:       { label: 'Accepted',        color: 'text-green-700',   bg: 'bg-green-50',     icon: CheckCircle2 },
  REJECTED:       { label: 'Declined',        color: 'text-red-700',     bg: 'bg-red-50',       icon: XCircle },
  EXPIRED:        { label: 'Expired',         color: 'text-surface-500', bg: 'bg-surface-100',  icon: Clock },
  ONBOARDING:     { label: 'Onboarding',      color: 'text-teal-700',    bg: 'bg-teal-50',      icon: Award },
};

const TABS = ['ALL', 'DRAFT', 'PENDING_REVIEW', 'SENT', 'ACCEPTED', 'ONBOARDING', 'REJECTED'];

const TAB_STATUS_MAP: Record<string, string[]> = {
  ALL: [],
  DRAFT: ['DRAFT'],
  PENDING_REVIEW: ['PENDING_REVIEW'],
  SENT: ['SENT', 'VIEWED'],
  ACCEPTED: ['ACCEPTED'],
  ONBOARDING: ['ONBOARDING'],
  REJECTED: ['REJECTED'],
};

function extractListPayload(payload: any): any[] {
  const queue = [payload];
  const seen = new Set<any>();

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current || seen.has(current)) continue;

    if (Array.isArray(current)) {
      return current.filter((item) => item && typeof item === 'object');
    }

    if (typeof current !== 'object') continue;
    seen.add(current);
    queue.push(current.data, current.items, current.results);
  }

  return [];
}

function useOffers() {
  return useQuery({
    queryKey: ['offers', 'live'],
    queryFn: () => apiClient.get('/offers'),
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchInterval: 15000,
  });
}

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.DRAFT;
  const Icon = cfg.icon;
  return (
    <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium', cfg.bg, cfg.color)}>
      <Icon className="w-3 h-3" />
      {cfg.label}
    </span>
  );
}

export default function OffersPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('ALL');
  const [search, setSearch] = useState('');
  const { data, isLoading, isError, refetch } = useOffers();
  const allOffers = extractListPayload(data);
  const searchTerm = search.trim().toLowerCase();
  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/offers/${id}`),
    onSuccess: () => {
      toast.success('Offer deleted');
      queryClient.invalidateQueries({ queryKey: ['offers'] });
      queryClient.invalidateQueries({ queryKey: ['pending-approvals'] });
      queryClient.invalidateQueries({ queryKey: ['offers', 'pending-review'] });
    },
    onError: (error: any) => toast.error(extractApiErrorMessage(error) || 'Failed to delete offer'),
  });

  const offers = allOffers.filter((offer) => {
    const allowedStatuses = TAB_STATUS_MAP[tab] ?? [];
    if (allowedStatuses.length > 0 && !allowedStatuses.includes(offer.status)) {
      return false;
    }

    if (!searchTerm) return true;

    const candidate = offer.application?.candidate;
    const name = `${candidate?.firstName ?? ''} ${candidate?.lastName ?? ''}`.trim().toLowerCase();
    const email = `${candidate?.user?.email ?? ''}`.toLowerCase();
    const role = `${offer.application?.opportunity?.title ?? offer.designation ?? ''}`.toLowerCase();
    const ref = `${offer.referenceNumber ?? ''}`.toLowerCase();

    return [name, email, role, ref].some((value) => value.includes(searchTerm));
  });

  const tabCounts = {
    ALL: allOffers.length,
    DRAFT: allOffers.filter((offer) => offer.status === 'DRAFT').length,
    PENDING_REVIEW: allOffers.filter((offer) => offer.status === 'PENDING_REVIEW').length,
    SENT: allOffers.filter((offer) => ['SENT', 'VIEWED'].includes(offer.status)).length,
    ACCEPTED: allOffers.filter((offer) => offer.status === 'ACCEPTED').length,
    ONBOARDING: allOffers.filter((offer) => offer.status === 'ONBOARDING').length,
    REJECTED: allOffers.filter((offer) => offer.status === 'REJECTED').length,
  };

  const stats = {
    total: allOffers.length,
    pending: allOffers.filter(o => o.status === 'PENDING_REVIEW').length,
    sent: allOffers.filter(o => ['SENT', 'VIEWED'].includes(o.status)).length,
    accepted: allOffers.filter(o => ['ACCEPTED', 'ONBOARDING'].includes(o.status)).length,
  };

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-navy-900">Offer Letters</h1>
          <p className="text-sm text-surface-500 mt-0.5">Manage and track all offer letters</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => refetch()} className="p-2 rounded-lg hover:bg-surface-100 text-surface-500 transition-colors">
            <RefreshCw className="w-4 h-4" />
          </button>
          <Link href="/employer/offers/new" className="btn-primary flex items-center gap-2 text-sm px-4 py-2">
            <Plus className="w-4 h-4" /> Create Offer
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Offers', value: stats.total, color: 'text-navy-700', bg: 'bg-navy-50', icon: FileText },
          { label: 'Pending Review', value: stats.pending, color: 'text-amber-600', bg: 'bg-amber-50', icon: Clock },
          { label: 'Awaiting Response', value: stats.sent, color: 'text-indigo-600', bg: 'bg-indigo-50', icon: Send },
          { label: 'Accepted / Onboarding', value: stats.accepted, color: 'text-green-600', bg: 'bg-green-50', icon: CheckCircle2 },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="ia-card p-4">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-2xl font-bold text-navy-900">{s.value}</div>
                <div className="text-xs text-surface-500 mt-1">{s.label}</div>
              </div>
              <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center', s.bg)}>
                <s.icon className={cn('w-4.5 h-4.5', s.color)} />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex items-center gap-1 bg-surface-100 rounded-xl p-1">
          {TABS.map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn('px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors',
                tab === t ? 'bg-white text-navy-800 shadow-sm' : 'text-surface-500 hover:text-surface-700'
              )}
            >
              {(t === 'ALL' ? 'All' : STATUS_CONFIG[t]?.label ?? t)} ({tabCounts[t as keyof typeof tabCounts] ?? 0})
            </button>
          ))}
        </div>
        <div className="flex-1 flex items-center gap-2 bg-surface-50 border border-surface-200 rounded-lg px-3 py-2 ml-auto max-w-xs">
          <Search className="w-3.5 h-3.5 text-surface-400 shrink-0" />
          <input
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-surface-400"
            placeholder="Search by name or reference..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Table */}
      <div className="ia-card overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="w-5 h-5 animate-spin text-surface-400" />
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <FileText className="w-10 h-10 text-surface-300 mb-3" />
            <p className="text-sm font-medium text-navy-800">Failed to load offer letters</p>
            <p className="text-xs text-surface-500 mt-1">Please refresh and try again.</p>
          </div>
        ) : offers.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <FileText className="w-10 h-10 text-surface-300 mb-3" />
            <p className="text-sm font-medium text-navy-800">No offer letters yet</p>
            <p className="text-xs text-surface-500 mt-1">Create your first offer letter to get started</p>
            <Link href="/employer/offers/new" className="btn-primary mt-4 text-sm px-4 py-2 inline-flex items-center gap-2">
              <Plus className="w-4 h-4" /> Create Offer
            </Link>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-surface-100">
                {['Candidate', 'Role', 'Reference', 'CTC', 'Joining Date', 'Status', 'Actions'].map(h => (
                  <th key={h} className="text-left text-xs font-semibold text-surface-500 px-4 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-50">
              {offers.map((offer, i) => {
                const candidate = offer.application?.candidate;
                const name = `${candidate?.firstName ?? ''} ${candidate?.lastName ?? ''}`.trim() || 'Unknown';
                const role = offer.application?.opportunity?.title ?? offer.designation ?? '—';
                return (
                  <motion.tr key={offer.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}
                    className="hover:bg-surface-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-navy-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
                          {name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)}
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-navy-800">{name}</div>
                          <div className="text-xs text-surface-500">{candidate?.user?.email ?? ''}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-navy-700">{role}</td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs text-surface-600 bg-surface-100 px-2 py-0.5 rounded">{offer.referenceNumber}</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-navy-700">
                      {offer.ctc ? `₹ ${Number(offer.ctc).toLocaleString('en-IN')}` : '—'}
                    </td>
                    <td className="px-4 py-3 text-sm text-navy-700">
                      {offer.joiningDate ? new Date(offer.joiningDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={offer.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Link
                          href={`/employer/offers/${offer.id}/builder`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-navy-700 transition-colors hover:text-crimson-600"
                        >
                          {offer.status === 'DRAFT' ? 'Edit' : 'View'} <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                        {['DRAFT', 'PENDING_REVIEW'].includes(offer.status) && (
                          <button
                            type="button"
                            onClick={() => {
                              if (!window.confirm('Delete this offer?')) return;
                              deleteMutation.mutate(offer.id);
                            }}
                            disabled={deleteMutation.isPending}
                            className="inline-flex items-center gap-1 text-xs font-medium text-red-600 transition-colors hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {deleteMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
