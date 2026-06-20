'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { useRouter, useSearchParams } from 'next/navigation';
import { ShieldCheck, Clock, Check, X, Eye, Building2, GraduationCap, AlertTriangle, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { useAdminVerifications } from '@/hooks/use-analytics';
import { AdminPagination } from '@/components/admin/admin-pagination';
import { markSidebarBucketsSeen } from '@/lib/sidebar-seen';

const PAGE_SIZE = 20;

const PRIORITY_COLORS: Record<string, string> = {
  Company: 'bg-navy-50 text-navy-700',
  Institute: 'bg-green-50 text-green-700',
};

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-blue-50 text-blue-700',
  UNVERIFIED: 'bg-surface-100 text-surface-600',
  VERIFIED: 'bg-green-50 text-green-700',
  REJECTED: 'bg-red-50 text-red-600',
};

function timeAgo(dateStr: string) {
  if (!dateStr) return 'recently';
  const diff = Date.now() - new Date(dateStr).getTime();
  if (Number.isNaN(diff)) return 'recently';
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (days > 0) return `${days}d`;
  if (hours > 0) return `${hours}h`;
  return 'just now';
}

export default function AdminVerificationsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedStatus = (searchParams.get('status') ?? 'ALL').toUpperCase();
  const initialFilter = ['ALL', 'PENDING', 'UNVERIFIED', 'VERIFIED', 'REJECTED'].includes(requestedStatus)
    ? requestedStatus
    : 'ALL';
  const [filter, setFilter] = useState(initialFilter);
  const [page, setPage] = useState(1);
  const queryClient = useQueryClient();
  const focusEntityId = searchParams.get('entityId');
  const focusEntityType = searchParams.get('entityType');

  useEffect(() => {
    setPage(1);
  }, [filter]);

  useEffect(() => {
    setFilter(initialFilter);
  }, [initialFilter]);

  const { data: allCountsData } = useAdminVerifications({ page: 1, limit: 1 });
  const { data: pendingCountsData } = useAdminVerifications({ page: 1, limit: 1, status: 'PENDING' });
  const { data: unverifiedCountsData } = useAdminVerifications({ page: 1, limit: 1, status: 'UNVERIFIED' });
  const { data: verifiedCountsData } = useAdminVerifications({ page: 1, limit: 1, status: 'VERIFIED' });
  const { data: rejectedCountsData } = useAdminVerifications({ page: 1, limit: 1, status: 'REJECTED' });

  const { data, isLoading, isError } = useAdminVerifications({
    page,
    limit: PAGE_SIZE,
    status: filter === 'ALL' ? undefined : filter,
  });

  const verificationPayload = (data as any) ?? {};
  const allVerifications = (Array.isArray(verificationPayload?.data) ? verificationPayload.data : []).filter(Boolean) as Array<{
    id: string;
    name: string;
    entityType: 'Company' | 'Institute';
    verificationStatus: string;
    instituteType: string;
    createdAt: string;
  }>;

  const total = Number(verificationPayload?.meta?.total ?? allVerifications.length);
  const totalPages = Math.max(1, Number(verificationPayload?.meta?.totalPages ?? 1));
  const counts = {
    ALL: Number((allCountsData as any)?.meta?.total ?? 0),
    PENDING: Number((pendingCountsData as any)?.meta?.total ?? 0),
    UNVERIFIED: Number((unverifiedCountsData as any)?.meta?.total ?? 0),
    VERIFIED: Number((verifiedCountsData as any)?.meta?.total ?? 0),
    REJECTED: Number((rejectedCountsData as any)?.meta?.total ?? 0),
  };

  useEffect(() => {
    if (pendingCountsData === undefined || unverifiedCountsData === undefined) return;

    const bucketTotals = {
      PENDING: counts.PENDING,
      UNVERIFIED: counts.UNVERIFIED,
    };
    const activeBuckets = filter === 'ALL' ? Object.keys(bucketTotals) : [filter];
    markSidebarBucketsSeen('admin', '/admin/verifications', bucketTotals, activeBuckets);
  }, [counts.PENDING, counts.UNVERIFIED, filter, pendingCountsData, unverifiedCountsData]);

  const getVerificationHref = (verification: { entityType: string; name: string }) => {
    const basePath = verification.entityType === 'Institute' ? '/admin/institutes' : '/admin/companies';
    return `${basePath}?search=${encodeURIComponent(verification.name)}`;
  };

  const verifyCompany = useMutation({
    mutationFn: ({ id, approved }: { id: string; approved: boolean }) =>
      api.patch(`/admin/verifications/${id}`, { approved }),
    onSuccess: (_, { approved }) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'verifications'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
      toast.success(approved ? 'Company verified' : 'Company rejected');
    },
    onError: (err: any) => toast.error(err?.response?.data?.message ?? 'Action failed'),
  });

  const verifyInstitute = useMutation({
    mutationFn: ({ id, approved }: { id: string; approved: boolean }) =>
      api.patch(`/admin/verifications/institute/${id}`, { approved }),
    onSuccess: (_, { approved }) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'verifications'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
      toast.success(approved ? 'Institute verified' : 'Institute rejected');
    },
    onError: (err: any) => toast.error(err?.response?.data?.message ?? 'Action failed'),
  });

  const handleApprove = (v: any) => {
    if (v.entityType === 'Company') {
      verifyCompany.mutate({ id: v.id, approved: true });
    } else {
      verifyInstitute.mutate({ id: v.id, approved: true });
    }
  };

  const handleReject = (v: any) => {
    if (v.entityType === 'Company') {
      verifyCompany.mutate({ id: v.id, approved: false });
    } else {
      verifyInstitute.mutate({ id: v.id, approved: false });
    }
  };

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-navy-900">Verifications</h1>
          <p className="text-sm text-surface-500 mt-0.5">Review and approve company & institute onboarding</p>
        </div>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-5 gap-4 mb-6">
        {[
          { label: 'All', value: counts.ALL.toString(), icon: ShieldCheck, color: 'text-navy-700', bg: 'bg-navy-50' },
          { label: 'Pending', value: counts.PENDING.toString(), icon: Clock, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Unverified', value: counts.UNVERIFIED.toString(), icon: ShieldCheck, color: 'text-amber-500', bg: 'bg-amber-50' },
          { label: 'Verified', value: counts.VERIFIED.toString(), icon: Check, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Rejected', value: counts.REJECTED.toString(), icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50' },
        ].map((s, i) => (
          <motion.button
            key={s.label}
            type="button"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            className={cn('ia-stat-card text-left transition-transform hover:-translate-y-0.5', filter === s.label.toUpperCase() && 'ring-2 ring-navy-200')}
            onClick={() => setFilter(s.label.toUpperCase())}
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="ia-stat-value">{s.value}</div>
                <div className="ia-stat-label mt-1">{s.label}</div>
              </div>
              <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', s.bg)}>
                <s.icon className={cn('w-5 h-5', s.color)} />
              </div>
            </div>
          </motion.button>
        ))}
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-2 mb-4">
        {['ALL', 'PENDING', 'UNVERIFIED', 'VERIFIED', 'REJECTED'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              'text-xs font-semibold px-3.5 py-1.5 rounded-full transition-colors',
              filter === f ? 'bg-navy-800 text-white' : 'bg-surface-100 text-surface-600 hover:bg-surface-200',
            )}
          >
            {f.replace('_', ' ')} ({counts[f as keyof typeof counts] ?? 0})
          </button>
        ))}
      </div>

      <div className="ia-card divide-y divide-surface-100">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-navy-600" />
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center justify-center py-12">
            <AlertTriangle className="w-10 h-10 text-red-300 mb-3" />
            <p className="text-sm text-surface-500">Unable to load verifications right now</p>
          </div>
        ) : allVerifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12">
            <ShieldCheck className="w-10 h-10 text-surface-300 mb-3" />
            <p className="text-sm text-surface-500">No verifications in this category</p>
          </div>
        ) : allVerifications.map((v, i) => (
          <motion.div
            key={v.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.04 }}
            className={cn(
              'flex items-center gap-4 p-4 hover:bg-surface-50 transition-colors cursor-pointer',
              focusEntityId === v.id && (!focusEntityType || focusEntityType === v.entityType) && 'bg-navy-50'
            )}
            onClick={() => router.push(getVerificationHref(v))}
          >
            <div className={cn(
              'w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0',
              v.entityType === 'Company' ? 'bg-navy-700' : 'bg-green-600',
            )}>
              {v.entityType === 'Company' ? <Building2 className="w-4 h-4" /> : <GraduationCap className="w-4 h-4" />}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-navy-800">{v.name}</span>
                <span className={cn('text-xs font-medium px-2 py-0.5 rounded-full', PRIORITY_COLORS[v.entityType] || 'bg-surface-100 text-surface-500')}>
                  {v.entityType}
                </span>
              </div>
              <div className="text-xs text-surface-500 mt-0.5">
                {v.entityType}{v.instituteType ? ` · ${v.instituteType}` : ''} · Submitted {timeAgo(v.createdAt)}
              </div>
            </div>

            <span className={cn('text-xs font-medium px-2.5 py-0.5 rounded-full', STATUS_COLORS[v.verificationStatus] || 'bg-surface-100 text-surface-500')}>
              {v.verificationStatus}
            </span>

            {(v.verificationStatus === 'PENDING' || v.verificationStatus === 'UNVERIFIED') ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={(event) => {
                    event.stopPropagation();
                    handleApprove(v);
                  }}
                  disabled={verifyCompany.isPending || verifyInstitute.isPending}
                  className="p-1.5 rounded-lg bg-green-50 hover:bg-green-100 text-green-600 transition-colors disabled:opacity-50"
                  title="Approve"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={(event) => {
                    event.stopPropagation();
                    handleReject(v);
                  }}
                  disabled={verifyCompany.isPending || verifyInstitute.isPending}
                  className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition-colors disabled:opacity-50"
                  title="Reject"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <Link
                href={getVerificationHref(v)}
                onClick={(event) => event.stopPropagation()}
                className="p-1.5 rounded-lg hover:bg-surface-100 transition-colors"
                title="View"
              >
                <Eye className="w-4 h-4 text-surface-400" />
              </Link>
            )}
          </motion.div>
        ))}

        {!isLoading && !isError && (
          <AdminPagination
            page={page}
            totalPages={totalPages}
            totalRecords={total}
            pageSize={PAGE_SIZE}
            currentCount={allVerifications.length}
            itemLabel="verification records"
            onPrevious={() => setPage((current) => Math.max(1, current - 1))}
            onNext={() => setPage((current) => Math.min(totalPages, current + 1))}
          />
        )}
      </div>
    </>
  );
}
