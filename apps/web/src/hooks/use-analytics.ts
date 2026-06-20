'use client'

import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/lib/api'

type SidebarRole = 'candidate' | 'employer' | 'institute' | 'admin'
const TERMINAL_APPLICATION_STATUSES = new Set([
  'OFFER_ACCEPTED',
  'OFFER_DECLINED',
  'HIRED',
  'REJECTED',
  'WITHDRAWN',
])
const ACTIVE_EMPLOYER_JOB_STATUSES = new Set(['DRAFT', 'PENDING_APPROVAL', 'PENDING', 'REJECTED', 'PAUSED'])
const CLOSED_INTERVIEW_STATUSES = new Set(['COMPLETED', 'CANCELLED', 'NO_SHOW'])
const ACTIVE_APPLICATION_STATUSES = [
  'APPLIED',
  'UNDER_REVIEW',
  'SHORTLISTED',
  'ASSESSMENT_PENDING',
  'INTERVIEW_SCHEDULED',
  'INTERVIEW_COMPLETED',
  'ON_HOLD',
  'OFFER_EXTENDED',
]

const unwrap = (res: any) => res?.data ?? res
const asArray = (value: any) => {
  if (Array.isArray(value)) return value
  if (Array.isArray(value?.data)) return value.data
  if (Array.isArray(value?.items)) return value.items
  if (Array.isArray(value?.results)) return value.results
  return []
}

function normalizeVerification(item: any, entityType: 'Company' | 'Institute') {
  if (!item || typeof item !== 'object') return null

  return {
    ...item,
    id: String(item.id ?? ''),
    name: String(item.name ?? 'Unnamed'),
    entityType,
    verificationStatus: String(item.verificationStatus ?? 'UNVERIFIED'),
    instituteType: item.instituteType ? String(item.instituteType) : '',
    createdAt: item.createdAt ? String(item.createdAt) : '',
  }
}

function sumActiveApplications(statusMap: Record<string, number> | undefined) {
  const entries = Object.entries(statusMap ?? {})
  return entries.reduce((sum, [status, count]) => {
    return TERMINAL_APPLICATION_STATUSES.has(status) ? sum : sum + Number(count ?? 0)
  }, 0)
}

function pickApplicationStatusCounts(statusMap: Record<string, number> | undefined) {
  return ACTIVE_APPLICATION_STATUSES.reduce<Record<string, number>>((acc, status) => {
    const count = Number(statusMap?.[status] ?? 0)
    if (count > 0) {
      acc[status] = count
    }
    return acc
  }, {})
}

function normalizeInterviewCollection(value: any) {
  if (Array.isArray(value)) return value
  if (Array.isArray(value?.data)) return value.data
  return []
}

function extractMetaTotal(value: any) {
  const directTotal = Number(value?.meta?.total)
  if (Number.isFinite(directTotal)) return directTotal

  const nestedTotal = Number(value?.data?.meta?.total)
  if (Number.isFinite(nestedTotal)) return nestedTotal

  return asArray(value).length
}

function getEffectiveInterviewStatus(interview: any) {
  const rawStatus = String(interview?.status ?? '').toUpperCase()
  const scheduledAt = interview?.scheduledAt ? new Date(interview.scheduledAt) : null
  const isPast = !!scheduledAt && !Number.isNaN(scheduledAt.getTime()) && scheduledAt.getTime() < Date.now()

  if (isPast && ['SCHEDULED', 'CONFIRMED'].includes(rawStatus)) {
    return 'COMPLETED'
  }

  return rawStatus || 'UNKNOWN'
}

export function useCandidateAnalytics() {
  return useQuery({
    queryKey: ['analytics', 'candidate'],
    queryFn: async () => unwrap(await apiClient.get('/analytics/candidate')),
    staleTime: 2 * 60 * 1000,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  })
}

export function useCandidateDashboard() {
  return useQuery({
    queryKey: ['analytics', 'candidate', 'dashboard'],
    queryFn: async () => unwrap(await apiClient.get('/users/me/dashboard')),
    staleTime: 2 * 60 * 1000,
  })
}

