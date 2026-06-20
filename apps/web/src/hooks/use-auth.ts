'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';

interface RegisterData {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  role?: string;
  phone?: string;
}

export function useRegister() {
  const router = useRouter();

  return useMutation({
    mutationFn: async (data: RegisterData) => {
      if (String(data.role ?? '').toUpperCase() === 'EMPLOYER') {
        return {
          employerRedirect: true,
          email: data.email,
        };
      }

      return api.post('/auth/register', data);
    },
    onSuccess: (res: any) => {
      if (res?.employerRedirect) {
        router.replace('/employers/register');
        return;
      }

      const userId = res?.data?.userId ?? res?.userId;
      const email = res?.data?.email ?? res?.email;

      toast.success('OTP sent! Please check your email.');
      router.push(`/auth/verify-email?userId=${userId}&email=${encodeURIComponent(email)}`);
    },
    onError: (err: any) => {
      const message =
        err?.response?.data?.message ?? err?.message ?? 'Registration failed. Please try again.';

      if (String(message).includes('employer plan selection')) {
        router.replace('/employers/register');
        return;
      }

      toast.error(message);
    },
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (data: { email: string }) => api.post('/auth/forgot-password', data),
    onSuccess: () => {
      toast.success('Password reset link sent — check your inbox.');
    },
    onError: (err: any) => {
      toast.error(
        err?.response?.data?.message ?? err?.message ?? 'Failed to send reset link.',
      );
    },
  });
}

export function useVerifyEmail() {
  const router = useRouter();
  const { setAuth } = useAuthStore();

  return useMutation({
    mutationFn: (data: { userId: string; code: string }) =>
      api.post('/auth/verify-email', data),
    onSuccess: (res: any) => {
      const user = res?.data?.user ?? res?.user;
      const accessToken = res?.data?.accessToken ?? res?.accessToken;
      const refreshToken = res?.data?.refreshToken ?? res?.refreshToken;

      if (user && accessToken) {
        setAuth(user, accessToken, refreshToken ?? '');
      }

      toast.success('Email verified! Welcome to Interview Axis.');

      const redirectMap: Record<string, string> = {
        CANDIDATE: '/candidate/dashboard',
        STUDENT: '/candidate/dashboard',
        EMPLOYER: '/employer/dashboard',
        RECRUITER: '/employer/dashboard',
        HIRING_MANAGER: '/employer/dashboard',
        INSTITUTE_ADMIN: '/institute/dashboard',
        TPO: '/institute/dashboard',
        SUPER_ADMIN: '/admin/dashboard',
        ADMIN: '/admin/dashboard',
        SUPPORT: '/admin/support',
      };
      const role = user?.role;
      router.push(redirectMap[role] ?? '/candidate/dashboard');
    },
    onError: (err: any) => {
      toast.error(
        err?.response?.data?.message ?? err?.message ?? 'Verification failed. Please try again.',
      );
    },
  });
}

export function useCurrentUser() {
  const { accessToken } = useAuthStore();
  return useQuery({
    queryKey: ['current-user'],
    queryFn: () => api.get('/auth/me').then((res: any) => res?.data ?? res),
    enabled: !!accessToken,
  });
}

export function useLogout() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { clearAuth, accessToken } = useAuthStore();

  return () => {
    const finalizeLogout = () => {
      clearAuth();
      queryClient.clear();
      router.push('/auth/login');
    };

    if (!accessToken) {
      finalizeLogout();
      return;
    }

    api.post('/auth/logout')
      .catch(() => null)
      .finally(finalizeLogout);
  };
}

export function useLogin() {
  const router = useRouter();
  const { setAuth } = useAuthStore();

  return useMutation({
    mutationFn: (data: { email: string; password: string }) => api.post('/auth/login', data),
    onSuccess: (res: any) => {
      const user = res?.data?.user ?? res?.user;
      const accessToken = res?.data?.accessToken ?? res?.accessToken;
      const refreshToken = res?.data?.refreshToken ?? res?.refreshToken;

      if (user && accessToken) {
        setAuth(user, accessToken, refreshToken ?? '');
      }

      toast.success('Welcome back!');

      const redirectMap: Record<string, string> = {
        CANDIDATE: '/candidate/dashboard',
        STUDENT: '/candidate/dashboard',
        EMPLOYER: '/employer/dashboard',
        RECRUITER: '/employer/dashboard',
        HIRING_MANAGER: '/employer/dashboard',
        INSTITUTE_ADMIN: '/institute/dashboard',
        TPO: '/institute/dashboard',
        SUPER_ADMIN: '/admin/dashboard',
        ADMIN: '/admin/dashboard',
        SUPPORT: '/admin/support',
      };
      const role = user?.role;
      router.push(redirectMap[role] ?? '/candidate/dashboard');
    },
    onError: (err: any) => {
      toast.error(
        err?.response?.data?.message ?? err?.message ?? 'Login failed. Please check your credentials.',
      );
    },
  });
}
