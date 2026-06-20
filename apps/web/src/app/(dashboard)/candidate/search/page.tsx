'use client';

import { useState, useCallback, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { Search, MapPin, Clock, Bookmark, BookmarkCheck, Briefcase, Building2, TrendingUp, SlidersHorizontal, Loader2 } from 'lucide-react';
import { cn, sanitizeSearchInput, timeAgo } from '@/lib/utils';
import { useOpportunities } from '@/hooks/use-opportunities';
import { useMyApplications } from '@/hooks/use-applications';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/auth.store';
import { useRouter } from 'next/navigation';
import { resolveAssetUrl } from '@/lib/assets';
import {
  mergeSavedJobsResponse,
  mergeSavedJobsItems,
  normalizeSavedJobsResponse,
  readSavedJobsCache,
  writeSavedJobsCache,
  invalidateSavedJobsViews,
} from '@/lib/saved-jobs-cache';

const TYPE_COLORS: Record<string, string> = {
  INTERNSHIP: 'bg-blue-50 text-blue-700',
  FRESHER_JOB: 'bg-purple-50 text-purple-700',
  FULL_TIME: 'bg-green-50 text-green-700',
  PART_TIME: 'bg-amber-50 text-amber-700',
};

function normalizeSkillText(value: unknown) {
  return String(value ?? '').trim().toLowerCase();
}

function collectResumeSkills(content: any): string[] {
  const found = new Set<string>();

  function visit(value: any, parentKey = '') {
    if (!value) return;

    if (Array.isArray(value)) {
      value.forEach((item) => visit(item, parentKey));
      return;
    }

    if (typeof value === 'object') {
      Object.entries(value).forEach(([key, child]) => {
        const normalizedKey = normalizeSkillText(key);
        if (normalizedKey.includes('skill') && Array.isArray(child)) {
          child.forEach((item) => {
            if (typeof item === 'string') {
              const normalized = item.trim();
              if (normalized) found.add(normalized);
            } else if (item && typeof item === 'object') {
              const label = String((item as any).name ?? (item as any).label ?? (item as any).value ?? '').trim();
              if (label) found.add(label);
            }
          });
        }
        visit(child, normalizedKey);
      });
      return;
    }

    if (typeof value === 'string' && parentKey.includes('skill')) {
      const normalized = value.trim();
      if (normalized) found.add(normalized);
    }
  }

  visit(content);
  return Array.from(found);
}

function collectResumeSearchableText(content: any): string {
  const parts: string[] = [];

  function visit(value: any) {
    if (!value) return;

    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }

    if (typeof value === 'object') {
      Object.values(value).forEach(visit);
      return;
    }

    if (typeof value === 'string') {
      const normalized = value.trim();
      if (normalized) parts.push(normalized);
    }
  }

  visit(content);
  return parts.join(' ').toLowerCase();
}

