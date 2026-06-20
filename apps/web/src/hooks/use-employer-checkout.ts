'use client';

import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';

export type EmployerOrderPayload = {
  companyName: string;
  email: string;
  country: string;
  planId: 'STARTER' | 'GROWTH' | 'PROFESSIONAL' | 'ENTERPRISE';
  billingCycle: 'MONTHLY' | 'ANNUAL';
  couponCode?: string;
};

export type EmployerRegisterPayload = EmployerOrderPayload & {
  firstName: string;
  lastName: string;
  phone?: string;
  password: string;
  agreeTerms: boolean;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
};

export function useCreateEmployerOrder() {
  return useMutation({
    mutationFn: (payload: EmployerOrderPayload) => api.post('/employer-checkout/order', payload),
    onError: (error: any) => {
      toast.error(
        error?.response?.data?.message ??
          error?.message ??
          'Unable to start payment. Please try again.',
      );
    },
  });
}

export function useCompleteEmployerCheckout() {
  return useMutation({
    mutationFn: (payload: EmployerRegisterPayload) =>
      api.post('/employer-checkout/verify-register', payload),
    onError: (error: any) => {
      toast.error(
        error?.response?.data?.message ??
          error?.message ??
          'Payment verified but registration failed. Please contact support.',
      );
    },
  });
}
