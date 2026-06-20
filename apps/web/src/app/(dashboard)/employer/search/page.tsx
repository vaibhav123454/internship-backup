'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, GraduationCap, MapPin, Eye, SlidersHorizontal, X, MessageSquare, Building2, Users, ChevronLeft, ChevronRight } from 'lucide-react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { apiClient } from '@/lib/api';
import { cn, sanitizeSearchInput } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://internship.interviewaxis.com';

function useCandidates(params: {
  search?: string;
  location?: string;
  openToWork?: boolean;
  category?: string;
  instituteId?: string;
  page?: number;
}) {
  const query = new URLSearchParams({ limit: '20' });
  if (params.search) query.set('search', params.search);
  if (params.location) query.set('location', params.location);
  if (params.openToWork) query.set('openToWork', 'true');
  if (params.category) query.set('category', params.category);
  if (params.instituteId) query.set('instituteId', params.instituteId);
  if (params.page && params.page > 1) query.set('page', String(params.page));

  return useQuery({
    queryKey: ['candidates', params],
    queryFn: () => apiClient.get(`/users/candidates?${query.toString()}`),
    staleTime: 60 * 1000,
  });
}

function useInstitutes() {
  return useQuery({
    queryKey: ['institutes', 'verified-list'],
    queryFn: () => apiClient.get('/institutes?limit=100'),
    staleTime: 5 * 60 * 1000,
  });
}

function useTrackCandidateProfileView() {
  return useMutation({
    mutationFn: (candidateId: string) => apiClient.post(`/users/candidates/${candidateId}/view`),
    onError: () => {
      // Viewing the profile modal should not fail if tracking fails.
    },
  });
}

function useTrackCandidateResumeView() {
  return useMutation({
    mutationFn: (candidateId: string) => apiClient.post(`/users/candidates/${candidateId}/resume-view`),
    onError: () => {
      // Resume open should not fail if tracking fails.
    },
  });
}

function getCandidateName(candidate: any) {
  return (
    `${candidate.firstName ?? ''} ${candidate.lastName ?? ''}`.trim() ||
    candidate.displayName ||
    candidate.contactEmail?.split('@')[0] ||
    'Candidate'
  );
}

function getEducationLine(candidate: any) {
  const institution = candidate.primaryEducation?.institution ?? candidate.education?.[0]?.institution ?? candidate.institute?.name ?? '';
  const degree = candidate.primaryEducation?.degree ?? candidate.education?.[0]?.degree ?? '';
  const fieldOfStudy = candidate.primaryEducation?.fieldOfStudy ?? candidate.education?.[0]?.fieldOfStudy ?? '';

  return [institution, degree || fieldOfStudy].filter(Boolean).join(' - ');
}

function getResumeShareLink(candidate: any) {
  const shareCode = String(candidate?.primaryResume?.shareCode ?? '').trim();
  if (!shareCode) return '';
  const normalizedBaseUrl = APP_URL.replace(/\/$/, '');
  return `${normalizedBaseUrl}/r/${shareCode}`;
}