function extractNormalizedTerms(value: string) {
  return Array.from(
    new Set(
      String(value ?? '')
        .toLowerCase()
        .split(/[^a-z0-9+#.]+/g)
        .map((term) => term.trim())
        .filter((term) => term.length >= 2)
    )
  );
}

function extractCandidateSkillProfile(profile: any) {
  const profileSkills = Array.isArray(profile?.candidateProfile?.skills)
    ? profile.candidateProfile.skills.map((entry: any) => entry?.skill?.name ?? entry?.name ?? '')
    : [];
  const resumes = Array.isArray(profile?.candidateProfile?.resumes) ? profile.candidateProfile.resumes : [];
  const activeResumes = resumes.filter((resume: any) => resume && resume.pdfUrl !== null);
  const resumeSkills = activeResumes.flatMap((resume: any) => collectResumeSkills(resume?.content));
  const resumeSearchText = activeResumes
    .map((resume: any) => collectResumeSearchableText(resume?.content))
    .filter(Boolean)
    .join(' ');
  const resumeTerms = extractNormalizedTerms(resumeSearchText);

  return {
    skillSet: new Set(
      [...profileSkills, ...resumeSkills]
        .map(normalizeSkillText)
        .filter(Boolean)
    ),
    resumeSearchText,
    resumeTerms: new Set(resumeTerms),
  };
}

function getAvailableCandidateResumes(profile: any) {
  const resumes = Array.isArray(profile?.candidateProfile?.resumes) ? profile.candidateProfile.resumes : [];
  return resumes.filter((resume: any) => resume && (resume.pdfUrl || resume.url));
}

function getOpportunitySkillNames(opportunity: any) {
  return (opportunity?.skills ?? [])
    .map((entry: any) => entry?.skill?.name ?? entry?.name ?? entry)
    .map((value: unknown) => String(value ?? '').trim())
    .filter(Boolean);
}

function getOpportunitySearchText(opportunity: any) {
  return [
    opportunity?.title,
    opportunity?.description,
    opportunity?.requirements,
    opportunity?.about,
    opportunity?.company?.name,
    ...getOpportunitySkillNames(opportunity),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

function extractLocationText(opportunity: any) {
  const locations = Array.isArray(opportunity?.locations) ? opportunity.locations : [];
  const locationParts = locations.flatMap((location: any) => {
    if (!location) return [];
    if (typeof location === 'string') return [location];

    return [
      location.city,
      location.state,
      location.country,
      location.label,
      location.address,
      location.name,
    ].filter(Boolean);
  });

  return [
    ...locationParts,
    opportunity?.location,
    opportunity?.city,
    opportunity?.state,
    opportunity?.country,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

function useSavedJobIds() {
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
    staleTime: 60 * 1000,
    select: (res: any) => {
      const items = normalizeSavedJobsResponse(res);
      return new Set(items.map((i: any) => i.opportunityId ?? i.opportunity?.id));
    },
  });
}

function useSaveOpportunity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ opportunityId }: { opportunityId: string; opportunity: any }) =>
      apiClient.post(`/users/me/saved-opportunities/${opportunityId}`, {}),
    onMutate: async (variables) => {
      await qc.cancelQueries({ queryKey: ['saved-jobs'] });
      const previous = qc.getQueryData(['saved-jobs']);
      const currentItems = normalizeSavedJobsResponse(previous);
      const nextItem = {
        id: `saved-${variables.opportunityId}`,
        opportunityId: variables.opportunityId,
        savedAt: new Date().toISOString(),
        opportunity: variables.opportunity,
      };
      const nextItems = mergeSavedJobsItems([nextItem], currentItems);
      writeSavedJobsCache(nextItems);
      qc.setQueryData(['saved-jobs'], mergeSavedJobsResponse(previous, nextItems));
      return { previous };
    },
    onSuccess: (_response, variables) => {
      qc.setQueryData(['saved-jobs'], (previous: any) => {
        const currentItems = normalizeSavedJobsResponse(previous);
        const nextItem = {
          id: `saved-${variables.opportunityId}`,
          opportunityId: variables.opportunityId,
          savedAt: new Date().toISOString(),
          opportunity: variables.opportunity,
        };
        const nextItems = mergeSavedJobsItems([nextItem], currentItems);
        writeSavedJobsCache(nextItems);
        return mergeSavedJobsResponse(previous, nextItems);
      });
      void invalidateSavedJobsViews(qc);
      toast.success('Job saved');
    },
    onError: (_err: any, _variables, context) => {
      const fallbackItems = normalizeSavedJobsResponse(context?.previous);
      writeSavedJobsCache(fallbackItems);
      qc.setQueryData(['saved-jobs'], context?.previous ?? fallbackItems);
      toast.error(_err?.response?.data?.message ?? 'Failed to save');
    },
  });
}

