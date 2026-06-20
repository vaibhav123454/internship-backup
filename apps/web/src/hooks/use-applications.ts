'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api'
import { toast } from 'sonner'
import { extractApiErrorMessage } from '@/lib/api'

function shouldReturnEmptyCollection(error: any) {
  const status = Number(error?.response?.status ?? 0)
  const message = extractApiErrorMessage(error).toLowerCase()

  if (status === 404) return true
  if (status === 403 && message.includes('no company associated')) return true
  if (status === 404 && message.includes('not found')) return true

  return false
}

function emptyPaginatedResponse() {
  return {
    data: [],
    meta: { total: 0, page: 1, limit: 20, totalPages: 0 },
  }
}

export function useMyApplications(filters: { page?: number; limit?: number; status?: string } = {}) {
  return useQuery({
    queryKey: ['applications', 'mine', filters],
    queryFn: async () => {
      try {
        return await apiClient.get('/applications/my', { params: filters })
      } catch (error) {
        if (shouldReturnEmptyCollection(error)) {
          return emptyPaginatedResponse()
        }
        throw error
      }
    },
    staleTime: 60 * 1000,
  })
}

export function useCompanyApplications(filters: { page?: number; limit?: number; status?: string; instituteId?: string; opportunityId?: string } = {}) {
  return useQuery({
    queryKey: ['applications', 'company', filters],
    queryFn: async () => {
      try {
        return await apiClient.get('/applications/company', { params: filters })
      } catch (error) {
        if (shouldReturnEmptyCollection(error)) {
          return emptyPaginatedResponse()
        }
        throw error
      }
    },
    staleTime: 60 * 1000,
  })
}

export function useOpportunityApplications(
  opportunityId: string,
  filters: { page?: number; status?: string } = {}
) {
  return useQuery({
    queryKey: ['applications', 'opportunity', opportunityId, filters],
    queryFn: () =>
      apiClient.get(`/applications/opportunity/${opportunityId}`, { params: filters }),
    enabled: !!opportunityId,
    staleTime: 60 * 1000,
  })
}

export function useApply() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: { opportunityId: string; coverLetter?: string; resumeId?: string }) =>
      apiClient.post('/applications', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['applications'] })
      toast.success('Application submitted successfully!')
    },
    onError: (err: any) => {
      toast.error(extractApiErrorMessage(err) || 'Failed to apply')
    },
  })
}

export function useWithdrawApplication() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => apiClient.patch(`/applications/${id}/withdraw`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['applications'] })
      toast.success('Application withdrawn')
    },
    onError: (err: any) => {
      toast.error(extractApiErrorMessage(err) || 'Failed to withdraw')
    },
  })
}

export function useUpdateApplicationStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, status, feedback }: { id: string; status: string; feedback?: string }) =>
      apiClient.patch(`/applications/${id}/status`, { status, feedback }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['applications'] })
      toast.success('Application status updated')
    },
    onError: (err: any) => {
      toast.error(extractApiErrorMessage(err) || 'Failed to update status')
    },
  })
}

export function useMarkResumeViewed() {
  return useMutation({
    mutationFn: (id: string) => apiClient.post(`/applications/${id}/resume-viewed`),
    onError: () => {
      // Resume open should not be blocked by notification failures.
    },
  })
}

export function useScheduleInterview() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: {
      applicationId: string
      scheduledAt: string
      type: string
      location?: string
      meetingLink?: string
      meetingUrl?: string
      notes?: string
      round?: number
    }) => apiClient.post('/applications/interviews', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['applications'] })
      queryClient.invalidateQueries({ queryKey: ['companies', 'me', 'interviews'] })
      queryClient.invalidateQueries({ queryKey: ['interviews', 'mine'] })
      toast.success('Interview scheduled')
    },
    onError: (err: any) => {
      toast.error(extractApiErrorMessage(err) || 'Failed to schedule interview')
    },
  })
}

export function useRespondToInterview() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      interviewId,
      action,
      note,
      proposedScheduledAt,
    }: {
      interviewId: string
      action: 'ACCEPT' | 'DECLINE' | 'RESCHEDULE'
      note?: string
      proposedScheduledAt?: string
    }) => apiClient.patch(`/applications/interviews/${interviewId}/respond`, { action, note, proposedScheduledAt }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['applications'] })
      queryClient.invalidateQueries({ queryKey: ['interviews', 'mine'] })
      queryClient.invalidateQueries({ queryKey: ['companies', 'me', 'interviews'] })
      queryClient.invalidateQueries({ queryKey: ['candidate-dashboard'] })
      const message =
        variables.action === 'ACCEPT'
          ? 'Interview accepted'
          : variables.action === 'DECLINE'
            ? 'Interview decline sent'
            : 'Reschedule request sent'
      toast.success(message)
    },
    onError: (err: any) => {
      toast.error(extractApiErrorMessage(err) || 'Failed to update interview response')
    },
  })
}

export function useCompleteInterview() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (interviewId: string) => apiClient.patch(`/applications/interviews/${interviewId}/complete`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['applications'] })
      queryClient.invalidateQueries({ queryKey: ['interviews', 'mine'] })
      queryClient.invalidateQueries({ queryKey: ['companies', 'me', 'interviews'] })
      toast.success('Interview marked as completed')
    },
    onError: (err: any) => {
      toast.error(extractApiErrorMessage(err) || 'Failed to complete interview')
    },
  })
}

export function useReviewInterviewReschedule() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      interviewId,
      action,
      reason,
    }: {
      interviewId: string
      action: 'ACCEPT' | 'DECLINE'
      reason?: string
    }) => apiClient.patch(`/applications/interviews/${interviewId}/reschedule-review`, { action, reason }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['applications'] })
      queryClient.invalidateQueries({ queryKey: ['interviews', 'mine'] })
      queryClient.invalidateQueries({ queryKey: ['companies', 'me', 'interviews'] })
      toast.success(variables.action === 'ACCEPT' ? 'Reschedule request accepted' : 'Reschedule request declined')
    },
    onError: (err: any) => {
      toast.error(extractApiErrorMessage(err) || 'Failed to review reschedule request')
    },
  })
}
