'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, extractApiErrorMessage, extractApiMessage } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { toast } from 'sonner';

export function useMyUserProfile(enabled = true) {
  return useQuery({
    queryKey: ['profile', 'me'],
    queryFn: () => apiClient.get('/users/me'),
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}

export function useUpdateMyUserProfile() {
  const queryClient = useQueryClient();
  const setUser = useAuthStore((state) => state.setUser);

  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiClient.put('/users/me/profile', data),
    onSuccess: (response: any, variables) => {
      const payload = response?.data ?? response ?? {};
      const user =
        payload?.user ??
        payload?.data?.user ??
        payload?.profile ??
        payload;

      queryClient.invalidateQueries({ queryKey: ['profile', 'me'] });
      queryClient.invalidateQueries({ queryKey: ['current-user'] });

      setUser({
        email: String(user?.email ?? variables.email ?? '').trim() || undefined,
        firstName: String(user?.firstName ?? variables.firstName ?? '').trim() || undefined,
        lastName: String(user?.lastName ?? variables.lastName ?? '').trim() || undefined,
        phone: String(user?.phone ?? variables.phone ?? '').trim() || undefined,
      });

      toast.success(extractApiMessage(response) || 'Profile updated');
    },
    onError: (err: any) => {
      toast.error(extractApiErrorMessage(err) || 'Failed to update profile');
    },
  });
}
