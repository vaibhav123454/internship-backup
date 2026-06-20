'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { Bookmark, MapPin, Clock, Trash2, Building2, BookmarkCheck, Loader2 } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';
import { resolveAssetUrl } from '@/lib/assets';
import {
  mergeSavedJobsResponse,
  mergeSavedJobsItems,
  normalizeSavedJobsResponse,
  readSavedJobsCache,
  writeSavedJobsCache,
  invalidateSavedJobsViews,
} from '@/lib/saved-jobs-cache';

function normalizeLocations(value: any): string[] {
  if (Array.isArray(value)) {
    return value
      .map((entry) => {
        if (!entry) return '';
        if (typeof entry === 'string') return entry;
        if (typeof entry === 'object') {
          return [entry.city, entry.state, entry.country, entry.label, entry.name]
            .filter(Boolean)
            .join(', ');
        }
        return '';
      })
      .filter(Boolean);
  }

  if (typeof value === 'string' && value.trim()) {
    return [value.trim()];
  }

  return [];
}

function normalizeSkills(value: any): string[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((skill) => {
      if (!skill) return '';
      if (typeof skill === 'string') return skill;
      if (typeof skill === 'object') return skill.name ?? skill.skill?.name ?? '';
      return '';
    })
    .filter(Boolean);
}

function useSavedJobs() {
  const { isAuthenticated, hasHydrated } = useAuthStore();
  const hasToken = typeof window !== 'undefined' && !!window.localStorage.getItem('access_token');

  return useQuery({
    queryKey: ['saved-jobs'],
    queryFn: async () => {
      const response = await apiClient.get('/users/me/saved-opportunities');
      const mergedItems = mergeSavedJobsItems(readSavedJobsCache(), normalizeSavedJobsResponse(response));
      writeSavedJobsCache(mergedItems);
      return mergeSavedJobsResponse(response, mergedItems);
    },
    enabled: hasToken || (hasHydrated && isAuthenticated),
    initialData: () => readSavedJobsCache(),
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });
}

function useUnsaveJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (opportunityId: string) =>
      apiClient.delete(`/users/me/saved-opportunities/${opportunityId}`),
    onMutate: async (opportunityId) => {
      await qc.cancelQueries({ queryKey: ['saved-jobs'] });
      const previous = qc.getQueryData(['saved-jobs']);
      const currentItems = normalizeSavedJobsResponse(previous);
      const nextItems = currentItems.filter(
        (item: any) => (item?.opportunityId ?? item?.opportunity?.id ?? item?.id) !== opportunityId
      );
      writeSavedJobsCache(nextItems);
      qc.setQueryData(['saved-jobs'], mergeSavedJobsResponse(previous, nextItems));
      return { previous };
    },
    onSuccess: (_response, opportunityId) => {
      qc.setQueryData(['saved-jobs'], (previous: any) => {
        const currentItems = normalizeSavedJobsResponse(previous);
        const nextItems = currentItems.filter(
          (item: any) => (item?.opportunityId ?? item?.opportunity?.id ?? item?.id) !== opportunityId
        );
        writeSavedJobsCache(nextItems);
        return mergeSavedJobsResponse(previous, nextItems);
      });
      void invalidateSavedJobsViews(qc);
      toast.success('Job removed from saved');
    },
    onError: (err: any, _opportunityId, context) => {
      const fallbackItems = normalizeSavedJobsResponse(context?.previous);
      writeSavedJobsCache(fallbackItems);
      qc.setQueryData(['saved-jobs'], context?.previous ?? fallbackItems);
      toast.error(err?.response?.data?.message ?? 'Failed to remove');
    },
  });
}

const TYPE_COLORS: Record<string, string> = {
  INTERNSHIP: 'bg-blue-50 text-blue-700',
  FRESHER_JOB: 'bg-purple-50 text-purple-700',
  FULL_TIME: 'bg-green-50 text-green-700',
};

function isExpiringSoon(deadline: string) {
  if (!deadline) return false;
  const days = Math.ceil((new Date(deadline).getTime() - Date.now()) / 86400000);
  return days >= 0 && days <= 7;
}

