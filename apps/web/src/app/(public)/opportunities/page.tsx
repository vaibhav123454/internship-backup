'use client'

export const dynamic = 'force-dynamic'

import { Suspense, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search,
  SlidersHorizontal,
  MapPin,
  Clock,
  IndianRupee,
  Bookmark,
  BookmarkCheck,
  X,
  Loader2,
  Briefcase,
  Zap,
} from 'lucide-react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { PublicHeader } from '@/components/layout/public-header'
import { PublicFooter } from '@/components/layout/public-footer'
import { useOpportunities } from '@/hooks/use-opportunities'
import { resolveAssetUrl } from '@/lib/assets'
import { formatSalaryRange, timeAgo, OPPORTUNITY_TYPE_LABELS, WORK_MODE_LABELS } from '@/lib/utils'

const OPPORTUNITY_TYPES = [
  { value: '', label: 'All Types' },
  { value: 'INTERNSHIP', label: 'Internships' },
  { value: 'FULL_TIME', label: 'Full-time Jobs' },
  { value: 'PART_TIME', label: 'Part-time' },
  { value: 'CONTRACT', label: 'Contract' },
  { value: 'FREELANCE', label: 'Freelance' },
]

const WORK_MODES = [
  { value: '', label: 'Any Mode' },
  { value: 'REMOTE', label: 'Remote' },
  { value: 'HYBRID', label: 'Hybrid' },
  { value: 'ONSITE', label: 'On-site' },
]

const TYPE_COLORS: Record<string, string> = {
  INTERNSHIP: 'tag-internship',
  FULL_TIME: 'tag-full-time',
  PART_TIME: 'bg-orange-100 text-orange-700',
  CONTRACT: 'bg-purple-100 text-purple-700',
  FREELANCE: 'bg-teal-100 text-teal-700',
  FRESHER_JOB: 'tag-full-time',
}

const WORK_MODE_BADGE: Record<string, string> = {
  REMOTE: 'tag-remote',
  HYBRID: 'tag-hybrid',
  ONSITE: 'tag-on-site',
}