function useUnsaveOpportunity() {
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

export default function FindOpportunitiesPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { isAuthenticated, hasHydrated } = useAuthStore();
  const initialSearch = sanitizeSearchInput(searchParams.get('q') ?? '');
  const [search, setSearch] = useState(initialSearch);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [showFilters, setShowFilters] = useState(false);
  const [locationFilter, setLocationFilter] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch.trim());

  const { data, isLoading } = useOpportunities({
    search: debouncedSearch || undefined,
    type: typeFilter !== 'ALL' ? typeFilter : undefined,
    sortBy: 'createdAt',
    sortOrder: 'desc',
    limit: 100,
  });
  const { data: myApplicationsResponse } = useMyApplications({ limit: 100 });

  const { data: savedIds } = useSavedJobIds();
  const saveJob = useSaveOpportunity();
  const unsaveJob = useUnsaveOpportunity();
  const hasToken = typeof window !== 'undefined' && !!window.localStorage.getItem('access_token');
  const canUseSavedJobs = hasToken || (hasHydrated && isAuthenticated);
  const { data: profileResponse } = useQuery({
    queryKey: ['candidate-search-profile'],
    queryFn: () => apiClient.get('/users/me'),
    enabled: hasToken || (hasHydrated && isAuthenticated),
    staleTime: 60 * 1000,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });

  const opps: any[] = (data as any)?.data ?? [];
  const myApplications: any[] = (myApplicationsResponse as any)?.data ?? (myApplicationsResponse as any)?.data?.data ?? [];
  const appliedOpportunityIds = new Set(
    myApplications
      .map((application: any) => application?.opportunityId ?? application?.opportunity?.id)
      .filter(Boolean)
  );
  const total: number = (data as any)?.meta?.total ?? 0;
  const profile = (profileResponse as any)?.data ?? profileResponse ?? null;
  const availableResumes = getAvailableCandidateResumes(profile);
  const primaryResume = availableResumes.find((resume: any) => resume.isDefault) ?? availableResumes[0] ?? null;
  const candidateSkillProfile = extractCandidateSkillProfile(profile);
  const candidateSkillSet = candidateSkillProfile.skillSet;
  const resumeSearchText = candidateSkillProfile.resumeSearchText;
  const resumeTerms = candidateSkillProfile.resumeTerms;

  const normalizedLocationFilter = locationFilter.trim().toLowerCase();
  const filtered = normalizedLocationFilter
    ? opps.filter((o: any) => extractLocationText(o).includes(normalizedLocationFilter))
    : opps;
  const prioritized = [...filtered].sort((a: any, b: any) => {
    const aSkills = getOpportunitySkillNames(a).map(normalizeSkillText);
    const bSkills = getOpportunitySkillNames(b).map(normalizeSkillText);
    const aSearchText = getOpportunitySearchText(a);
    const bSearchText = getOpportunitySearchText(b);
    const aMatchedSkills = aSkills.filter((skill) => candidateSkillSet.has(skill) || (!!resumeSearchText && resumeSearchText.includes(skill)));
    const bMatchedSkills = bSkills.filter((skill) => candidateSkillSet.has(skill) || (!!resumeSearchText && resumeSearchText.includes(skill)));
    const aResumeTermMatches = Array.from(resumeTerms).filter((term) => aSearchText.includes(term)).length;
    const bResumeTermMatches = Array.from(resumeTerms).filter((term) => bSearchText.includes(term)).length;
    const aMatchCount = aMatchedSkills.length + aResumeTermMatches;
    const bMatchCount = bMatchedSkills.length + bResumeTermMatches;

    const aMatched = aMatchCount > 0 ? 1 : 0;
    const bMatched = bMatchCount > 0 ? 1 : 0;

    if (aMatched !== bMatched) {
      return bMatched - aMatched;
    }

    if (aMatchCount !== bMatchCount) {
      return bMatchCount - aMatchCount;
    }

    const aCreatedAt = new Date(a?.createdAt ?? a?.publishedAt ?? 0).getTime();
    const bCreatedAt = new Date(b?.createdAt ?? b?.publishedAt ?? 0).getTime();
    return bCreatedAt - aCreatedAt;
  });

  const handleSearchChange = useCallback((val: string) => {
    const normalized = sanitizeSearchInput(val);
    setSearch(normalized);
    const t = setTimeout(() => setDebouncedSearch(normalized.trim()), 400);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const nextSearch = sanitizeSearchInput(searchParams.get('q') ?? '');
    setSearch(nextSearch);
    setDebouncedSearch(nextSearch.trim());
  }, [searchParams]);

  const toggleSave = (oppId: string) => {
    if (!canUseSavedJobs) {
      router.push('/auth/login?redirect=/candidate/search');
      return;
    }
    if (savedIds?.has(oppId)) {
      unsaveJob.mutate(oppId);
    } else {
      const selectedOpportunity = opps.find((item: any) => item?.id === oppId);
      saveJob.mutate({ opportunityId: oppId, opportunity: selectedOpportunity });
    }
  };

  const handleApplyNavigation = (
    event: React.MouseEvent<HTMLAnchorElement>,
    opportunityHref: string,
    opportunityId: string,
    isDeadlineExpired = false,
  ) => {
    if (isDeadlineExpired) {
      event.preventDefault();
      return;
    }

    if (!canUseSavedJobs) return;

    if (appliedOpportunityIds.has(opportunityId)) {
      event.preventDefault();
      toast.error('You have already applied to this opportunity');
      return;
    }

    if (!primaryResume?.id) {
      event.preventDefault();
      toast.error('Please upload your resume first');
      router.push('/candidate/resume');
      return;
    }

    router.push(opportunityHref);
  };

  return (
    <>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-navy-900">Find Opportunities</h1>
        <p className="text-sm text-surface-500 mt-0.5">
          {isLoading ? 'Loading...' : `${total.toLocaleString('en-IN')} active internships & jobs`}
        </p>
      </div>

      <div className="ia-card p-4 mb-5">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-1 min-w-[240px] bg-surface-50 border border-surface-200 rounded-lg px-3 py-2">
            <Search className="w-4 h-4 text-surface-400 shrink-0" />
            <input
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-surface-400"
              placeholder="Job title, company, or skill..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2 bg-surface-50 border border-surface-200 rounded-lg px-3 py-2">
            <MapPin className="w-4 h-4 text-surface-400" />
            <input
              className="w-28 bg-transparent text-sm outline-none placeholder:text-surface-400"
              placeholder="Location"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            {(['ALL', 'INTERNSHIP', 'FRESHER_JOB'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={cn('text-xs font-semibold px-3 py-1.5 rounded-full transition-colors',
                  typeFilter === t ? 'bg-navy-800 text-white' : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
                )}
              >
                {t === 'ALL' ? 'All' : t === 'INTERNSHIP' ? 'Internships' : 'Jobs'}
              </button>
            ))}
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={cn('p-2 rounded-lg border transition-colors',
              showFilters ? 'border-navy-400 bg-navy-50' : 'border-surface-200 hover:bg-surface-50'
            )}
          >
            <SlidersHorizontal className={cn('w-4 h-4', showFilters ? 'text-navy-700' : 'text-surface-500')} />
          </button>
        </div>

        {showFilters && (
          <div className="mt-3 rounded-xl border border-surface-100 bg-surface-50 px-4 py-3 text-sm text-surface-600">
            Use the top location box and type pills to narrow results. Matching jobs are already ranked by your resume skills first.
          </div>
        )}
      </div>

      <div className="flex items-center gap-6 mb-4 text-xs text-surface-500">
        <span><strong className="text-navy-800">{prioritized.length}</strong> results</span>
        <span className="flex items-center gap-1"><TrendingUp className="w-3.5 h-3.5 text-green-500" /> Skill-matched jobs first, then latest jobs</span>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-navy-600" />
        </div>
      )}

      {!isLoading && prioritized.length === 0 && (
        <div className="ia-card flex flex-col items-center justify-center py-20 text-center">
          <Briefcase className="w-10 h-10 text-surface-300 mb-3" />
          <p className="text-sm font-semibold text-surface-600">No opportunities found</p>
          <p className="text-xs text-surface-400 mt-1">Try adjusting your search or filters</p>
        </div>
      )}

      <div className="space-y-3">
        {prioritized.map((opp: any, i: number) => {
          const company = opp.company ?? {};
          const companyLogoUrl = resolveAssetUrl(company.logoUrl);
          const skills: string[] = (opp.skills ?? []).map((s: any) => s.skill?.name ?? s.name ?? s).slice(0, 4);
          const opportunitySearchText = getOpportunitySearchText(opp);
          const matchedSkills = getOpportunitySkillNames(opp).filter((skill) => {
            const normalizedSkill = normalizeSkillText(skill);
            return (
              candidateSkillSet.has(normalizedSkill) ||
              (!!resumeSearchText && resumeSearchText.includes(normalizedSkill)) ||
              Array.from(resumeTerms).some((term) => term === normalizedSkill && opportunitySearchText.includes(term))
            );
          });
          const locs: any[] = Array.isArray(opp.locations) ? opp.locations : [];
          const firstLocation = locs[0];
          const locationStr =
            [
              typeof firstLocation === 'string' ? firstLocation : firstLocation?.city,
              typeof firstLocation === 'object' ? firstLocation?.state : '',
            ]
              .filter(Boolean)
              .join(', ') || opp.location || opp.workMode || '';
          const stipend = opp.stipendAmount
            ? `₹${Number(opp.stipendAmount).toLocaleString('en-IN')}/mo`
            : opp.salaryMin
            ? `₹${(Number(opp.salaryMin) / 100000).toFixed(1)} LPA`
            : null;
          const isSaved = savedIds?.has(opp.id) ?? false;
          const hasApplied = appliedOpportunityIds.has(opp.id);
          const href = `/opportunities/${opp.slug ?? opp.id}`;
          const companyHref = company.slug ? `/companies/${company.slug}` : null;
          const applicationCount = Number(opp._count?.applications ?? opp.applicationCount ?? 0);
          const viewCount = Number(opp.viewCount ?? 0);
          const isDeadlineExpired = Boolean(
            opp.applicationDeadline && new Date(opp.applicationDeadline).getTime() < Date.now()
          );

          return (
            <motion.div
              key={opp.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="ia-card p-4 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-navy-700 text-white text-sm font-bold flex items-center justify-center shrink-0 overflow-hidden">
                  {companyLogoUrl
                    ? <img src={companyLogoUrl} alt="" className="w-full h-full object-cover" />
                    : (company.name ?? opp.title ?? '?').charAt(0)}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link href={href} className="text-[15px] font-bold text-navy-900 hover:text-crimson-600 transition-colors">
                        {opp.title}
                      </Link>
                      <div className="flex items-center gap-2 mt-0.5 text-sm text-surface-600">
                        {companyHref ? (
                          <Link href={companyHref} className="inline-flex items-center gap-2 transition-colors hover:text-crimson-600">
                            <Building2 className="w-3.5 h-3.5" /> {company.name ?? '—'}
                          </Link>
                        ) : (
                          <span className="inline-flex items-center gap-2">
                            <Building2 className="w-3.5 h-3.5" /> {company.name ?? '—'}
                          </span>
                        )}
                        {locationStr && <><span>·</span><MapPin className="w-3.5 h-3.5" /> {locationStr}</>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => toggleSave(opp.id)}
                        disabled={saveJob.isPending || unsaveJob.isPending}
                        className="p-1.5 rounded-lg hover:bg-surface-100 transition-colors disabled:opacity-50"
                      >
                        {isSaved
                          ? <BookmarkCheck className="w-4 h-4 text-crimson-500" />
                          : <Bookmark className="w-4 h-4 text-surface-400" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 mt-2 text-xs text-surface-500 flex-wrap">
                    {opp.type && (
                      <span className={cn('font-medium px-2.5 py-0.5 rounded-full', TYPE_COLORS[opp.type] ?? 'bg-surface-100 text-surface-600')}>
                        {opp.type.replace(/_/g, ' ')}
                      </span>
                    )}
                    {matchedSkills.length > 0 && (
                      <span className="font-medium px-2.5 py-0.5 rounded-full bg-green-50 text-green-700">
                        {matchedSkills.length} skill match{matchedSkills.length > 1 ? 'es' : ''}
                      </span>
                    )}
                    {opp.duration && <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {opp.duration}</span>}
                    {stipend && <span className="font-semibold text-green-700">{stipend}</span>}
                    {opp.publishedAt && <span className="ml-auto">{timeAgo(opp.publishedAt)}</span>}
                  </div>

                  {skills.length > 0 && (
                    <div className="flex items-center gap-1.5 mt-2.5 flex-wrap">
                      {skills.map((tag: string) => (
                        <span key={tag} className="text-xs bg-surface-100 text-surface-600 px-2.5 py-0.5 rounded-full">{tag}</span>
                      ))}
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-surface-100 pt-3 text-xs text-surface-500">
                    <span>{viewCount.toLocaleString('en-IN')} views</span>
                    <span>{applicationCount.toLocaleString('en-IN')} applications</span>
                    {opp.applicationDeadline && (
                      <span>Deadline {new Date(opp.applicationDeadline).toLocaleDateString('en-IN')}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 mt-3 pt-3 border-t border-surface-50">
                <Link href={href} className="btn-secondary text-sm py-1.5">View Details</Link>
                <Link
                  href={href}
                  onClick={(event) => handleApplyNavigation(event, href, opp.id, isDeadlineExpired)}
                  aria-disabled={isDeadlineExpired}
                  className={cn(
                    'btn-primary text-sm py-1.5 inline-flex items-center justify-center',
                    isDeadlineExpired
                      ? 'cursor-not-allowed border-surface-300 bg-surface-300 text-surface-600 pointer-events-none hover:bg-surface-300'
                      : '',
                    hasApplied
                      ? 'border-green-600 bg-green-600 text-white hover:bg-green-700'
                      : ''
                  )}
                >
                  {hasApplied ? 'Applied' : 'Apply Now'}
                </Link>
              </div>
            </motion.div>
          );
        })}
      </div>
    </>
  );
}
