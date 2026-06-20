'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api'
import { toast } from 'sonner'

export function useMyCompany() {
  return useQuery({
    queryKey: ['companies', 'me'],
    queryFn: () => apiClient.get('/companies/me'),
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