export function useEmployerAnalytics() {
  return useQuery({
    queryKey: ['analytics', 'employer'],
    queryFn: async () => unwrap(await apiClient.get('/analytics/employer')),
    staleTime: 2 * 60 * 1000,
  })
}

export function useInstituteAnalytics() {
  return useQuery({
    queryKey: ['analytics', 'institute'],
    queryFn: async () => unwrap(await apiClient.get('/analytics/institute')),
    staleTime: 2 * 60 * 1000,
  })
}

export function useAdminStats(enabled = true) {
  return useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: async () => unwrap(await apiClient.get('/admin/stats')),
    enabled,
    staleTime: 60 * 1000,
    refetchInterval: 30 * 1000,
    refetchOnWindowFocus: true,
  })
}

export function useAdminGrowthMetrics(days = 30) {
  return useQuery({
    queryKey: ['admin', 'growth', days],
    queryFn: async () => unwrap(await apiClient.get('/admin/growth-metrics', { params: { days } })),
    staleTime: 5 * 60 * 1000,
  })
}

export function useAdminVerifications(filters: { page?: number; limit?: number; status?: string } = {}) {
  return useQuery({
    queryKey: ['admin', 'verifications', filters],
    queryFn: async () => {
      const rawResponse: any = await apiClient.get('/admin/verifications', { params: filters })
      const payload =
        rawResponse?.meta || rawResponse?.data?.meta
          ? rawResponse
          : { data: unwrap(rawResponse), meta: rawResponse?.meta }
      const rows = asArray(payload).map((item: any) =>
        normalizeVerification(item, item?.entityType === 'Institute' ? 'Institute' : 'Company')
      )
      const meta = payload?.meta ?? payload?.data?.meta

      return {
        data: rows.filter(Boolean),
        meta: meta ?? {
          total: rows.length,
          page: filters.page ?? 1,
          limit: filters.limit ?? rows.length,
          totalPages: 1,
        },
      }
    },
    staleTime: 60 * 1000,
  })
}

export function useAdminAuditLogs(filters: { page?: number; limit?: number; action?: string } = {}) {
  return useQuery({
    queryKey: ['admin', 'audit-logs', filters],
    queryFn: async () => unwrap(await apiClient.get('/admin/audit-logs', { params: filters })),
    staleTime: 30 * 1000,
  })
}

