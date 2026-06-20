'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api'
import { toast } from 'sonner'

export function useCampusDrives(filters: {
  page?: number
  limit?: number
  companyId?: string
  status?: string
  upcoming?: boolean
  enabled?: boolean
} = {}) {
  const { enabled = true, ...params } = filters

  return useQuery({
    queryKey: ['campus-drives', params],
    queryFn: () => apiClient.get('/campus-drives', { params }),
    enabled,
    staleTime: 60 * 1000,
  })
}

export function useCreateCampusDrive() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiClient.post('/campus-drives', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campus-drives'] })
      toast.success('Campus drive scheduled successfully')
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message ?? 'Failed to schedule campus drive')
    },
  })
}
