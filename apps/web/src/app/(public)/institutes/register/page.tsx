'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ArrowLeft, CheckCircle2, Loader2, Building2, GraduationCap, User, Mail, MapPin } from 'lucide-react';
import { PublicHeader } from '@/components/layout/public-header';
import { PublicFooter } from '@/components/layout/public-footer';
import { PhoneInput } from '@/components/shared/phone-input';
import { isValidPhoneNumber } from '@/lib/phone';

const INSTITUTE_TYPES = ['University', 'Autonomous College', 'Affiliated College', 'Deemed University', 'IIT/NIT/IIIT', 'IIM/B-School', 'Polytechnic', 'Other'];
const STATES = ['Andhra Pradesh', 'Delhi', 'Gujarat', 'Karnataka', 'Kerala', 'Maharashtra', 'Punjab', 'Rajasthan', 'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'West Bengal', 'Other'];
const STUDENT_RANGES = ['< 500', '500 – 1,000', '1,000 – 5,000', '5,000 – 10,000', '10,000+'];

type Step = 'institute' | 'tpo' | 'plan' | 'done';

const STEPS: { id: Step; label: string }[] = [
  { id: 'institute', label: 'Institute Details' },
  { id: 'tpo', label: 'TPO Contact' },
  { id: 'plan', label: 'Select Plan' },
];

const PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    price: 'Free',
    desc: 'Great for small colleges just getting started',
    highlight: false,
  },
  {
    id: 'growth',
    name: 'Growth',
    price: '₹29,999/yr',
    desc: 'For institutes with active placement programmes',
    highlight: true,
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 'Custom',
    desc: 'For large universities with 1,000+ students',
    highlight: false,
  },
];

