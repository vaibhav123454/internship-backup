'use client'

import { FormEvent, useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import {
  MapPin,
  Clock,
  IndianRupee,
  Bookmark,
  BookmarkCheck,
  Share2,
  Users,
  Eye,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Zap,
  ArrowLeft,
  ExternalLink,
  Loader2,
  Building2,
  Star,
} from 'lucide-react'
import Link from 'next/link'
import { PublicHeader } from '@/components/layout/public-header'
import { PublicFooter } from '@/components/layout/public-footer'
import { useOpportunity } from '@/hooks/use-opportunities'
import { useApply } from '@/hooks/use-applications'
import { useAuthStore } from '@/store/auth.store'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api'
import { cn, timeAgo, formatDate } from '@/lib/utils'
import { toast } from 'sonner'
import {
  mergeSavedJobsResponse,
  mergeSavedJobsItems,
  normalizeSavedJobsResponse,
  readSavedJobsCache,
  writeSavedJobsCache,
  invalidateSavedJobsViews,
} from '@/lib/saved-jobs-cache'

function useSaveOpportunity() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ opportunityId }: { opportunityId: string; opportunity: any }) =>
      apiClient.post(`/users/me/saved-opportunities/${opportunityId}`, {}),
    onMutate: async (variables) => {
      await qc.cancelQueries({ queryKey: ['saved-jobs'] })
      const previous = qc.getQueryData(['saved-jobs'])
      const currentItems = normalizeSavedJobsResponse(previous)
      const nextItem = {
        id: `saved-${variables.opportunityId}`,
        opportunityId: variables.opportunityId,
        savedAt: new Date().toISOString(),
        opportunity: variables.opportunity,
      }
      const nextItems = mergeSavedJobsItems([nextItem], currentItems)
      writeSavedJobsCache(nextItems)
      qc.setQueryData(['saved-jobs'], mergeSavedJobsResponse(previous, nextItems))
      return { previous }
    },
    onSuccess: (_response, variables) => {
      qc.setQueryData(['saved-jobs'], (previous: any) => {
        const currentItems = normalizeSavedJobsResponse(previous)
        const nextItem = {
          id: `saved-${variables.opportunityId}`,
          opportunityId: variables.opportunityId,
          savedAt: new Date().toISOString(),
          opportunity: variables.opportunity,
        }
        const nextItems = mergeSavedJobsItems([nextItem], currentItems)
        writeSavedJobsCache(nextItems)
        return mergeSavedJobsResponse(previous, nextItems)
      })
      void invalidateSavedJobsViews(qc)
      toast.success('Job saved')
    },
    onError: (err: any, _variables, context) => {
      const fallbackItems = normalizeSavedJobsResponse(context?.previous)
      writeSavedJobsCache(fallbackItems)
      qc.setQueryData(['saved-jobs'], context?.previous ?? fallbackItems)
      toast.error(err?.response?.data?.message ?? 'Failed to save')
    },
  })
}

function useUnsaveOpportunity() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (opportunityId: string) =>
      apiClient.delete(`/users/me/saved-opportunities/${opportunityId}`),
    onMutate: async (opportunityId) => {
      await qc.cancelQueries({ queryKey: ['saved-jobs'] })
      const previous = qc.getQueryData(['saved-jobs'])
      const currentItems = normalizeSavedJobsResponse(previous)
      const nextItems = currentItems.filter(
        (item: any) => (item?.opportunityId ?? item?.opportunity?.id ?? item?.id) !== opportunityId
      )
      writeSavedJobsCache(nextItems)
      qc.setQueryData(['saved-jobs'], mergeSavedJobsResponse(previous, nextItems))
      return { previous }
    },
    onSuccess: (_response, opportunityId) => {
      qc.setQueryData(['saved-jobs'], (previous: any) => {
        const currentItems = normalizeSavedJobsResponse(previous)
        const nextItems = currentItems.filter(
          (item: any) => (item?.opportunityId ?? item?.opportunity?.id ?? item?.id) !== opportunityId
        )
        writeSavedJobsCache(nextItems)
        return mergeSavedJobsResponse(previous, nextItems)
      })
      void invalidateSavedJobsViews(qc)
      toast.success('Removed from saved')
    },
    onError: (err: any, _opportunityId, context) => {
      const fallbackItems = normalizeSavedJobsResponse(context?.previous)
      writeSavedJobsCache(fallbackItems)
      qc.setQueryData(['saved-jobs'], context?.previous ?? fallbackItems)
      toast.error(err?.response?.data?.message ?? 'Failed to remove')
    },
  })
}

