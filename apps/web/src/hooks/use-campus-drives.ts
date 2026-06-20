'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api'
import { toast } from 'sonner'

export function useCampusDrives(filters: {
  page?: number
  limit?: number
  companyId?: string
  instituteId?: string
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

export function useEmployerCampusDrives(filters: {
  page?: number
  limit?: number
  approvalStatus?: string
  status?: string
  enabled?: boolean
} = {}) {
  const { enabled = true, ...params } = filters

  return useQuery({
    queryKey: ['campus-drives', 'my', params],
    queryFn: () => apiClient.get('/campus-drives/my', { params }),
    enabled,
    staleTime: 60 * 1000,
  })
}

export function useInstituteApprovedCampusDrives(filters: {
  page?: number
  limit?: number
  status?: string
  upcoming?: boolean
  enabled?: boolean
} = {}) {
  const { enabled = true, ...params } = filters

  return useQuery({
    queryKey: ['campus-drives', 'institute', 'approved', params],
    queryFn: () => apiClient.get('/campus-drives/institute/approved', { params }),
    enabled,
    staleTime: 60 * 1000,
  })
}

export function useAdminCampusDriveRequests(filters: {
  page?: number
  limit?: number
  approvalStatus?: string
  status?: string
  companyId?: string
  enabled?: boolean
} = {}) {
  const { enabled = true, ...params } = filters

  return useQuery({
    queryKey: ['campus-drives', 'admin', 'requests', params],
    queryFn: () => apiClient.get('/campus-drives/admin/requests', { params }),
    enabled,
    staleTime: 30 * 1000,
  })
}

export function useCampusDriveParticipants(driveId?: string, enabled = true) {
  return useQuery({
    queryKey: ['campus-drives', 'participants', driveId],
    queryFn: () => apiClient.get(`/campus-drives/${driveId}/participants`),
    enabled: enabled && !!driveId,
    staleTime: 30 * 1000,
  })
}

export function useCreateCampusDrive() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiClient.post('/campus-drives', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campus-drives'] })
      toast.success('Campus drive submitted for admin approval')
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message ?? 'Failed to schedule campus drive')
    },
  })
}

export function useUpdateCampusDrive() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ driveId, data }: { driveId: string; data: Record<string, unknown> }) =>
      apiClient.patch(`/campus-drives/${driveId}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campus-drives'] })
      toast.success('Campus drive updated and resubmitted for approval')
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message ?? 'Failed to update campus drive')
    },
  })
}

export function useRegisterCampusDrive() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (driveId: string) => apiClient.post(`/campus-drives/${driveId}/register`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campus-drives'] })
      toast.success('Campus drive application submitted successfully')
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message ?? 'Failed to register for campus drive')
    },
  })
}

export function useReviewCampusDrive() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ driveId, approved, reason }: { driveId: string; approved: boolean; reason?: string }) =>
      apiClient.patch(`/campus-drives/${driveId}/review`, { approved, reason }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['campus-drives'] })
      toast.success(variables.approved ? 'Campus drive approved' : 'Campus drive declined')
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message ?? 'Failed to review campus drive')
    },
  })
}
