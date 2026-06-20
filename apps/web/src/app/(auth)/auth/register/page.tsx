'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  Check,
  GraduationCap,
  Building2,
  BookOpen,
  Loader2,
} from 'lucide-react'
import { Logo } from '@/components/shared/logo'
import { useRegister } from '@/hooks/use-auth'
import { PhoneInput } from '@/components/shared/phone-input'
import { getPhoneValidationMessage, normalizePhoneNumberForApi } from '@/lib/phone'

const schema = z
  .object({
    firstName: z.string().min(2, 'First name must be at least 2 characters'),
    lastName: z.string().min(2, 'Last name must be at least 2 characters'),
    email: z.string().email('Invalid email address'),
    phone: z
      .string()
      .optional()
      .refine((value) => !value || !getPhoneValidationMessage(value), {
        message: 'Please enter a valid phone number',
      }),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Must include an uppercase letter')
      .regex(/[a-z]/, 'Must include a lowercase letter')
      .regex(/[0-9]/, 'Must include a number'),
    confirmPassword: z.string(),
    role: z.enum(['CANDIDATE', 'EMPLOYER', 'TPO']),
    agreeTerms: z.literal(true, { errorMap: () => ({ message: 'You must accept terms' }) }),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

type FormValues = z.infer<typeof schema>

const ROLES = [
  {
    value: 'CANDIDATE',
    label: 'Student / Job Seeker',
    description: 'Find internships and jobs, build your career',
    icon: GraduationCap,
    color: 'from-blue-500 to-blue-600',
    bg: 'bg-blue-50 border-blue-200',
    activeBg: 'bg-blue-600',
  },
  {
    value: 'EMPLOYER',
    label: 'Employer / Company',
    description: 'Hire top interns and early talent',
    icon: Building2,
    color: 'from-emerald-500 to-emerald-600',
    bg: 'bg-emerald-50 border-emerald-200',
    activeBg: 'bg-emerald-600',
  },
  {
    value: 'TPO',
    label: 'Institute / TPO',
    description: 'Manage campus placements and drives',
    icon: BookOpen,
    color: 'from-violet-500 to-violet-600',
    bg: 'bg-violet-50 border-violet-200',
    activeBg: 'bg-violet-600',
  },
]

const PASSWORD_CHECKS = [
  { label: '8+ characters', test: (p: string) => p.length >= 8 },
  { label: 'Uppercase letter', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'Lowercase letter', test: (p: string) => /[a-z]/.test(p) },
  { label: 'Number', test: (p: string) => /[0-9]/.test(p) },
]

export default function RegisterPage() {
  const router = useRouter()
  const [step, setStep] = useState<1 | 2>(1)
  const [showPass, setShowPass] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const register = useRegister()

  const {
    register: field,
    handleSubmit,
    watch,
    setValue,
    trigger,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { role: 'CANDIDATE' },
  })

  const selectedRole = watch('role')
  const password = watch('password') ?? ''
  const phoneValue = watch('phone') ?? ''
  const phoneValidationMessage = getPhoneValidationMessage(phoneValue)

  const onSubmit = (data: FormValues) => {
    if (data.role === 'EMPLOYER') {
      router.push('/employers/register')
      return
    }

    register.mutate({
      email: data.email,
      password: data.password,
      firstName: data.firstName,
      lastName: data.lastName,
      role: data.role,
      phone: normalizePhoneNumberForApi(data.phone),
    })
  }

  const nextStep = async () => {
    const ok = await trigger(['role'])
    if (!ok) return

    if (selectedRole === 'EMPLOYER') {
      router.push('/employers/register')
      return
    }

    setStep(2)
  }

  return (
    <div className="min-h-screen flex">
      {/* Left brand panel */}
      <div className="hidden lg:flex flex-col justify-between w-[440px] bg-[#0D1B2A] p-12 flex-shrink-0">
        <Logo variant="white" size="lg" />

        <div>
          <h2 className="text-3xl font-bold text-white leading-tight mb-4">
            Join 1.2M+ students and 50K+ companies on Interview Axis
          </h2>
          <p className="text-gray-400 text-base leading-relaxed">
            The most trusted internship and early-talent platform built for India's next generation.
          </p>

          <div className="mt-10 space-y-4">
            {[
              'AI-powered opportunity matching',
              'Direct recruiter connections',
              'Real campus placement drives',
              'Certificate of completion',
            ].map((f) => (
              <div key={f} className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-[#C41E3A]/20 flex items-center justify-center flex-shrink-0">
                  <Check className="w-3 h-3 text-[#C41E3A]" />
                </div>
                <span className="text-gray-300 text-sm">{f}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-gray-600 text-xs">
          © 2024 Interview Axis. All rights reserved.
        </p>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center p-8 bg-gray-50">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <div className="lg:hidden mb-6">
              <Logo size="md" />
            </div>

            {/* Step indicator */}
            <div className="flex items-center gap-3 mb-6">
              {[1, 2].map((s) => (
                <div key={s} className="flex items-center gap-2">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${
                      step >= s
                        ? 'bg-[#C41E3A] text-white'
                        : 'bg-gray-200 text-gray-500'
                    }`}
                  >
                    {step > s ? <Check className="w-4 h-4" /> : s}
                  </div>
                  {s < 2 && (
                    <div
                      className={`h-0.5 w-12 transition-colors ${
                        step > s ? 'bg-[#C41E3A]' : 'bg-gray-200'
                      }`}
                    />
                  )}
                </div>
              ))}
              <span className="text-sm text-gray-500 ml-2">
                {step === 1 ? 'Choose your role' : 'Your details'}
              </span>
            </div>

            <h1 className="text-2xl font-bold text-gray-900">
              {step === 1 ? 'Get started for free' : 'Create your account'}
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              {step === 1
                ? 'What best describes you?'
                : 'Fill in your details to continue'}
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)}>
            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  {ROLES.map((role) => {
                    const Icon = role.icon
                    const isActive = selectedRole === role.value
                    return (
                      <button
                        key={role.value}
                        type="button"
                        onClick={() => setValue('role', role.value as any)}
                        className={`w-full rounded-lg border-2 p-3 text-left transition-all flex items-start gap-3 ${
                          isActive
                            ? 'border-[#C41E3A] bg-red-50'
                            : 'border-gray-200 bg-white hover:border-gray-300'
                        }`}
                      >
                        <div
                          className={`rounded-lg p-2 flex-shrink-0 ${
                            isActive ? 'bg-[#C41E3A]' : 'bg-gray-100'
                          }`}
                        >
                          <Icon
                            className={`w-4 h-4 ${isActive ? 'text-white' : 'text-gray-600'}`}
                          />
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900 text-sm">{role.label}</p>
                          <p className="text-gray-500 text-xs mt-0.5">{role.description}</p>
                        </div>
                        <div
                          className={`w-5 h-5 rounded-full border-2 flex-shrink-0 mt-0.5 flex items-center justify-center transition-colors ${
                            isActive ? 'border-[#C41E3A] bg-[#C41E3A]' : 'border-gray-300'
                          }`}
                        >
                          {isActive && <Check className="w-3 h-3 text-white" />}
                        </div>
                      </button>
                    )
                  })}

                  <button
                    type="button"
                    onClick={nextStep}
                    className="btn-primary w-full mt-6 flex items-center justify-center gap-2"
                  >
                    {selectedRole === 'EMPLOYER' ? 'View Plans' : 'Continue'}
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <p className="text-center text-sm text-gray-500">
                    Already have an account?{' '}
                    <Link href="/auth/login" className="text-[#C41E3A] font-medium hover:underline">
                      Sign in
                    </Link>
                  </p>
                </motion.div>
              )}

              {step === 2 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="space-y-4"
                >
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        First name
                      </label>
                      <input
                        {...field('firstName')}
                        placeholder="Rahul"
                        className="ia-input"
                      />
                      {errors.firstName && (
                        <p className="text-red-500 text-xs mt-1">{errors.firstName.message}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Last name
                      </label>
                      <input
                        {...field('lastName')}
                        placeholder="Sharma"
                        className="ia-input"
                      />
                      {errors.lastName && (
                        <p className="text-red-500 text-xs mt-1">{errors.lastName.message}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Email address
                    </label>
                    <input
                      {...field('email')}
                      type="email"
                      placeholder="rahul@example.com"
                      className="ia-input"
                    />
                    {errors.email && (
                      <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Phone{' '}
                      <span className="text-gray-400 font-normal">(optional)</span>
                    </label>
                    <input type="hidden" {...field('phone')} />
                    <PhoneInput
                      value={phoneValue}
                      onChange={(value) => setValue('phone', value, { shouldDirty: true, shouldValidate: true })}
                      wrapperClassName="w-full"
                      selectClassName="bg-white"
                      inputClassName="ia-input"
                      placeholder="98765 43210"
                    />
                    {errors.phone && (
                      <p className="text-red-500 text-xs mt-1">{errors.phone.message}</p>
                    )}
                    {!errors.phone && phoneValue && phoneValidationMessage && (
                      <p className="text-red-500 text-xs mt-1">{phoneValidationMessage}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        {...field('password')}
                        type={showPass ? 'text' : 'password'}
                        placeholder="Create a strong password"
                        className="ia-input pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass(!showPass)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {password && (
                      <div className="mt-2 grid grid-cols-2 gap-1">
                        {PASSWORD_CHECKS.map((c) => (
                          <div key={c.label} className="flex items-center gap-1.5">
                            <div
                              className={`w-3.5 h-3.5 rounded-full flex items-center justify-center ${
                                c.test(password) ? 'bg-emerald-500' : 'bg-gray-200'
                              }`}
                            >
                              {c.test(password) && <Check className="w-2 h-2 text-white" />}
                            </div>
                            <span
                              className={`text-xs ${
                                c.test(password) ? 'text-emerald-600' : 'text-gray-400'
                              }`}
                            >
                              {c.label}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                    {errors.password && (
                      <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Confirm password
                    </label>
                    <div className="relative">
                      <input
                        {...field('confirmPassword')}
                        type={showConfirm ? 'text' : 'password'}
                        placeholder="Repeat your password"
                        className="ia-input pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm(!showConfirm)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showConfirm ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    {errors.confirmPassword && (
                      <p className="text-red-500 text-xs mt-1">{errors.confirmPassword.message}</p>
                    )}
                  </div>

                  <div className="flex items-start gap-2">
                    <input
                      {...field('agreeTerms')}
                      type="checkbox"
                      id="terms"
                      className="mt-0.5 accent-[#C41E3A]"
                    />
                    <label htmlFor="terms" className="text-xs text-gray-600 leading-relaxed">
                      I agree to the{' '}
                      <Link href="/terms" className="text-[#C41E3A] hover:underline">
                        Terms of Service
                      </Link>{' '}
                      and{' '}
                      <Link href="/privacy" className="text-[#C41E3A] hover:underline">
                        Privacy Policy
                      </Link>
                    </label>
                  </div>
                  {errors.agreeTerms && (
                    <p className="text-red-500 text-xs">{errors.agreeTerms.message}</p>
                  )}

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="btn-outline flex items-center gap-2"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      Back
                    </button>
                    <button
                      type="submit"
                      disabled={register.isPending}
                      className="btn-primary flex-1 flex items-center justify-center gap-2"
                    >
                      {register.isPending ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Creating account...
                        </>
                      ) : (
                        <>
                          Create account
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </div>

                  <p className="text-center text-sm text-gray-500">
                    Already have an account?{' '}
                    <Link href="/auth/login" className="text-[#C41E3A] font-medium hover:underline">
                      Sign in
                    </Link>
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </form>
        </div>
      </div>
    </div>
  )
}
