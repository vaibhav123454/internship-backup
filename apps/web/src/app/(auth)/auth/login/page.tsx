'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { Eye, EyeOff, ArrowRight, Loader2, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { InterviewaxisLogo } from '@/components/shared/logo';
import api from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';

const schema = z.object({
  email: z.string().email('Please enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

type FormData = z.infer<typeof schema>;

const ROLE_OPTIONS = [
  { id: 'CANDIDATE', label: 'Candidate / Student', desc: 'Find internships & jobs', color: 'bg-blue-50 border-blue-200 text-blue-700' },
  { id: 'EMPLOYER', label: 'Employer / Recruiter', desc: 'Hire top talent', color: 'bg-crimson-50 border-crimson-200 text-crimson-700' },
  { id: 'INSTITUTE_ADMIN', label: 'Institute / TPO', desc: 'Manage placements', color: 'bg-green-50 border-green-200 text-green-700' },
  { id: 'ADMIN', label: 'Admin / Operations', desc: 'Platform management', color: 'bg-surface-50 border-surface-200 text-surface-700' },
];

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setAuth } = useAuthStore();
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const {
    register, handleSubmit, setValue, formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  useEffect(() => {
    const email = String(searchParams.get('email') ?? '').trim();
    if (email) {
      setValue('email', email, { shouldDirty: false, shouldValidate: true });
    }
  }, [searchParams, setValue]);

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/login', data);
      const user = res?.data?.user ?? res?.user;
      const accessToken = res?.data?.accessToken ?? res?.accessToken;
      const refreshToken = res?.data?.refreshToken ?? res?.refreshToken;

      if (!user || !accessToken) {
        throw new Error('Invalid login response');
      }

      setAuth(user, accessToken, refreshToken ?? '');

      toast.success('Welcome back!');

      // Route based on role
      const role = user?.role;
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
      router.push(redirectMap[role] || '/candidate/dashboard');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left — Form */}
      <div className="flex-1 flex flex-col justify-center px-6 sm:px-12 lg:px-16 xl:px-24 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="max-w-md mx-auto w-full"
        >
          {/* Logo */}
          <InterviewaxisLogo size="md" href="/" className="mb-10" />

          {/* Heading */}
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-navy-800">Welcome back</h1>
            <p className="text-surface-500 mt-1.5 text-sm">
              Sign in to your Interview Axis account
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <label className="ia-label">Email address</label>
              <input
                {...register('email')}
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                className={`ia-input ${errors.email ? 'border-error focus:border-error' : ''}`}
              />
              {errors.email && (
                <p className="text-xs text-error mt-1">{errors.email.message}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="ia-label mb-0">Password</label>
                <Link href="/auth/forgot-password" className="text-xs font-medium text-crimson-500 hover:text-crimson-600">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  {...register('password')}
                  type={showPass ? 'text' : 'password'}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className={`ia-input pr-10 ${errors.password ? 'border-error focus:border-error' : ''}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-600"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-error mt-1">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 btn-primary flex items-center justify-center gap-2"
            >
              {loading ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Signing in...</>
              ) : (
                <>Sign In <ArrowRight className="w-4 h-4" /></>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-surface-200" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white px-3 text-xs text-surface-400 font-medium">OR CONTINUE WITH</span>
            </div>
          </div>

          {/* Social login */}
          <div className="grid grid-cols-2 gap-3">
            <div className="relative">
              <button
                type="button"
                disabled
                className="btn-outline text-sm flex items-center justify-center gap-2 h-10 w-full opacity-60 cursor-not-allowed"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Google
              </button>
              <span className="absolute -top-2 -right-2 text-[9px] font-bold bg-surface-200 text-surface-500 px-1.5 py-0.5 rounded-full leading-none">Soon</span>
            </div>
            <div className="relative">
              <button
                type="button"
                disabled
                className="btn-outline text-sm flex items-center justify-center gap-2 h-10 w-full opacity-60 cursor-not-allowed"
              >
                <svg className="w-4 h-4 text-[#0077B5] fill-current" viewBox="0 0 24 24">
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                </svg>
                LinkedIn
              </button>
              <span className="absolute -top-2 -right-2 text-[9px] font-bold bg-surface-200 text-surface-500 px-1.5 py-0.5 rounded-full leading-none">Soon</span>
            </div>
          </div>

          {/* Sign up link */}
          <p className="mt-6 text-center text-sm text-surface-500">
            Don't have an account?{' '}
            <Link href="/auth/register" className="font-semibold text-crimson-500 hover:text-crimson-600">
              Create one for free
            </Link>
          </p>

          {/* Trust badge */}
          <div className="mt-8 flex items-center gap-2 justify-center text-xs text-surface-400">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>256-bit SSL encrypted · DPDP compliant · Trusted by 1M+ users</span>
          </div>
        </motion.div>
      </div>

      {/* Right — Brand panel */}
      <div className="hidden lg:flex flex-col justify-center w-[480px] bg-gradient-navy relative overflow-hidden px-12">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-5" style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
          backgroundSize: '30px 30px',
        }} />
        <div className="absolute -bottom-32 -right-32 w-80 h-80 rounded-full bg-crimson-500 opacity-10 blur-3xl" />

        <div className="relative z-10">
          <InterviewaxisLogo variant="white" size="lg" href="/" className="mb-12" />

          <h2 className="text-3xl font-bold text-white mb-4 leading-snug">
            The Enterprise Platform for{' '}
            <span className="text-crimson-400">India's Top Talent</span>
          </h2>
          <p className="text-white/60 leading-relaxed mb-10">
            Sign in to access your personalized dashboard, AI-matched opportunities,
            application tracker, and career tools.
          </p>

          {/* Role tiles */}
          <div className="grid grid-cols-2 gap-3">
            {ROLE_OPTIONS.map((role) => (
              <div
                key={role.id}
                className="bg-white/8 rounded-xl p-4 border border-white/10 hover:bg-white/12 transition-colors"
              >
                <div className="text-sm font-semibold text-white">{role.label}</div>
                <div className="text-xs text-white/50 mt-0.5">{role.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <LoginPageContent />
    </Suspense>
  );
}