export default function InstituteRegisterPage() {
  const [step, setStep] = useState<Step>('institute');
  const [loading, setLoading] = useState(false);
  const [tpoPhoneError, setTpoPhoneError] = useState('');

  const [institute, setInstitute] = useState({
    name: '',
    type: '',
    state: '',
    city: '',
    website: '',
    students: '',
  });

  const [tpo, setTpo] = useState({
    name: '',
    email: '',
    phone: '',
    designation: '',
  });

  const [selectedPlan, setSelectedPlan] = useState('growth');

  const currentIdx = STEPS.findIndex((s) => s.id === step);

  const handleInstituteNext = (e: React.FormEvent) => {
    e.preventDefault();
    setStep('tpo');
  };

  const handleTpoNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (tpo.phone && !isValidPhoneNumber(tpo.phone)) {
      setTpoPhoneError('Please enter a valid phone number with country code');
      return;
    }
    setTpoPhoneError('');
    setStep('plan');
  };

  const handleSubmit = async () => {
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1500));
    setLoading(false);
    setStep('done');
  };

  if (step === 'done') {
    return (
      <>
        <PublicHeader />
        <div className="min-h-screen pt-16 flex items-center justify-center bg-gray-50 px-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-md w-full bg-white rounded-2xl shadow-xl p-10 text-center"
          >
            <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-5">
              <CheckCircle2 className="w-8 h-8 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-[#0D1B2A] mb-2">Registration Submitted!</h2>
            <p className="text-gray-500 mb-2">
              Welcome to Interviewaxis, <span className="font-semibold text-[#0D1B2A]">{institute.name}</span>.
            </p>
            <p className="text-sm text-gray-500 mb-8">
              Our team will verify your institute and activate your account within <strong>24-48 hours</strong>.
              A confirmation email has been sent to <strong>{tpo.email}</strong>.
            </p>
            <div className="space-y-3">
              <Link
                href="/auth/login"
                className="block w-full py-3 bg-[#C41E3A] text-white font-bold rounded-xl hover:bg-[#a01830] transition-colors"
              >
                Go to Login
              </Link>
              <Link href="/" className="block text-sm text-gray-500 hover:text-gray-700">
                Return to Home
              </Link>
            </div>
          </motion.div>
        </div>
        <PublicFooter />
      </>
    );
  }

  return (
    <>
      <PublicHeader />

      <div className="min-h-screen pt-16 bg-gray-50">
        <div className="max-w-2xl mx-auto px-4 py-12">
          {/* Back to plans */}
          <Link href="/institutes" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6">
            <ArrowLeft className="w-4 h-4" /> Back to Plans
          </Link>

          {/* Header */}
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-[#0D1B2A]">Register Your Institute</h1>
            <p className="text-gray-500 text-sm mt-1">Join 680+ institutes transforming campus placements</p>
          </div>

          {/* Step indicator */}
          <div className="flex items-center gap-2 mb-8">
            {STEPS.map((s, i) => (
              <div key={s.id} className="flex items-center gap-2 flex-1">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 transition-colors ${
                  i < currentIdx ? 'bg-green-500 text-white' :
                  i === currentIdx ? 'bg-[#C41E3A] text-white' :
                  'bg-gray-200 text-gray-400'
                }`}>
                  {i < currentIdx ? <CheckCircle2 className="w-4 h-4" /> : i + 1}
                </div>
                <span className={`text-xs font-medium hidden sm:block ${i === currentIdx ? 'text-[#0D1B2A]' : 'text-gray-400'}`}>
                  {s.label}
                </span>
                {i < STEPS.length - 1 && <div className="flex-1 h-px bg-gray-200 mx-1" />}
              </div>
            ))}
          </div>

          <AnimatePresence mode="wait">
            {/* Step 1 — Institute Details */}
            {step === 'institute' && (
              <motion.form
                key="institute"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                onSubmit={handleInstituteNext}
                className="bg-white rounded-2xl border border-gray-100 p-7 shadow-sm space-y-5"
              >
                <div className="flex items-center gap-2 mb-2">
                  <Building2 className="w-5 h-5 text-[#C41E3A]" />
                  <h2 className="text-base font-bold text-[#0D1B2A]">Institute Information</h2>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Institute Name *</label>
                  <input
                    required
                    value={institute.name}
                    onChange={(e) => setInstitute({ ...institute, name: e.target.value })}
                    placeholder="e.g. Symbiosis Institute of Technology"
                    className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C41E3A] transition-colors"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Institute Type *</label>
                    <select
                      required
                      value={institute.type}
                      onChange={(e) => setInstitute({ ...institute, type: e.target.value })}
                      className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C41E3A] transition-colors bg-white"
                    >
                      <option value="">Select type</option>
                      {INSTITUTE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Total Students *</label>
                    <select
                      required
                      value={institute.students}
                      onChange={(e) => setInstitute({ ...institute, students: e.target.value })}
                      className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C41E3A] transition-colors bg-white"
                    >
                      <option value="">Select range</option>
                      {STUDENT_RANGES.map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">State *</label>
                    <select
                      required
                      value={institute.state}
                      onChange={(e) => setInstitute({ ...institute, state: e.target.value })}
                      className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C41E3A] transition-colors bg-white"
                    >
                      <option value="">Select state</option>
                      {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">City *</label>
                    <input
                      required
                      value={institute.city}
                      onChange={(e) => setInstitute({ ...institute, city: e.target.value })}
                      placeholder="e.g. Pune"
                      className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C41E3A] transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Website</label>
                  <input
                    value={institute.website}
                    onChange={(e) => setInstitute({ ...institute, website: e.target.value })}
                    placeholder="https://www.yourinstitute.edu.in"
                    type="url"
                    className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C41E3A] transition-colors"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 py-3 bg-[#C41E3A] text-white font-bold rounded-xl hover:bg-[#a01830] transition-colors"
                >
                  Continue <ArrowRight className="w-4 h-4" />
                </button>
              </motion.form>
            )}

            {/* Step 2 — TPO Contact */}
            {step === 'tpo' && (
              <motion.form
                key="tpo"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                onSubmit={handleTpoNext}
                className="bg-white rounded-2xl border border-gray-100 p-7 shadow-sm space-y-5"
              >
                <div className="flex items-center gap-2 mb-2">
                  <GraduationCap className="w-5 h-5 text-[#C41E3A]" />
                  <h2 className="text-base font-bold text-[#0D1B2A]">TPO Contact Details</h2>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Full Name *</label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        required
                        value={tpo.name}
                        onChange={(e) => setTpo({ ...tpo, name: e.target.value })}
                        placeholder="Dr. Priya Sharma"
                        className="w-full pl-9 border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C41E3A] transition-colors"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Designation *</label>
                    <input
                      required
                      value={tpo.designation}
                      onChange={(e) => setTpo({ ...tpo, designation: e.target.value })}
                      placeholder="Training & Placement Officer"
                      className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C41E3A] transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Work Email *</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      required
                      type="email"
                      value={tpo.email}
                      onChange={(e) => setTpo({ ...tpo, email: e.target.value })}
                      placeholder="tpo@yourinstitute.edu.in"
                      className="w-full pl-9 border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C41E3A] transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Phone Number <span className="text-gray-400 font-normal">(optional)</span>
                  </label>
                  <PhoneInput
                    value={tpo.phone}
                    onChange={(value) => {
                      setTpo({ ...tpo, phone: value });
                      if (tpoPhoneError) {
                        setTpoPhoneError(!value || isValidPhoneNumber(value) ? '' : 'Please enter a valid phone number with country code');
                      }
                    }}
                    wrapperClassName="w-full"
                    selectClassName="border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:border-[#C41E3A]"
                    inputClassName="border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:border-[#C41E3A]"
                    placeholder="98765 43210"
                  />
                  {tpoPhoneError && (
                    <p className="mt-1 text-xs text-red-500">{tpoPhoneError}</p>
                  )}
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setStep('institute')}
                    className="flex-1 py-3 border border-gray-200 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back
                  </button>
                  <button
                    type="submit"
                    className="flex-1 flex items-center justify-center gap-2 py-3 bg-[#C41E3A] text-white font-bold rounded-xl hover:bg-[#a01830] transition-colors"
                  >
                    Continue <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.form>
            )}

            {/* Step 3 — Plan selection */}
            {step === 'plan' && (
              <motion.div
                key="plan"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                <div className="bg-white rounded-2xl border border-gray-100 p-7 shadow-sm">
                  <div className="flex items-center gap-2 mb-5">
                    <CheckCircle2 className="w-5 h-5 text-[#C41E3A]" />
                    <h2 className="text-base font-bold text-[#0D1B2A]">Choose Your Plan</h2>
                  </div>

                  <div className="space-y-3 mb-6">
                    {PLANS.map((plan) => (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => setSelectedPlan(plan.id)}
                        className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-all ${
                          selectedPlan === plan.id
                            ? plan.highlight
                              ? 'border-[#C41E3A] bg-red-50'
                              : 'border-[#0D1B2A] bg-navy-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                          selectedPlan === plan.id ? 'border-[#C41E3A] bg-[#C41E3A]' : 'border-gray-300'
                        }`}>
                          {selectedPlan === plan.id && <div className="w-2 h-2 rounded-full bg-white" />}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[#0D1B2A] text-sm">{plan.name}</span>
                            {plan.highlight && (
                              <span className="text-xs px-2 py-0.5 bg-[#C41E3A] text-white rounded-full font-semibold">Popular</span>
                            )}
                          </div>
                          <div className="text-xs text-gray-500 mt-0.5">{plan.desc}</div>
                        </div>
                        <span className="font-bold text-[#0D1B2A] text-sm flex-shrink-0">{plan.price}</span>
                      </button>
                    ))}
                  </div>

                  <p className="text-xs text-gray-400 text-center mb-5">
                    You can upgrade or change your plan any time after registration.
                  </p>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setStep('tpo')}
                      className="flex-1 py-3 border border-gray-200 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
                    >
                      <ArrowLeft className="w-4 h-4" /> Back
                    </button>
                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={loading}
                      className="flex-1 flex items-center justify-center gap-2 py-3 bg-[#C41E3A] text-white font-bold rounded-xl hover:bg-[#a01830] transition-colors disabled:opacity-70"
                    >
                      {loading ? (
                        <><Loader2 className="w-4 h-4 animate-spin" /> Submitting...</>
                      ) : (
                        <>Complete Registration <ArrowRight className="w-4 h-4" /></>
                      )}
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <PublicFooter />
    </>
  );
}