export default function TalentSearchPage() {
  const PAGE_SIZE = 20;
  const { user } = useAuthStore();
  const searchParams = useSearchParams();
  const initialSearch = sanitizeSearchInput(searchParams.get('q') ?? '');
  const [search, setSearch] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch.trim());
  const [locationFilter, setLocationFilter] = useState('');
  const [openToWorkOnly, setOpenToWorkOnly] = useState(false);
  const [candidateCategory, setCandidateCategory] = useState<'ALL' | 'DIRECT' | 'INSTITUTE'>('ALL');
  const [selectedInstituteId, setSelectedInstituteId] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [profileModal, setProfileModal] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const { data: instituteRes } = useInstitutes();
  const trackCandidateProfileView = useTrackCandidateProfileView();
  const trackCandidateResumeView = useTrackCandidateResumeView();

  const { data: res, isLoading } = useCandidates({
    search: debouncedSearch || undefined,
    location: locationFilter || undefined,
    openToWork: openToWorkOnly || undefined,
    category: candidateCategory === 'ALL' ? undefined : candidateCategory,
    instituteId: candidateCategory === 'INSTITUTE' ? selectedInstituteId || undefined : undefined,
    page: currentPage,
  });

  useEffect(() => {
    const nextSearch = sanitizeSearchInput(searchParams.get('q') ?? '');
    setSearch(nextSearch);
    setDebouncedSearch(nextSearch.trim());
  }, [searchParams]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (candidateCategory !== 'INSTITUTE' && selectedInstituteId) {
      setSelectedInstituteId('');
    }
  }, [candidateCategory, selectedInstituteId]);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, locationFilter, openToWorkOnly, candidateCategory, selectedInstituteId]);

  const candidates: any[] = res?.data ?? [];
  const total: number = res?.meta?.total ?? 0;
  const totalPages: number = Math.max(1, res?.meta?.totalPages ?? Math.ceil(total / PAGE_SIZE) ?? 1);
  const institutes: any[] = instituteRes?.data ?? [];
  const canSeeInternalReviewFlags = ['ADMIN', 'SUPER_ADMIN', 'SUPPORT'].includes(user?.role ?? '');
  const shouldShowPagination = total > PAGE_SIZE;

  return (
    <>
      <AnimatePresence>
        {profileModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onClick={() => setProfileModal(null)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-navy-700 text-lg font-bold text-white">
                    {getCandidateName(profileModal).slice(0, 2).toUpperCase() || 'CA'}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-navy-900">{getCandidateName(profileModal)}</h3>
                    <div className="text-sm text-surface-500">{profileModal.headline ?? ''}</div>
                  </div>
                </div>
                <button onClick={() => setProfileModal(null)} className="rounded-lg p-1.5 hover:bg-surface-100">
                  <X className="h-4 w-4 text-surface-400" />
                </button>
              </div>

              <div className="space-y-3">
                {profileModal.primaryResume?.shareCode && (
                  <div className="rounded-xl border border-surface-200 bg-surface-50 p-3">
                    <div className="mb-1 text-sm font-semibold text-navy-900">Resume Link</div>
                    <a
                      href={getResumeShareLink(profileModal)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        void trackCandidateResumeView.mutateAsync(profileModal.id).catch(() => null);
                      }}
                      className="break-all text-xs text-crimson-600 hover:underline"
                    >
                      {getResumeShareLink(profileModal)}
                    </a>
                  </div>
                )}
                {profileModal.currentLocation && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-surface-600">Location</span>
                    <span className="font-medium text-navy-800">{profileModal.currentLocation}</span>
                  </div>
                )}
                {profileModal.education?.[0] && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-surface-600">Education</span>
                    <span className="max-w-[200px] text-right font-medium text-navy-800">
                      {profileModal.education[0].institution}
                      {profileModal.education[0].degree ? ` - ${profileModal.education[0].degree}` : ''}
                    </span>
                  </div>
                )}
                {profileModal.education?.[0]?.gpa && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-surface-600">GPA</span>
                    <span className="font-medium text-navy-800">{profileModal.education[0].gpa}</span>
                  </div>
                )}
                {profileModal.contactEmail && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-surface-600">Contact</span>
                    <span className="font-medium text-navy-800">{profileModal.contactEmail}</span>
                  </div>
                )}
                <div className="flex items-center justify-between text-sm">
                  <span className="text-surface-600">Status</span>
                  <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', profileModal.isOpenToWork ? 'bg-green-50 text-green-700' : 'bg-surface-100 text-surface-500')}>
                    {profileModal.isOpenToWork ? 'Open to work' : 'Not available'}
                  </span>
                </div>
                {profileModal.skills?.length > 0 && (
                  <div>
                    <span className="mb-2 block text-sm text-surface-600">Skills</span>
                    <div className="flex flex-wrap gap-1.5">
                      {profileModal.skills.map((skill: any) => (
                        <span key={skill.skill?.id ?? skill.skillId} className="rounded-full bg-surface-100 px-2.5 py-0.5 text-xs text-surface-600">
                          {skill.skill?.name ?? ''}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {profileModal.primaryResume?.pdfUrl && (
                  <div className="pt-1">
                    <a
                      href={profileModal.primaryResume.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        void trackCandidateResumeView.mutateAsync(profileModal.id).catch(() => null);
                      }}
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

      <div className="mb-6">
        <h1 className="text-xl font-bold text-navy-900">Talent Search</h1>
        <p className="mt-0.5 text-sm text-surface-500">
          {total > 0 ? `${total.toLocaleString('en-IN')} candidates found` : 'Search candidates by source, institute, and skills'}
        </p>
      </div>

      <div className="ia-card mb-5 p-4">
        <div className="mb-3 flex flex-wrap gap-2">
          {[
            { id: 'ALL', label: 'All Candidates', icon: Users },
            { id: 'DIRECT', label: 'Direct Candidates', icon: Search },
            { id: 'INSTITUTE', label: 'Institute Candidates', icon: Building2 },
          ].map((option) => (
            <button
              key={option.id}
              onClick={() => setCandidateCategory(option.id as 'ALL' | 'DIRECT' | 'INSTITUTE')}
              className={cn(
                'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
                candidateCategory === option.id
                  ? 'border-navy-800 bg-navy-800 text-white'
                  : 'border-surface-200 bg-white text-surface-600 hover:bg-surface-50',
              )}
            >
              <option.icon className="h-3.5 w-3.5" />
              {option.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex min-w-[240px] flex-1 items-center gap-2 rounded-lg border border-surface-200 bg-surface-50 px-3 py-2">
            <Search className="h-4 w-4 shrink-0 text-surface-400" />
            <input
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-surface-400"
              placeholder="Skills, college, or name..."
              value={search}
              onChange={(e) => setSearch(sanitizeSearchInput(e.target.value))}
            />
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-surface-200 bg-surface-50 px-3 py-2">
            <MapPin className="h-4 w-4 text-surface-400" />
            <input
              className="w-28 bg-transparent text-sm outline-none placeholder:text-surface-400"
              placeholder="Location"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
            />
          </div>
          {candidateCategory === 'INSTITUTE' && (
            <div className="flex min-w-[230px] items-center gap-2 rounded-lg border border-surface-200 bg-surface-50 px-3 py-2">
              <Building2 className="h-4 w-4 text-surface-400" />
              <select
                value={selectedInstituteId}
                onChange={(e) => setSelectedInstituteId(e.target.value)}
                className="w-full bg-transparent text-sm text-surface-700 outline-none"
              >
                <option value="">All institutes</option>
                {institutes.map((institute: any) => (
                  <option key={institute.id} value={institute.id}>
                    {institute.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={cn('rounded-lg border p-2 transition-colors', showFilters ? 'border-navy-400 bg-navy-50' : 'border-surface-200 hover:bg-surface-50')}
          >
            <SlidersHorizontal className={cn('h-4 w-4', showFilters ? 'text-navy-700' : 'text-surface-500')} />
          </button>
        </div>

        {showFilters && (
          <div className="mt-3 border-t border-surface-100 pt-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-surface-700">
              <input type="checkbox" checked={openToWorkOnly} onChange={(e) => setOpenToWorkOnly(e.target.checked)} className="rounded" />
              Open to work only
            </label>
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((index) => (
            <div key={index} className="ia-card flex animate-pulse gap-4 p-5">
              <div className="h-11 w-11 shrink-0 rounded-full bg-surface-100" />
              <div className="flex-1">
                <div className="mb-2 h-4 w-1/3 rounded bg-surface-100" />
                <div className="h-3 w-1/2 rounded bg-surface-100" />
              </div>
            </div>
          ))}
        </div>
      ) : candidates.length === 0 ? (
        <div className="py-12 text-center text-sm text-surface-400">No candidates found. Try a different search term.</div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-3">
            {candidates.map((candidate: any, index: number) => {
              const name = getCandidateName(candidate);
              const avatar = name.slice(0, 2).toUpperCase();
              const skills = candidate.skills?.slice(0, 4) ?? [];
              const educationLine = getEducationLine(candidate);
              const sourceLabel = candidate.sourceLabel ?? (candidate.candidateCategory === 'INSTITUTE' ? 'Institute Candidate' : 'Direct Candidate');

              return (
                <motion.div
                  key={candidate.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04 }}
                  className="ia-card p-5 transition-shadow hover:shadow-md"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-navy-700 text-sm font-bold text-white">
                      {avatar}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-base font-bold text-navy-900">{name}</span>
                            <span
                              className={cn(
                                'rounded-full px-2 py-0.5 text-xs font-medium',
                                candidate.candidateCategory === 'INSTITUTE' ? 'bg-blue-50 text-blue-700' : 'bg-surface-100 text-surface-600',
                              )}
                            >
                              {sourceLabel}
                            </span>
                            {candidate.isOpenToWork && (
                              <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">Open to work</span>
                            )}
                          </div>

                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-surface-600">
                            {educationLine && (
                              <>
                                <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                                <span>{educationLine}</span>
                              </>
                            )}
                            {candidate.currentLocation && (
                              <>
                                {educationLine && <span className="text-surface-300">-</span>}
                                <MapPin className="h-3.5 w-3.5 shrink-0" />
                                <span>{candidate.currentLocation}</span>
                              </>
                            )}
                          </div>

                          {candidate.institute?.name && (
                            <div className="mt-1 text-xs text-surface-500">Institute: {candidate.institute.name}</div>
                          )}
                          {candidate.contactEmail && (
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-surface-500">
                              <span>Contact: {candidate.contactEmail}</span>
                              {canSeeInternalReviewFlags && candidate.internalFlags?.needsVerificationReview && (
                                <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                                  Needs review
                                </span>
                              )}
                            </div>
                          )}
                          {candidate.headline && <div className="mt-0.5 text-xs text-surface-500">{candidate.headline}</div>}
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        {skills.map((skill: any) => (
                          <span key={skill.skill?.id ?? skill.skillId} className="rounded-full bg-surface-100 px-2.5 py-0.5 text-xs text-surface-600">
                            {skill.skill?.name ?? ''}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-end gap-2 border-t border-surface-50 pt-3">
                    <button
                      onClick={() => {
                        setProfileModal(candidate);
                        void trackCandidateProfileView.mutateAsync(candidate.id).catch(() => null);
                      }}
                      className="btn-secondary flex items-center gap-1.5 py-1.5 text-sm"
                    >
                      <Eye className="h-3.5 w-3.5" /> View Profile
                    </button>
                    {candidate.user?.id && (
                      <Link href={`/employer/messages?participantId=${candidate.user.id}`} className="btn-primary flex items-center gap-1.5 py-1.5 text-sm">
                        <MessageSquare className="h-3.5 w-3.5" /> Message
                      </Link>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>

        </div>
      )}

      {shouldShowPagination && (
        <div className="mt-6 border-t border-surface-200 bg-white/80 pt-4">
          <div className="ia-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm text-surface-600">
              Showing {Math.min((currentPage - 1) * PAGE_SIZE + 1, total)}-{Math.min(currentPage * PAGE_SIZE, total)} of {total.toLocaleString('en-IN')} candidates
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                disabled={currentPage === 1}
                className="btn-secondary inline-flex items-center gap-1.5 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Previous
              </button>
              <div className="min-w-[110px] text-center text-sm font-medium text-navy-800">
                Page {currentPage} of {totalPages}
              </div>
              <button
                onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                disabled={currentPage === totalPages}
                className="btn-secondary inline-flex items-center gap-1.5 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
