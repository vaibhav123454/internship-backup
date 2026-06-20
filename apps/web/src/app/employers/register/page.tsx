'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, Loader2 } from 'lucide-react';
import { Logo } from '@/components/shared/logo';
import { PhoneInput } from '@/components/shared/phone-input';
import {
  getPhoneCountryIsoCode,
  getPhoneValidationMessage,
  normalizePhoneNumberForApi,
  splitPhoneNumber,
} from '@/lib/phone';
import { BillingCycle, formatPrice, getEmployerPlans, SAVE1_COUPON } from '@/lib/employer-pricing';
import { useCompleteEmployerCheckout, useCreateEmployerOrder } from '@/hooks/use-employer-checkout';

const schema = z
  .object({
    firstName: z.string().min(2, 'First name must be at least 2 characters'),
    lastName: z.string().min(2, 'Last name must be at least 2 characters'),
    companyName: z.string().min(2, 'Company name must be at least 2 characters'),
    email: z.string().email('Invalid email address'),
    country: z.string().min(2, 'Select a country'),
    phone: z
      .string()
      .min(1, 'Phone number is required')
      .refine((value) => !getPhoneValidationMessage(value), {
        message: 'Please enter a valid phone number',
      }),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Must include an uppercase letter')
      .regex(/[a-z]/, 'Must include a lowercase letter')
      .regex(/[0-9]/, 'Must include a number'),
    confirmPassword: z.string(),
    agreeTerms: z.literal(true, { errorMap: () => ({ message: 'You must accept terms' }) }),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type FormValues = z.infer<typeof schema>;
type PlanId = 'STARTER' | 'GROWTH' | 'PROFESSIONAL' | 'ENTERPRISE';

function loadRazorpayScript() {
  return new Promise<boolean>((resolve) => {
    if (typeof window === 'undefined') {
      resolve(false);
      return;
    }

    if ((window as any).Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function EmployerRegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('ANNUAL');
  const [selectedCountry, setSelectedCountry] = useState('IN');
  const [selectedPlanId, setSelectedPlanId] = useState<PlanId>('GROWTH');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLaunchingCheckout, setIsLaunchingCheckout] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState('');

  const createOrder = useCreateEmployerOrder();
  const completeCheckout = useCompleteEmployerCheckout();

  const {
    register,
    handleSubmit,
    setValue,
    trigger,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      companyName: '',
      country: 'IN',
      phone: '',
    },
  });

  const phoneValue = watch('phone') ?? '';
  const hasSave1Coupon = appliedCouponCode === SAVE1_COUPON;
  const plans = useMemo(
    () => getEmployerPlans(selectedCountry, billingCycle),
    [selectedCountry, billingCycle],
  );
  const displayedPlans = useMemo(
    () =>
      plans.map((plan) =>
        hasSave1Coupon && plan.id === selectedPlanId
          ? {
              ...plan,
              amount: 1,
              appliedCouponCode: SAVE1_COUPON,
            }
          : {
              ...plan,
              appliedCouponCode: undefined,
            },
      ),
    [hasSave1Coupon, plans, selectedPlanId],
  );
  const selectedPlan = displayedPlans.find((plan) => plan.id === selectedPlanId) ?? displayedPlans[0];
  const phoneCountryCode = splitPhoneNumber(phoneValue, '+91').countryCode;

  const syncCountryFromPhone = (value: string) => {
    const parsed = splitPhoneNumber(value, '+91');
    const isoCode = getPhoneCountryIsoCode(parsed.countryCode);
    setSelectedCountry(isoCode);
    setValue('country', isoCode, { shouldDirty: true, shouldValidate: true });
  };

  const applyCoupon = () => {
    const normalizedCode = couponInput.trim().toUpperCase();

    if (normalizedCode === SAVE1_COUPON) {
      setAppliedCouponCode(SAVE1_COUPON);
      setCouponInput(SAVE1_COUPON);
      toast.success('Coupon applied. Plan amount is now 1 in the selected country currency.');
      return;
    }

    setAppliedCouponCode('');
    toast.error('Invalid coupon code');
  };

  const onSubmit = async (values: FormValues) => {
    if (step === 1) {
      const isValid = await trigger();
      if (!isValid) return;
      setStep(2);
      return;
    }

    const razorpayKey = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    if (!razorpayKey) {
      toast.error('Razorpay key is missing in frontend configuration.');
      return;
    }

    setIsLaunchingCheckout(true);
    const companyName = String(values.companyName ?? '').trim();

    try {
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        throw new Error('Unable to load Razorpay checkout');
      }

      const order = await createOrder.mutateAsync({
        companyName,
        email: values.email,
        country: selectedCountry,
        planId: selectedPlanId,
        billingCycle,
        couponCode: appliedCouponCode || undefined,
      });
      const orderData = order?.data ?? order;

      const razorpay = new (window as any).Razorpay({
        key: razorpayKey,
        amount: orderData.amountInMinorUnits,
        currency: orderData.currency,
        name: 'Interview Axis',
        description: `${selectedPlan.name} employer plan`,
        order_id: orderData.orderId,
        prefill: {
          name: `${values.firstName} ${values.lastName}`.trim(),
          email: values.email,
          contact: normalizePhoneNumberForApi(values.phone) ?? undefined,
        },
        notes: {
          companyName,
          country: selectedCountry,
          planId: selectedPlanId,
          billingCycle,
          merchantId: orderData.merchantId,
        },
        theme: { color: '#C41E3A' },
        modal: {
          ondismiss: () => setIsLaunchingCheckout(false),
        },
        handler: async (response: any) => {
          try {
            const result: any = await completeCheckout.mutateAsync({
              firstName: values.firstName,
              lastName: values.lastName,
              companyName,
              email: values.email,
              phone: normalizePhoneNumberForApi(values.phone),
              password: values.password,
              country: selectedCountry,
              planId: selectedPlanId,
              billingCycle,
              agreeTerms: values.agreeTerms,
              couponCode: appliedCouponCode || undefined,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });

            const userId = result?.data?.userId ?? result?.userId;
            const email = result?.data?.email ?? result?.email ?? values.email;

            toast.success('Payment successful. Enter OTP to activate employer account.');
            router.push(`/auth/verify-email?userId=${userId}&email=${encodeURIComponent(email)}`);
          } finally {
            setIsLaunchingCheckout(false);
          }
        },
      });

      razorpay.open();
    } catch (error: any) {
      setIsLaunchingCheckout(false);
      toast.error(error?.message ?? 'Unable to start checkout. Please try again.');
    }
  };

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex w-[420px] flex-col justify-between bg-[#0D1B2A] p-12">
        <Logo variant="white" size="lg" />
        <div>
          <h2 className="mb-4 text-3xl font-bold leading-tight text-white">
            Join 1.2M+ students and 50K+ companies on Interview Axis
          </h2>
          <p className="text-base leading-relaxed text-gray-400">
            The most trusted internship and early-talent platform built for India's next generation.
          </p>
          <div className="mt-10 space-y-4">
            {[
              'AI-powered opportunity matching',
              'Direct recruiter connections',
              'Real campus placement drives',
              'Certificate of completion',
            ].map((feature) => (
              <div key={feature} className="flex items-center gap-3">
                <div className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-[#C41E3A]/20">
                  <Check className="h-3 w-3 text-[#C41E3A]" />
                </div>
                <span className="text-sm text-gray-300">{feature}</span>
              </div>
            ))}
          </div>
        </div>
        <p className="text-xs text-gray-600">© 2026 Interview Axis. All rights reserved.</p>
      </div>

      <div className="flex-1 bg-gray-50 p-8">
        <div className="mx-auto w-full max-w-2xl">
          <div className="mb-8">
            <div className="mb-6 lg:hidden">
              <Logo size="md" />
            </div>

            <div className="mb-6 flex items-center gap-3">
              {[1, 2].map((value) => (
                <div key={value} className="flex items-center gap-2">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${
                      step >= value ? 'bg-[#C41E3A] text-white' : 'bg-gray-200 text-gray-500'
                    }`}
                  >
                    {step > value ? <Check className="h-4 w-4" /> : value}
                  </div>
                  {value < 2 && <div className={`h-0.5 w-12 ${step > value ? 'bg-[#C41E3A]' : 'bg-gray-200'}`} />}
                </div>
              ))}
              <span className="ml-2 text-sm text-gray-500">{step === 1 ? 'Employer details' : 'Choose plan'}</span>
            </div>

            <h1 className="text-2xl font-bold text-gray-900">
              {step === 1 ? 'Create employer account' : 'Choose your plan'}
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              {step === 1 ? 'Fill your information first.' : 'Plans below are based on your phone country code.'}
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <input type="hidden" {...register('country')} />

              <AnimatePresence mode="wait">
                {step === 1 ? (
                  <motion.div
                    key="step-one"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-4"
                  >
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700">First name</label>
                        <input {...register('firstName')} placeholder="Aman" className="ia-input" />
                        {errors.firstName && <p className="mt-1 text-xs text-red-500">{errors.firstName.message}</p>}
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700">Last name</label>
                        <input {...register('lastName')} placeholder="Sharma" className="ia-input" />
                        {errors.lastName && <p className="mt-1 text-xs text-red-500">{errors.lastName.message}</p>}
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">Work email</label>
                      <input {...register('email')} type="email" placeholder="hr@company.com" className="ia-input" />
                      {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>}
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">Company name</label>
                      <input {...register('companyName')} placeholder="Interview Axis Pvt Ltd" className="ia-input" />
                      {errors.companyName && <p className="mt-1 text-xs text-red-500">{errors.companyName.message}</p>}
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">Phone number</label>
                      <input type="hidden" {...register('phone')} />
                      <PhoneInput
                        value={phoneValue}
                        onChange={(value) => {
                          setValue('phone', value, { shouldDirty: true, shouldValidate: true });
                          syncCountryFromPhone(value);
                        }}
                        onCountryCodeChange={(countryCode) => syncCountryFromPhone(`${countryCode} `)}
                        wrapperClassName="w-full"
                        selectClassName="bg-white"
                        inputClassName="ia-input"
                        placeholder="98765 43210"
                      />
                      {errors.phone && <p className="mt-1 text-xs text-red-500">{errors.phone.message}</p>}
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">Password</label>
                      <div className="relative">
                        <input
                          {...register('password')}
                          type={showPassword ? 'text' : 'password'}
                          placeholder="Create a strong password"
                          className="ia-input pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((value) => !value)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      {errors.password && <p className="mt-1 text-xs text-red-500">{errors.password.message}</p>}
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">Confirm password</label>
                      <div className="relative">
                        <input
                          {...register('confirmPassword')}
                          type={showConfirmPassword ? 'text' : 'password'}
                          placeholder="Repeat your password"
                          className="ia-input pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword((value) => !value)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                        >
                          {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      {errors.confirmPassword && (
                        <p className="mt-1 text-xs text-red-500">{errors.confirmPassword.message}</p>
                      )}
                    </div>

                    <div className="flex items-start gap-2">
                      <input {...register('agreeTerms')} type="checkbox" id="terms" className="mt-0.5 accent-[#C41E3A]" />
                      <label htmlFor="terms" className="text-xs leading-relaxed text-gray-600">
                        I agree to the <Link href="/terms" className="text-[#C41E3A] hover:underline">Terms of Service</Link> and{' '}
                        <Link href="/privacy" className="text-[#C41E3A] hover:underline">Privacy Policy</Link>
                      </label>
                    </div>
                    {errors.agreeTerms && <p className="text-xs text-red-500">{errors.agreeTerms.message}</p>}

                    <div className="flex gap-3 pt-2">
                      <Link href="/auth/register" className="btn-outline flex items-center gap-2">
                        <ArrowLeft className="h-4 w-4" />
                        Back
                      </Link>
                      <button type="submit" className="btn-primary flex-1 flex items-center justify-center gap-2">
                        Create account
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="step-two"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="space-y-5"
                  >
                    <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-sm font-semibold text-gray-900">Country-wise plans</p>
                          <p className="text-sm text-gray-600">Phone code: {phoneCountryCode}</p>
                        </div>

                        <div className="rounded-xl border border-gray-200 bg-white p-1">
                          {(['MONTHLY', 'ANNUAL'] as BillingCycle[]).map((cycle) => (
                            <button
                              key={cycle}
                              type="button"
                              onClick={() => setBillingCycle(cycle)}
                              className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                                billingCycle === cycle ? 'bg-[#C41E3A] text-white' : 'text-gray-600 hover:bg-gray-100'
                              }`}
                            >
                              {cycle === 'MONTHLY' ? 'Monthly' : 'Annual'}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      {displayedPlans.map((plan) => {
                        const isSelected = selectedPlanId === plan.id;

                        return (
                          <div
                            key={plan.id}
                            onClick={() => setSelectedPlanId(plan.id)}
                            role="radio"
                            aria-checked={isSelected}
                            tabIndex={0}
                            onKeyDown={(e) => e.key === 'Enter' && setSelectedPlanId(plan.id)}
                            className={`cursor-pointer rounded-2xl border-2 p-5 text-left ${
                              isSelected ? 'border-[#C41E3A] bg-red-50' : 'border-gray-200 bg-white hover:border-gray-300'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <p className="font-semibold text-gray-900">{plan.name}</p>
                                {plan.highlight && <p className="mt-1 text-xs font-medium text-[#C41E3A]">{plan.highlight}</p>}
                              </div>
                              <div
                                className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                                  isSelected ? 'border-[#C41E3A] bg-[#C41E3A]' : 'border-gray-300'
                                }`}
                              >
                                {isSelected && <Check className="h-3 w-3 text-white" />}
                              </div>
                            </div>

                            <div className="mt-4">
                              <p className="text-2xl font-bold text-gray-900">{formatPrice(plan.amount, plan.currency)}</p>
                              <p className="mt-1 text-xs text-gray-500">per {billingCycle === 'MONTHLY' ? 'month' : 'year'}</p>
                            </div>

                            {plan.appliedCouponCode === SAVE1_COUPON && (
                              <p className="mt-2 text-xs font-semibold text-emerald-700">
                                SAVE1 applied — price reduced to {formatPrice(1, plan.currency)}
                              </p>
                            )}

                            {plan.isFoundingPrice && (
                              <div className="mt-2 flex items-center gap-2 text-xs">
                                <span className="text-gray-400 line-through">{formatPrice(plan.originalAmount, plan.currency)}</span>
                                <span className="font-semibold text-emerald-700">Founding Employer Pricing</span>
                              </div>
                            )}

                            <div className="mt-4 space-y-2">
                              {plan.features.map((feature) => (
                                <div key={feature} className="flex items-start gap-2 text-xs text-gray-600">
                                  <Check className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-emerald-600" />
                                  <span>{feature}</span>
                                </div>
                              ))}
                            </div>

                            {/* Coupon input — shown only on the selected card */}
                            {isSelected && (
                              <div
                                className="mt-4 border-t border-gray-200 pt-4"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <p className="mb-2 text-xs font-medium text-gray-700">Apply coupon</p>
                                <div className="flex gap-2">
                                  <input
                                    value={couponInput}
                                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                                    placeholder="Enter coupon code"
                                    className="ia-input text-sm"
                                  />
                                  <button type="button" onClick={applyCoupon} className="btn-outline whitespace-nowrap text-xs">
                                    Apply
                                  </button>
                                </div>
                                {hasSave1Coupon && (
                                  <p className="mt-1.5 text-xs font-medium text-emerald-700">
                                    SAVE1 applied. Price is now {formatPrice(1, plan.currency)}.
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4">
                      <div className="grid gap-3 sm:grid-cols-3">
                        <div>
                          <p className="text-xs uppercase tracking-wide text-gray-500">Plan</p>
                          <p className="mt-1 text-sm font-semibold text-gray-900">{selectedPlan.name}</p>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-wide text-gray-500">Phone code</p>
                          <p className="mt-1 text-sm font-semibold text-gray-900">{phoneCountryCode}</p>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-wide text-gray-500">Pay now</p>
                          <p className="mt-1 text-sm font-semibold text-gray-900">
                            {formatPrice(selectedPlan.amount, selectedPlan.currency)}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-3 pt-2">
                      <button type="button" onClick={() => setStep(1)} className="btn-outline flex items-center gap-2">
                        <ArrowLeft className="h-4 w-4" />
                        Back
                      </button>
                      <button
                        type="submit"
                        disabled={isLaunchingCheckout || createOrder.isPending || completeCheckout.isPending}
                        className="btn-primary flex-1 flex items-center justify-center gap-2"
                      >
                        {isLaunchingCheckout || createOrder.isPending || completeCheckout.isPending ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Processing...
                          </>
                        ) : (
                          <>
                            Purchase plan
                            <ArrowRight className="h-4 w-4" />
                          </>
                        )}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
