'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient, extractApiErrorMessage, extractApiMessage } from '@/lib/api'
import { toast } from 'sonner'

export interface OpportunityFilters {
  page?: number
  limit?: number
  search?: string
  type?: string
  workMode?: string
  industryId?: string
  salaryMin?: number
  salaryMax?: number
  experienceMin?: number
  experienceMax?: number
  skills?: string[]
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export function useOpportunities(filters: OpportunityFilters = {}) {
  return useQuery({
    queryKey: ['opportunities', filters],
    queryFn: () => apiClient.get('/opportunities', { params: filters }),
    staleTime: 60 * 1000,
  })
}

export function useOpportunity(slug: string) {
  return useQuery({
    queryKey: ['opportunity', slug],
    queryFn: () => apiClient.get(`/opportunities/${slug}`),
    enabled: !!slug,
    staleTime: 2 * 60 * 1000,
  })
}

export function useTrendingOpportunities() {
  return useQuery({
    queryKey: ['opportunities', 'trending'],
    queryFn: () => apiClient.get('/opportunities/trending'),
    staleTime: 5 * 60 * 1000,
  })
}

export function useRecommendedOpportunities() {
  return useQuery({
    queryKey: ['opportunities', 'recommended'],
    queryFn: () => apiClient.get('/opportunities/recommended'),
    staleTime: 5 * 60 * 1000,
  })
}

export function useCreateOpportunity() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      apiClient.post('/opportunities', data),
    onSuccess: (response: any) => {
      queryClient.invalidateQueries({ queryKey: ['opportunities'] })
      queryClient.invalidateQueries({ queryKey: ['companies', 'me', 'opportunities'] })
      toast.success(extractApiMessage(response) || 'Opportunity created successfully')
    },
    onError: (err: any) => {
      toast.error(extractApiErrorMessage(err) || 'Failed to create opportunity')
    },
  })
}

export function useUpdateOpportunity(id?: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: Record<string, unknown> & { id?: string }) => {
      const opportunityId = data.id ?? id
      if (!opportunityId) throw new Error('Opportunity id is required')
      const { id: _ignored, ...payload } = data
      return apiClient.patch(`/opportunities/${opportunityId}`, payload)
    },
    onSuccess: (response: any) => {
      const updatedOpportunity = response?.data ?? response

      queryClient.invalidateQueries({ queryKey: ['opportunities'] })
      queryClient.invalidateQueries({ queryKey: ['companies', 'me', 'opportunities'] })
      queryClient.invalidateQueries({ queryKey: ['opportunity'] })

      if (updatedOpportunity?.slug) {
        queryClient.setQueryData(['opportunity', updatedOpportunity.slug], updatedOpportunity)
      }
      if (updatedOpportunity?.id) {
        queryClient.setQueryData(['opportunity', updatedOpportunity.id], updatedOpportunity)
      }

      toast.success(extractApiMessage(response) || 'Opportunity updated')
    },
    onError: (err: any) => {
      toast.error(extractApiErrorMessage(err) || 'Failed to update opportunity')
    },
  })
}

export function useMyCompanyOpportunities(filters: { page?: number; limit?: number; status?: string; search?: string } = {}) {
  return useQuery({
    queryKey: ['companies', 'me', 'opportunities', filters],
    queryFn: () => apiClient.get('/companies/me/opportunities', { params: filters }),
    staleTime: 60 * 1000,
  })
}

export function usePublishOpportunity() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) =>
      apiClient.patch(`/opportunities/${id}/publish`),
    onSuccess: (response: any) => {
      queryClient.invalidateQueries({ queryKey: ['opportunities'] })
      toast.success(extractApiMessage(response) || 'Opportunity published')
    },
    onError: (err: any) => {
      toast.error(extractApiErrorMessage(err) || 'Failed to publish')
    },
  })
}

export function useDeleteOpportunity() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`/opportunities/${id}`),
    onSuccess: (response: any) => {
      queryClient.invalidateQueries({ queryKey: ['opportunities'] })
      queryClient.invalidateQueries({ queryKey: ['companies', 'me', 'opportunities'] })
      toast.success(extractApiMessage(response) || 'Request submitted successfully')
    },
    onError: (err: any) => {
      toast.error(extractApiErrorMessage(err) || 'Failed to submit delete request')
    },
  })
}
