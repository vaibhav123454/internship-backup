'use client';

import { Suspense, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Eye, EyeOff, Loader2, LockKeyhole } from 'lucide-react';
import toast from 'react-hot-toast';
import { InterviewaxisLogo } from '@/components/shared/logo';
import api from '@/lib/api';

function ResetPasswordPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = String(searchParams.get('token') ?? '').trim();
  const email = String(searchParams.get('email') ?? '').trim();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isTokenMissing = !token;
  const passwordError = useMemo(() => {
    if (!password) return '';
    if (password.length < 6) return 'Password must be at least 6 characters';
    return '';
  }, [password]);

  const confirmError = useMemo(() => {
    if (!confirmPassword) return '';
    if (confirmPassword !== password) return 'Passwords do not match';
    return '';
  }, [password, confirmPassword]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isTokenMissing) {
      toast.error('Reset token is missing');
      return;
    }

    if (!password || password.length < 6) {
      toast.error('Please enter a valid password');
      return;
    }

    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/auth/reset-password', { token, password });
      toast.success('Password set successfully. Please sign in.');
      const nextUrl = email
        ? `/auth/login?email=${encodeURIComponent(email)}`
        : '/auth/login';
      router.push(nextUrl);
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Unable to set password');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-50 px-6 py-12">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md rounded-3xl bg-white p-8 shadow-card"
      >
        <InterviewaxisLogo size="md" href="/" className="mb-8" />

        <div className="mb-6">
          <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-crimson-50 text-crimson-600">
            <LockKeyhole className="h-5 w-5" />
          </div>
          <h1 className="text-2xl font-bold text-navy-900">Set your password</h1>
          <p className="mt-1.5 text-sm text-surface-500">
            {email ? `Account: ${email}` : 'Create a new password to access your account'}
          </p>
        </div>

        {isTokenMissing ? (
          <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
            Reset link is invalid or incomplete.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="ia-label">New Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="ia-input pr-10"
                  placeholder="Enter new password"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {passwordError && <p className="mt-1 text-xs text-red-500">{passwordError}</p>}
            </div>

            <div>
              <label className="ia-label">Confirm Password</label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  className="ia-input pr-10"
                  placeholder="Confirm new password"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((value) => !value)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-600"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {confirmError && <p className="mt-1 text-xs text-red-500">{confirmError}</p>}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary flex h-11 w-full items-center justify-center gap-2 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                'Set Password'
              )}
            </button>
          </form>
        )}

        <Link
          href={email ? `/auth/login?email=${encodeURIComponent(email)}` : '/auth/login'}
          className="mt-6 inline-flex items-center gap-1.5 text-sm text-surface-500 transition-colors hover:text-surface-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to login
        </Link>
      </motion.div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-surface-50" />}>
      <ResetPasswordPageContent />
    </Suspense>
  );
}