export default function SavedJobsPage() {
  const { data, isLoading, isError } = useSavedJobs();
  const unsave = useUnsaveJob();

  const saved: any[] = normalizeSavedJobsResponse(data).filter((item: any) => item && (item.opportunity || item));

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-navy-600" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="ia-card p-8 text-center text-surface-400">
        Failed to load saved jobs. Please refresh and try again.
      </div>
    );
  }

  if (saved.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <BookmarkCheck className="mb-4 h-12 w-12 text-surface-300" />
        <h2 className="text-lg font-semibold text-navy-800">No saved jobs</h2>
        <p className="mb-5 mt-1 text-sm text-surface-500">Browse opportunities and save the ones you like.</p>
        <Link href="/candidate/search" className="btn-primary text-sm">Find Opportunities</Link>
      </div>
    );
  }

  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-navy-900">Saved Jobs</h1>
          <p className="mt-0.5 text-sm text-surface-500">{saved.length} saved opportunities</p>
        </div>
        <Link href="/candidate/search" className="btn-primary text-sm">Find More</Link>
      </div>

      <div className="space-y-3">
        {saved.map((item: any, i: number) => {
          const job = item?.opportunity ?? item;
          const company = job?.company ?? {};
          const companyLogoUrl = resolveAssetUrl(company?.logoUrl);
          const locations = normalizeLocations(job?.locations ?? job?.location);
          const skills = normalizeSkills(job?.skills).slice(0, 5);

          if (!job?.id && !job?.slug) return null;

          const deadline = job?.applicationDeadline;
          const isDeadlineExpired = Boolean(
            deadline && new Date(deadline).getTime() < Date.now()
          );
          const stipend = job?.stipendAmount
            ? `Rs ${Number(job.stipendAmount).toLocaleString('en-IN')}/mo`
            : job?.salaryMin
              ? `Rs ${Number(job.salaryMin / 100000).toFixed(1)} LPA`
              : null;
          const companyHref = company?.slug ? `/companies/${company.slug}` : null;

          return (
            <motion.div
              key={item?.id ?? job?.id ?? `${job?.slug ?? 'saved'}-${i}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              className="ia-card p-5 transition-shadow hover:shadow-md"
            >
              <div className="flex items-start gap-4">
                <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-navy-700 text-sm font-bold text-white flex items-center justify-center">
                  {companyLogoUrl ? (
                    <img src={companyLogoUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    (company?.name ?? job?.title ?? '?').charAt(0)
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link href={`/opportunities/${job?.slug ?? job?.id}`} className="text-base font-bold text-navy-900 transition-colors hover:text-crimson-600">
                        {job?.title ?? 'Untitled opportunity'}
                      </Link>
                      <div className="mt-0.5 flex items-center gap-2 text-sm text-surface-600">
                        {companyHref ? (
                          <Link href={companyHref} className="inline-flex items-center gap-2 transition-colors hover:text-crimson-600">
                            <Building2 className="h-3.5 w-3.5" /> {company?.name ?? '-'}
                          </Link>
                        ) : (
                          <span className="inline-flex items-center gap-2">
                            <Building2 className="h-3.5 w-3.5" /> {company?.name ?? '-'}
                          </span>
                        )}
                        {locations[0] && <><span>-</span><MapPin className="h-3.5 w-3.5" /> {locations[0]}</>}
                      </div>
                    </div>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-surface-500">
                    {job?.type && (
                      <span className={cn('rounded-full px-2.5 py-0.5 font-medium', TYPE_COLORS[job.type] ?? 'bg-surface-100 text-surface-600')}>
                        {String(job.type).replace(/_/g, ' ')}
                      </span>
                    )}
                    {job?.duration && <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {job.duration}</span>}
                    {stipend && <span className="font-semibold text-green-700">{stipend}</span>}
                    {deadline && (
                      <span className={cn('flex items-center gap-1', isExpiringSoon(deadline) ? 'font-semibold text-red-500' : '')}>
                        Deadline: {new Date(deadline).toLocaleDateString('en-IN')}
                        {isExpiringSoon(deadline) && ' - Closing soon!'}
                      </span>
                    )}
                  </div>

                  {skills.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      {skills.map((skill) => (
                        <span key={skill} className="rounded-full bg-surface-100 px-2.5 py-0.5 text-xs text-surface-600">
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-surface-50 pt-4">
                <span className="flex items-center gap-1 text-xs text-surface-400">
                  <Bookmark className="h-3 w-3" />
                  Saved {(item?.savedAt ?? item?.createdAt) ? new Date(item.savedAt ?? item.createdAt).toLocaleDateString('en-IN') : ''}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => unsave.mutate(job.id)}
                    disabled={!job?.id || unsave.isPending}
                    className="rounded-lg p-1.5 text-surface-400 transition-colors hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <Link href={`/opportunities/${job?.slug ?? job?.id}`} className="btn-secondary text-sm py-1.5">View</Link>
                  <Link
                    href={`/opportunities/${job?.slug ?? job?.id}`}
                    aria-disabled={isDeadlineExpired}
                    className={cn(
                      'text-sm py-1.5',
                      isDeadlineExpired
                        ? 'cursor-not-allowed rounded-lg border border-surface-300 bg-surface-300 px-3 text-surface-600 pointer-events-none'
                        : 'btn-primary'
                    )}
                  >
                    Apply Now
                  </Link>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </>
  );
}