function OpportunitiesPageInner() {
  const searchParams = useSearchParams()

  const [search, setSearch] = useState(searchParams.get('q') ?? '')
  const [type, setType] = useState(searchParams.get('type') ?? '')
  const [workMode, setWorkMode] = useState(searchParams.get('workMode') ?? '')
  const [showFilters, setShowFilters] = useState(false)
  const [page, setPage] = useState(1)

  const { data, isLoading, isError } = useOpportunities({
    search: search || undefined,
    type: type || undefined,
    workMode: workMode || undefined,
    sortBy: 'createdAt',
    sortOrder: 'desc',
    page,
    limit: 12,
  })

  const opportunities: any[] = (data as any)?.data ?? []
  const meta = (data as any)?.meta ?? { total: 0, totalPages: 1 }

  return (
    <>
      <PublicHeader />

      <div className="min-h-screen bg-gray-50 pt-16">
        {/* Search bar */}
        <div className="bg-white border-b border-gray-200 sticky top-16 z-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex gap-3 items-center">
              <div className="flex-1 relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                  placeholder="Search by title, company, skill..."
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#C41E3A] focus:ring-2 focus:ring-[#C41E3A]/10"
                />
              </div>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
                  showFilters
                    ? 'border-[#C41E3A] bg-red-50 text-[#C41E3A]'
                    : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                Filters
                {(type || workMode) && (
                  <span className="w-5 h-5 rounded-full bg-[#C41E3A] text-white text-xs flex items-center justify-center">
                    {[type, workMode].filter(Boolean).length}
                  </span>
                )}
              </button>
            </div>

            <AnimatePresence>
              {showFilters && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="pt-4 flex flex-wrap gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">Type:</span>
                      <div className="flex gap-2 flex-wrap">
                        {OPPORTUNITY_TYPES.map((t) => (
                          <button
                            key={t.value}
                            onClick={() => { setType(t.value); setPage(1) }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                              type === t.value
                                ? 'bg-[#0D1B2A] text-white'
                                : 'bg-white border border-gray-200 text-gray-600 hover:border-gray-300'
                            }`}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">Mode:</span>
                      <div className="flex gap-2">
                        {WORK_MODES.map((m) => (
                          <button
                            key={m.value}
                            onClick={() => { setWorkMode(m.value); setPage(1) }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                              workMode === m.value
                                ? 'bg-[#0D1B2A] text-white'
                                : 'bg-white border border-gray-200 text-gray-600 hover:border-gray-300'
                            }`}
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    {(type || workMode) && (
                      <button
                        onClick={() => { setType(''); setWorkMode(''); setPage(1) }}
                        className="flex items-center gap-1 text-xs text-red-600 hover:text-red-700 font-medium"
                      >
                        <X className="w-3 h-3" />
                        Clear filters
                      </button>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-between mb-6">
            <p className="text-sm text-gray-600">
              {isLoading ? 'Loading...' : (
                <>Showing <span className="font-semibold text-gray-900">{meta.total}</span> opportunities</>
              )}
            </p>
          </div>

          {isLoading && (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-[#C41E3A]" />
            </div>
          )}

          {isError && (
            <div className="text-center py-20">
              <p className="text-gray-500 text-sm">Failed to load opportunities. Please try again.</p>
            </div>
          )}

          {!isLoading && !isError && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {opportunities.map((opp: any, i: number) => {
                  const companyHref = opp.company?.slug ? `/companies/${opp.company.slug}` : null;
                  const companyLogoUrl = resolveAssetUrl(opp.company?.logoUrl);

                  return (
                  <motion.div
                    key={opp.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="ia-card hover:shadow-card-md transition-all group p-5"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center font-bold text-gray-700 text-sm flex-shrink-0 overflow-hidden">
                          {companyLogoUrl ? (
                            <img src={companyLogoUrl} alt="" className="w-full h-full object-cover" />
                          ) : (
                            (opp.company?.name?.slice(0, 2).toUpperCase() ?? '??')
                          )}
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900 text-sm leading-tight line-clamp-1 group-hover:text-[#C41E3A] transition-colors">
                            {opp.title}
                          </h3>
                          {companyHref ? (
                            <Link href={companyHref} className="mt-0.5 block text-xs text-gray-500 transition-colors hover:text-[#C41E3A]">
                              {opp.company?.name}
                            </Link>
                          ) : (
                            <p className="text-xs text-gray-500 mt-0.5">{opp.company?.name}</p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 mb-3">
                      <span className={`tag text-xs ${TYPE_COLORS[opp.type] ?? 'bg-gray-100 text-gray-600'}`}>
                        {OPPORTUNITY_TYPE_LABELS[opp.type as keyof typeof OPPORTUNITY_TYPE_LABELS] ?? opp.type}
                      </span>
                      <span className={`tag text-xs ${WORK_MODE_BADGE[opp.workMode] ?? 'bg-gray-100 text-gray-600'}`}>
                        {WORK_MODE_LABELS[opp.workMode as keyof typeof WORK_MODE_LABELS] ?? opp.workMode}
                      </span>
                      {opp.isFeatured && (
                        <span className="tag text-xs bg-amber-100 text-amber-700">Featured</span>
                      )}
                    </div>

                    <div className="space-y-1.5 mb-3">
                      {opp.locations?.[0] && (
                        <div className="flex items-center gap-1.5 text-xs text-gray-500">
                          <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                          {opp.locations[0].city}
                          {opp.locations[0].state ? `, ${opp.locations[0].state}` : ''}
                        </div>
                      )}
                      <div className="flex items-center gap-3 text-xs text-gray-500">
                        {(opp.salaryMin || opp.salaryMax) && (
                          <span className="flex items-center gap-1">
                            <IndianRupee className="w-3.5 h-3.5" />
                            {formatSalaryRange(opp.salaryMin, opp.salaryMax, opp.type === 'INTERNSHIP')}
                          </span>
                        )}
                        {opp.duration && (
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            {opp.duration}
                          </span>
                        )}
                      </div>
                    </div>

                    {opp.skills?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {opp.skills.slice(0, 3).map((s: any) => (
                          <span key={s.skill?.id ?? s.skillId} className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded-md text-xs">
                            {s.skill?.name ?? s.name}
                          </span>
                        ))}
                        {opp.skills.length > 3 && (
                          <span className="px-2 py-0.5 bg-gray-100 text-gray-500 rounded-md text-xs">
                            +{opp.skills.length - 3}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                      <div className="flex items-center gap-3">
                        {opp.publishedAt && (
                          <span className="text-xs text-gray-400">{timeAgo(opp.publishedAt)}</span>
                        )}
                        {opp.applicationCount > 0 && (
                          <span className="text-xs text-gray-400">{opp.applicationCount} applied</span>
                        )}
                      </div>
                      <Link
                        href={`/opportunities/${opp.slug}`}
                        className="text-xs font-semibold text-[#C41E3A] hover:text-[#a01830] transition-colors"
                      >
                        View →
                      </Link>
                    </div>
                  </motion.div>
                  );
                })}
              </div>

              {opportunities.length === 0 && (
                <div className="text-center py-20">
                  <Briefcase className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-700 mb-2">No opportunities found</h3>
                  <p className="text-gray-500 text-sm">Try adjusting your search or filters</p>
                </div>
              )}

              {meta.totalPages > 1 && (
                <div className="flex justify-center mt-10 gap-2">
                  {Array.from({ length: Math.min(meta.totalPages, 10) }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                        page === p
                          ? 'bg-[#C41E3A] text-white'
                          : 'bg-white border border-gray-200 text-gray-700 hover:border-gray-300'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <PublicFooter />
    </>
  )
}

export default function OpportunitiesPage() {
  return (
    <Suspense>
      <OpportunitiesPageInner />
    </Suspense>
  )
}
