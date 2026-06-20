'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api'
import { toast } from 'sonner'

export function hasMissingCompanyError(error: any) {
  const status = error?.response?.status
  const message = String(error?.response?.data?.message ?? error?.message ?? '').toLowerCase()

  return (
    status === 404 ||
    ((status === 400 || status === 403) &&
      (message.includes('no company') || message.includes('company profile')))
  )
}

export function useMyCompany(enabled = true) {
  return useQuery({
    queryKey: ['companies', 'me'],
    queryFn: () => apiClient.get('/companies/me'),
    enabled,
    retry: false,
    staleTime: 60 * 1000,
  })
}

export function useCreateCompany() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiClient.post('/companies', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies', 'me'] })
      toast.success('Company profile created')
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message ?? 'Failed to create company profile')
    },
  })
}

export function useUpdateCompany(slug?: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: Record<string, unknown>) => {
      if (!slug) throw new Error('Company slug is required')
      return apiClient.patch(`/companies/${slug}`, data)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies', 'me'] })
      toast.success('Company profile updated')
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message ?? err.message ?? 'Failed to update company profile')
    },
  })
}