export function useSidebarCounts(role: SidebarRole) {
  const isCandidate = role === 'candidate'
  const isEmployer = role === 'employer'
  const isInstitute = role === 'institute'
  const isAdmin = role === 'admin'
  const liveRefetchInterval = 5 * 1000
  const liveStaleTime = 15 * 1000

  const candidateAnalyticsQuery = useQuery({
    queryKey: ['sidebar-counts', 'candidate', 'analytics'],
    queryFn: async () => unwrap(await apiClient.get('/analytics/candidate')),
    enabled: isCandidate,
    staleTime: liveStaleTime,
    refetchInterval: liveRefetchInterval,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  })

  const candidateDashboardQuery = useQuery({
    queryKey: ['sidebar-counts', 'candidate', 'dashboard'],
    queryFn: async () => unwrap(await apiClient.get('/users/me/dashboard')),
    enabled: isCandidate,
    staleTime: liveStaleTime,
    refetchInterval: liveRefetchInterval,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  })

  const candidateOpportunitiesQuery = useQuery({
    queryKey: ['sidebar-counts', 'candidate', 'opportunities'],
    queryFn: async () => await apiClient.get('/opportunities', { params: { page: 1, limit: 1 } }),
    enabled: isCandidate,
    staleTime: liveStaleTime,
    refetchInterval: liveRefetchInterval,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  })

  const candidateOnboardingsQuery = useQuery({
    queryKey: ['sidebar-counts', 'candidate', 'onboardings'],
    queryFn: async () => unwrap(await apiClient.get('/offers/onboarding/my')),
    enabled: isCandidate,
    staleTime: liveStaleTime,
    refetchInterval: liveRefetchInterval,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  })

  const employerAnalyticsQuery = useQuery({
    queryKey: ['sidebar-counts', 'employer', 'analytics'],
    queryFn: async () => unwrap(await apiClient.get('/analytics/employer')),
    enabled: isEmployer,
    staleTime: liveStaleTime,
    refetchInterval: liveRefetchInterval,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  })

  const employerInterviewsQuery = useQuery({
    queryKey: ['sidebar-counts', 'employer', 'interviews'],
    queryFn: async () => unwrap(await apiClient.get('/companies/me/interviews')),
    enabled: isEmployer,
    staleTime: liveStaleTime,
    refetchInterval: liveRefetchInterval,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  })

  const employerOpportunitiesQuery = useQuery({
    queryKey: ['sidebar-counts', 'employer', 'opportunities'],
    queryFn: async () => unwrap(await apiClient.get('/companies/me/opportunities', { params: { limit: 200 } })),
    enabled: isEmployer,
    staleTime: liveStaleTime,
    refetchInterval: liveRefetchInterval,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  })

  const employerDrivesQuery = useQuery({
    queryKey: ['sidebar-counts', 'employer', 'drives'],
    queryFn: async () => unwrap(await apiClient.get('/campus-drives/my', { params: { limit: 200 } })),
    enabled: isEmployer,
    staleTime: liveStaleTime,
    refetchInterval: liveRefetchInterval,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  })

  const instituteAnalyticsQuery = useQuery({
    queryKey: ['sidebar-counts', 'institute', 'analytics'],
    queryFn: async () => unwrap(await apiClient.get('/analytics/institute')),
    enabled: isInstitute,
    staleTime: liveStaleTime,
    refetchInterval: liveRefetchInterval,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  })

  const instituteProfileQuery = useQuery({
    queryKey: ['sidebar-counts', 'institute', 'profile'],
    queryFn: async () => unwrap(await apiClient.get('/institutes/me')),
    enabled: isInstitute,
    staleTime: liveStaleTime,
    refetchInterval: liveRefetchInterval,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  })

  const instituteProfile = instituteProfileQuery.data
  const instituteId = String((instituteProfile as any)?.id ?? '').trim()

  const institutePlacementStatsQuery = useQuery({
    queryKey: ['sidebar-counts', 'institute', 'placement-stats', instituteId],
    queryFn: async () => unwrap(await apiClient.get(`/institutes/${instituteId}/placement-stats`)),
    enabled: isInstitute && !!instituteId,
    staleTime: liveStaleTime,
    refetchInterval: liveRefetchInterval,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  })

  const instituteCompaniesQuery = useQuery({
    queryKey: ['sidebar-counts', 'institute', 'companies', instituteId],
    queryFn: async () => unwrap(await apiClient.get(`/institutes/${instituteId}/companies`)),
    enabled: isInstitute && !!instituteId,
    staleTime: liveStaleTime,
    refetchInterval: liveRefetchInterval,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  })

  const instituteStudentsQuery = useQuery({
    queryKey: ['sidebar-counts', 'institute', 'students', instituteId],
    queryFn: async () => unwrap(await apiClient.get(`/institutes/${instituteId}/students`, { params: { limit: 200 } })),
    enabled: isInstitute && !!instituteId,
    staleTime: liveStaleTime,
    refetchInterval: liveRefetchInterval,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  })

  const instituteDepartmentsQuery = useQuery({
    queryKey: ['sidebar-counts', 'institute', 'departments'],
    queryFn: async () => unwrap(await apiClient.get('/institutes/me/departments')),
    enabled: isInstitute,
    staleTime: liveStaleTime,
    refetchInterval: liveRefetchInterval,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  })

  const notificationCountQuery = useQuery({
    queryKey: ['sidebar-counts', 'notifications', role],
    queryFn: async () => unwrap(await apiClient.get('/notifications/unread-count')),
    enabled: !isAdmin,
    staleTime: 30 * 1000,
    refetchInterval: liveRefetchInterval,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  })

  const adminStatsQuery = useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: async () => unwrap(await apiClient.get('/admin/stats')),
    enabled: isAdmin,
    staleTime: liveStaleTime,
    refetchInterval: liveRefetchInterval,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  })

  const candidateAnalytics = candidateAnalyticsQuery.data
  const candidateDashboard = candidateDashboardQuery.data
  const candidateOpportunities = candidateOpportunitiesQuery.data
  const candidateOnboardings = candidateOnboardingsQuery.data
  const employerAnalytics = employerAnalyticsQuery.data
  const employerInterviews = employerInterviewsQuery.data
  const employerOpportunities = employerOpportunitiesQuery.data
  const employerDrives = employerDrivesQuery.data
  const instituteAnalytics = instituteAnalyticsQuery.data
  const institutePlacementStats = institutePlacementStatsQuery.data
  const instituteCompanies = instituteCompaniesQuery.data
  const instituteStudents = instituteStudentsQuery.data
  const instituteDepartments = instituteDepartmentsQuery.data
  const notificationCount = notificationCountQuery.data
  const adminStats = adminStatsQuery.data
  const adminPendingVerificationsQuery = useQuery({
    queryKey: ['sidebar-counts', 'admin', 'verifications', 'pending'],
    queryFn: async () => {
      const response: any = await apiClient.get('/admin/verifications', { params: { page: 1, limit: 1, status: 'PENDING' } })
      return Number(response?.meta?.total ?? response?.data?.meta?.total ?? 0)
    },
    enabled: isAdmin,
    staleTime: liveStaleTime,
    refetchInterval: liveRefetchInterval,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  })
  const adminUnverifiedVerificationsQuery = useQuery({
    queryKey: ['sidebar-counts', 'admin', 'verifications', 'unverified'],
    queryFn: async () => {
      const response: any = await apiClient.get('/admin/verifications', { params: { page: 1, limit: 1, status: 'UNVERIFIED' } })
      return Number(response?.meta?.total ?? response?.data?.meta?.total ?? 0)
    },
    enabled: isAdmin,
    staleTime: liveStaleTime,
    refetchInterval: liveRefetchInterval,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  })

  const upcomingInterviews = Array.isArray((candidateDashboard as any)?.upcomingInterviews)
    ? (candidateDashboard as any).upcomingInterviews
    : Array.isArray((candidateDashboard as any)?.data?.upcomingInterviews)
      ? (candidateDashboard as any).data.upcomingInterviews
      : []

  const employerInterviewItems = Array.isArray(employerInterviews)
    ? employerInterviews
    : normalizeInterviewCollection(employerInterviews)

  const employerOpportunityItems = asArray(employerOpportunities)
  const employerDriveItems = asArray(employerDrives)
  const candidateOnboardingItems = asArray(candidateOnboardings)
  const instituteCompanyItems = asArray(instituteCompanies)
  const instituteStudentItems = asArray(instituteStudents)

  const instituteDepartmentItems = Array.isArray(instituteDepartments)
    ? instituteDepartments
    : Array.isArray((instituteDepartments as any)?.data)
      ? (instituteDepartments as any).data
      : []

  const candidateApplicationsByStatus = ((candidateAnalytics as any)?.applicationsByStatus ?? {}) as Record<string, number>
  const employerApplicationsByStatus = ((employerAnalytics as any)?.applicationsByStatus ?? {}) as Record<string, number>
  const candidateApplicationStatusCounts = pickApplicationStatusCounts(candidateApplicationsByStatus)
  const employerApplicationStatusCounts = pickApplicationStatusCounts(employerApplicationsByStatus)
  const employerInterviewStatusCounts = employerInterviewItems.reduce<Record<string, number>>((acc, interview: any) => {
    const status = getEffectiveInterviewStatus(interview)
    if (!CLOSED_INTERVIEW_STATUSES.has(status)) {
      acc[status] = Number(acc[status] ?? 0) + 1
    }
    return acc
  }, {})
  const instituteStudentStatusCounts = instituteStudentItems.reduce<Record<string, number>>((acc, student: any) => {
    const status = String(student?.status ?? '').toUpperCase()
    if (status) {
      acc[status] = Number(acc[status] ?? 0) + 1
    }
    return acc
  }, {})
  const employerOpenInterviews = employerInterviewItems.filter(
    (interview: any) => !CLOSED_INTERVIEW_STATUSES.has(getEffectiveInterviewStatus(interview))
  ).length
  const employerEditableJobs = employerOpportunityItems.filter((opportunity: any) =>
    ACTIVE_EMPLOYER_JOB_STATUSES.has(String(opportunity?.status ?? '').toUpperCase())
  ).length
  const instituteUpcomingDrives = Array.isArray((instituteAnalytics as any)?.upcomingDrives)
    ? (instituteAnalytics as any).upcomingDrives.length
    : 0

  return {
    candidate: {
      opportunitiesCount: extractMetaTotal(candidateOpportunities),
      totalApplications: sumActiveApplications(candidateApplicationsByStatus),
      applicationStatusCounts: candidateApplicationStatusCounts,
      onboardingCount: candidateOnboardingItems.length,
      bookmarksCount: Number((candidateAnalytics as any)?.bookmarksCount ?? 0),
      upcomingInterviews: upcomingInterviews.length,
      unreadNotifications: Number((notificationCount as any)?.count ?? (notificationCount as any)?.data?.count ?? 0),
    },
    employer: {
      activeOpportunities: employerEditableJobs,
      totalApplications: sumActiveApplications(employerApplicationsByStatus),
      applicationStatusCounts: employerApplicationStatusCounts,
      campusDrivesCount: employerDriveItems.length,
      interviewsCount: employerOpenInterviews,
      interviewStatusCounts: employerInterviewStatusCounts,
      unreadNotifications: Number((notificationCount as any)?.count ?? (notificationCount as any)?.data?.count ?? 0),
    },
    institute: {
      totalStudents: instituteStudentItems.length || Number((instituteAnalytics as any)?.totalStudents ?? 0),
      studentStatusCounts: instituteStudentStatusCounts,
      campusDrives: instituteUpcomingDrives,
      companiesCount: instituteCompanyItems.length,
      placementsCount: Number((institutePlacementStats as any)?.records?.length ?? 0),
      departmentsCount: instituteDepartmentItems.length,
      unreadNotifications: Number((notificationCount as any)?.count ?? (notificationCount as any)?.data?.count ?? 0),
    },
    admin: {
      ...((adminStats as any) ?? {}),
      verificationStatusCounts: {
        PENDING: Number(adminPendingVerificationsQuery.data ?? 0),
        UNVERIFIED: Number(adminUnverifiedVerificationsQuery.data ?? 0),
      },
    },
    readiness: {
      candidate: {
        opportunities: candidateOpportunitiesQuery.isFetched,
        applications: candidateAnalyticsQuery.isFetched,
        onboarding: candidateOnboardingsQuery.isFetched,
        interviews: candidateDashboardQuery.isFetched,
        notifications: notificationCountQuery.isFetched,
      },
      employer: {
        applications: employerAnalyticsQuery.isFetched,
        drives: employerDrivesQuery.isFetched,
        interviews: employerInterviewsQuery.isFetched,
        notifications: notificationCountQuery.isFetched,
      },
      institute: {
        students: (!!instituteId && instituteStudentsQuery.isFetched) || instituteAnalyticsQuery.isFetched,
        drives: instituteAnalyticsQuery.isFetched,
        companies: !!instituteId && instituteCompaniesQuery.isFetched,
        placements: !!instituteId && institutePlacementStatsQuery.isFetched,
        departments: instituteDepartmentsQuery.isFetched,
        notifications: notificationCountQuery.isFetched,
      },
      admin: {
        stats:
          adminStatsQuery.isFetched &&
          adminPendingVerificationsQuery.isFetched &&
          adminUnverifiedVerificationsQuery.isFetched,
      },
    },
  }
}