export default function OpportunityDetailPage() {
  const { slug } = useParams()
  const router = useRouter()
  const { isAuthenticated, hasHydrated } = useAuthStore()
  const apply = useApply()
  const saveJob = useSaveOpportunity()
  const unsaveJob = useUnsaveOpportunity()
  const [mounted, setMounted] = useState(false)
  const [bookmarked, setBookmarked] = useState(false)
  const [showApplyModal, setShowApplyModal] = useState(false)
  const [coverLetter, setCoverLetter] = useState('')
  const [hasApplied, setHasApplied] = useState(false)

  const { data: oppRes, isLoading } = useOpportunity(slug as string)
  const opp: any = (oppRes as any)?.data

  useEffect(() => {
    setMounted(true)
  }, [])

  const hasToken = useMemo(() => {
    if (typeof window === 'undefined') return false
    return !!window.localStorage.getItem('access_token')
  }, [mounted])

  const canUseAuthenticatedActions = mounted && (hasToken || (hasHydrated && isAuthenticated))
  const { data: profileResponse } = useQuery({
    queryKey: ['public-opportunity-profile'],
    queryFn: () => apiClient.get('/users/me'),
    enabled: canUseAuthenticatedActions,
    staleTime: 60 * 1000,
  })
  const profile = (profileResponse as any)?.data ?? profileResponse ?? null
  const candidateResumes = Array.isArray(profile?.candidateProfile?.resumes)
    ? profile.candidateProfile.resumes.filter((resume: any) => resume && (resume.pdfUrl || resume.url))
    : []
  const primaryResume = candidateResumes.find((resume: any) => resume.isDefault) ?? candidateResumes[0] ?? null

  useEffect(() => {
    const cachedItems = readSavedJobsCache()
    const cachedMatch = cachedItems.some(
      (item: any) => (item?.opportunityId ?? item?.opportunity?.id ?? item?.id) === opp?.id
    )

    if (cachedMatch && !showApplyModal) {
      setBookmarked(true)
    }
  }, [opp?.id, showApplyModal])

  useEffect(() => {
    if (opp?.isSaved !== undefined && !showApplyModal) {
      setBookmarked(!!opp.isSaved)
    }
  }, [opp?.isSaved, showApplyModal])

  const daysLeft = opp?.applicationDeadline
    ? Math.ceil((new Date(opp.applicationDeadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null
  const isDeadlineExpired = Boolean(
    opp?.applicationDeadline && new Date(opp.applicationDeadline).getTime() < Date.now()
  )

  const handleApply = () => {
    if (isDeadlineExpired) {
      return
    }
    if (!canUseAuthenticatedActions) {
      router.push('/auth/login?redirect=/opportunities/' + slug)
      return
    }
    if (hasApplied) {
      toast.error('You have already applied to this opportunity')
      router.push('/candidate/applications')
      return
    }
    if (!primaryResume?.id) {
      toast.error('Please upload your resume first')
      router.push('/candidate/resume')
      return
    }
    setShowApplyModal(true)
  }

  const submitApplication = (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault()
    if (apply.isPending || !opp?.id) return

    apply.mutate(
      { opportunityId: opp.id, coverLetter, resumeId: primaryResume?.id },
      {
        onSuccess: () => {
          setHasApplied(true)
          setShowApplyModal(false)
          setCoverLetter('')
          router.push('/candidate/applications')
        },
        onError: (err: any) => {
          if (err?.response?.data?.message === 'Please upload your resume first') {
            toast.error('Please upload your resume first')
            setShowApplyModal(false)
            router.push('/candidate/resume')
            return
          }
          if (err?.response?.status === 409) {
            setHasApplied(true)
            setShowApplyModal(false)
            toast.error('You have already applied to this opportunity')
            router.push('/candidate/applications')
          }
        },
      }
    )
  }

  const toggleBookmark = () => {
    if (!canUseAuthenticatedActions) {
      router.push('/auth/login?redirect=/opportunities/' + slug)
      return
    }
    if (bookmarked) {
      unsaveJob.mutate(opp.id, { onSuccess: () => setBookmarked(false) })
    } else {
      saveJob.mutate(
        {
          opportunityId: opp.id,
          opportunity: opp,
        },
        { onSuccess: () => setBookmarked(true) }
      )
    }
  }

  const company = opp?.company ?? {}
  const companyHref = company?.slug ? `/companies/${company.slug}` : null
  const skills: string[] = (opp?.skills ?? []).map((s: any) => s.skill?.name ?? s.name ?? s)
  const locations: any[] = Array.isArray(opp?.locations) ? opp.locations : []
  const stipend = opp?.stipendAmount
    ? `₹${Number(opp.stipendAmount).toLocaleString('en-IN')}/mo`
    : opp?.salaryMin
    ? `₹${(Number(opp.salaryMin) / 100000).toFixed(1)} LPA`
    : null
  const applicationCount = opp?._count?.applications ?? opp?.applicationCount ?? 0

  // Parse requirements/benefits — stored as plain text in DB
  const requirementLines: string[] = opp?.requirements
    ? opp.requirements.split('\n').map((l: string) => l.trim()).filter(Boolean)
    : []
  const benefitLines: string[] = opp?.benefits
    ? opp.benefits.split('\n').map((l: string) => l.trim()).filter(Boolean)
    : []

  if (isLoading) {
    return (
      <>
        <PublicHeader />
        <div className="min-h-screen bg-gray-50 pt-16 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
        </div>
        <PublicFooter />
      </>
    )
  }

  if (!opp) {
    return (
      <>
        <PublicHeader />
        <div className="min-h-screen bg-gray-50 pt-16 flex flex-col items-center justify-center gap-4">
          <p className="text-gray-600 font-semibold">Opportunity not found</p>
          <Link href="/opportunities" className="btn-primary text-sm">Browse Opportunities</Link>
        </div>
        <PublicFooter />
      </>
    )
  }

  return (
    <>
      <PublicHeader />
      <div className="min-h-screen bg-gray-50 pt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-6 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to opportunities
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Header card */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="ia-card"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-start gap-4">
                    <div className="w-14 h-14 rounded-xl bg-gray-100 flex items-center justify-center font-bold text-gray-700 text-lg flex-shrink-0 overflow-hidden">
                      {company.logoUrl
                        ? <img src={company.logoUrl} alt="" className="w-full h-full object-cover" />
                        : (company.name ?? 'C').slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h1 className="text-xl font-bold text-gray-900 mb-1">{opp.title}</h1>
                      <div className="flex items-center gap-2">
                        {companyHref ? (
                          <Link href={companyHref} className="text-sm font-medium text-[#C41E3A] hover:underline">
                            {company.name}
                          </Link>
                        ) : (
                          <span className="text-sm font-medium text-[#C41E3A]">{company.name}</span>
                        )}
                        {company.rating && (
                          <>
                            <span className="text-gray-300">·</span>
                            <div className="flex items-center gap-1">
                              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                              <span className="text-sm text-gray-600">{Number(company.rating).toFixed(1)}</span>
                              {company.reviewCount > 0 && (
                                <span className="text-xs text-gray-400">({company.reviewCount.toLocaleString()})</span>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={toggleBookmark}
                      disabled={saveJob.isPending || unsaveJob.isPending}
                      className="p-2 rounded-lg border border-gray-200 hover:border-gray-300 transition-colors disabled:opacity-50"
                    >
                      {bookmarked
                        ? <BookmarkCheck className="w-4 h-4 text-[#C41E3A]" />
                        : <Bookmark className="w-4 h-4 text-gray-500" />}
                    </button>
                    <button className="p-2 rounded-lg border border-gray-200 hover:border-gray-300 transition-colors">
                      <Share2 className="w-4 h-4 text-gray-500" />
                    </button>
                  </div>
                </div>

                {/* Quick stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-gray-100 mb-4">
                  {stipend && (
                    <div>
                      <p className="text-xs text-gray-500 mb-0.5">Stipend</p>
                      <p className="text-sm font-semibold text-gray-900 flex items-center gap-0.5">
                        <IndianRupee className="w-3.5 h-3.5" />
                        {stipend.replace('₹', '')}
                      </p>
                    </div>
                  )}
                  {opp.duration && (
                    <div>
                      <p className="text-xs text-gray-500 mb-0.5">Duration</p>
                      <p className="text-sm font-semibold text-gray-900 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-gray-400" />
                        {opp.duration}
                      </p>
                    </div>
                  )}
                  {locations[0] && (
                    <div>
                      <p className="text-xs text-gray-500 mb-0.5">Location</p>
                      <p className="text-sm font-semibold text-gray-900 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-gray-400" />
                        {locations[0].city ?? locations[0]}
                      </p>
                    </div>
                  )}
                  <div>
                    <p className="text-xs text-gray-500 mb-0.5">Openings</p>
                    <p className="text-sm font-semibold text-gray-900 flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-gray-400" />
                      {opp.openings ?? 1} positions
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 text-xs text-gray-500">
                  {opp.viewCount > 0 && (
                    <span className="flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5" />
                      {opp.viewCount.toLocaleString()} views
                    </span>
                  )}
                  {applicationCount > 0 && (
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      {applicationCount} applications
                    </span>
                  )}
                  {opp.applicationDeadline && (
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      Deadline: {formatDate(opp.applicationDeadline)}
                    </span>
                  )}
                  {daysLeft !== null && daysLeft <= 7 && daysLeft >= 0 && (
                    <span className="flex items-center gap-1 text-red-600 font-medium">
                      <AlertCircle className="w-3.5 h-3.5" />
                      {daysLeft} days left!
                    </span>
                  )}
                </div>
              </motion.div>

              {/* Description */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="ia-card"
              >
                <h2 className="text-base font-bold text-gray-900 mb-4">About the Role</h2>
                <div className="prose prose-sm max-w-none text-gray-700 leading-relaxed whitespace-pre-line">
                  {opp.description}
                </div>
              </motion.div>

              {/* Requirements */}
              {requirementLines.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 }}
                  className="ia-card"
                >
                  <h2 className="text-base font-bold text-gray-900 mb-4">Requirements</h2>
                  <ul className="space-y-2">
                    {requirementLines.map((req, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm text-gray-700">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                        {req}
                      </li>
                    ))}
                  </ul>
                </motion.div>
              )}

              {/* Benefits */}
              {benefitLines.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="ia-card"
                >
                  <h2 className="text-base font-bold text-gray-900 mb-4">Perks & Benefits</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {benefitLines.map((perk, i) => (
                      <div key={i} className="flex items-center gap-2.5 text-sm text-gray-700">
                        <div className="w-1.5 h-1.5 rounded-full bg-[#C41E3A] flex-shrink-0" />
                        {perk}
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Skills required */}
              {skills.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25 }}
                  className="ia-card"
                >
                  <h2 className="text-base font-bold text-gray-900 mb-4">Skills Required</h2>
                  <div className="flex flex-wrap gap-2">
                    {skills.map((skill) => (
                      <span
                        key={skill}
                        className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </motion.div>
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-5">
              {/* Apply card */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="ia-card sticky top-24"
              >
                {opp.aiScore && opp.aiScore >= 80 && (
                  <div className="flex items-center gap-2 p-3 bg-emerald-50 rounded-xl mb-4">
                    <Zap className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <div>
                      <p className="text-xs font-semibold text-emerald-800">
                        {opp.aiScore}% AI Match Score
                      </p>
                      <p className="text-xs text-emerald-600">Great fit for your profile!</p>
                    </div>
                  </div>
                )}

                <button
                  onClick={handleApply}
                  disabled={apply.isPending || hasApplied || isDeadlineExpired}
                  className={cn(
                    'w-full text-base py-3 mb-3',
                    isDeadlineExpired
                      ? 'cursor-not-allowed rounded-xl border border-surface-300 bg-surface-300 text-surface-600'
                      : 'btn-primary'
                  )}
                >
                  {hasApplied ? 'Already Applied' : 'Apply Now'}
                </button>
                <button
                  onClick={toggleBookmark}
                  disabled={saveJob.isPending || unsaveJob.isPending}
                  className="btn-outline w-full mb-4 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {bookmarked ? (
                    <><BookmarkCheck className="w-4 h-4" /> Saved</>
                  ) : (
                    <><Bookmark className="w-4 h-4" /> Save for later</>
                  )}
                </button>

                <div className="space-y-2.5 text-sm">
                  {opp.publishedAt && (
                    <div className="flex items-center justify-between text-gray-600">
                      <span>Posted</span>
                      <span className="font-medium text-gray-900">{timeAgo(opp.publishedAt)}</span>
                    </div>
                  )}
                  {opp.applicationDeadline && (
                    <div className="flex items-center justify-between text-gray-600">
                      <span>Deadline</span>
                      <span className={`font-medium ${daysLeft !== null && daysLeft <= 7 ? 'text-red-600' : 'text-gray-900'}`}>
                        {formatDate(opp.applicationDeadline)}
                      </span>
                    </div>
                  )}
                  {applicationCount > 0 && (
                    <div className="flex items-center justify-between text-gray-600">
                      <span>Applications</span>
                      <span className="font-medium text-gray-900">{applicationCount}</span>
                    </div>
                  )}
                </div>
              </motion.div>

              {/* Company card */}
              {company.name && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 }}
                  className="ia-card"
                >
                  <h3 className="text-sm font-bold text-gray-900 mb-3">About {company.name}</h3>
                  {company.description && (
                    <p className="text-xs text-gray-600 leading-relaxed mb-3 line-clamp-4">
                      {company.description}
                    </p>
                  )}
                  <div className="space-y-2 text-xs text-gray-500">
                    {company.industry && (
                      <div className="flex items-center gap-2">
                        <Building2 className="w-3.5 h-3.5" />
                        {typeof company.industry === 'object' ? company.industry?.name : company.industry}
                      </div>
                    )}
                    {company.companySize && (
                      <div className="flex items-center gap-2">
                        <Users className="w-3.5 h-3.5" />
                        {company.companySize}
                      </div>
                    )}
                  </div>
                  {company.websiteUrl && (
                    <a
                      href={company.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-xs text-[#C41E3A] mt-3 hover:underline font-medium"
                    >
                      Visit website
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {companyHref && (
                    <Link
                      href={companyHref}
                      className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-navy-700 hover:text-crimson-600"
                    >
                      View company profile
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  )}
                </motion.div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Apply Modal */}
      {showApplyModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <motion.form
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-xl"
            onSubmit={submitApplication}
          >
            <h3 className="text-lg font-bold text-gray-900 mb-1">Apply to {opp.title}</h3>
            <p className="text-sm text-gray-500 mb-4">{company.name}</p>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Cover Letter{' '}
                <span className="text-gray-400 font-normal">(optional)</span>
              </label>
              <textarea
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                rows={5}
                maxLength={500}
                placeholder="Tell the employer why you're interested and what makes you a great fit..."
                className="ia-input resize-none"
              />
              <p className="text-xs text-gray-400 mt-1">
                {coverLetter.length}/500 characters
              </p>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowApplyModal(false)}
                className="btn-outline flex-1"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={apply.isPending}
                className="btn-primary flex-1 flex items-center justify-center gap-2"
              >
                {apply.isPending ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Submitting...</>
                ) : (
                  'Submit Application'
                )}
              </button>
            </div>
          </motion.form>
        </div>
      )}

      <PublicFooter />
    </>
  )
}
