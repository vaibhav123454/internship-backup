'use client'

import { useMutation } from '@tanstack/react-query'
import { apiClient } from '@/lib/api'
import { toast } from 'sonner'

export function useRegisterInstitute() {
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiClient.post('/auth/register-institute', data),
    onSuccess: () => {
      toast.success('Institute registration submitted successfully')
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message ?? 'Failed to register institute')
    },
  })
}
