'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  GraduationCap,
  BarChart2,
  Calendar,
  FileSpreadsheet,
  Building2,
  Trophy,
  ArrowRight,
  Zap,
} from 'lucide-react';
import { PublicHeader } from '@/components/layout/public-header';
import { PublicFooter } from '@/components/layout/public-footer';

const PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    price: 'Free',
    sub: 'forever',
    badge: null,
    color: 'border-surface-200',
    btnClass: 'border border-navy-800 text-navy-800 hover:bg-navy-50',
    features: [
      'Up to 100 students',
      'Basic placement tracking',
      '5 campus drives/year',
      'Standard reports',
      'Email support',
    ],
    missing: ['AI matching', 'Advanced analytics', 'API access', 'Dedicated CSM'],
  },
  {
    id: 'growth',
    name: 'Growth',
    price: '₹29,999',
    sub: '/year',
    badge: 'Most Popular',
    color: 'border-[#C41E3A] ring-2 ring-[#C41E3A]/20',
    btnClass: 'bg-[#C41E3A] text-white hover:bg-[#a01830]',
    features: [
      'Up to 1,000 students',
      'Full placement lifecycle',
      'Unlimited campus drives',
      'AI-powered matching',
      'Advanced analytics dashboard',
      'CSV/Excel & NAAC exports',
      'Institute microsite',
      'Priority email & chat support',
    ],
    missing: ['API access', 'Dedicated CSM'],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 'Custom',
    sub: 'per year',
    badge: null,
    color: 'border-[#0D1B2A]',
    btnClass: 'bg-[#0D1B2A] text-white hover:bg-[#1a2e47]',
    features: [
      'Unlimited students',
      'Full placement lifecycle',
      'Unlimited campus drives',
      'AI-powered matching',
      'Advanced analytics & custom reports',
      'CSV/Excel, NAAC & NIRF exports',
      'Branded institute microsite',
      'API access & integrations',
      'Dedicated Customer Success Manager',
      'SLA-backed support',
    ],
    missing: [],
  },
];

const FEATURES = [
  { icon: GraduationCap, title: 'Student Management', desc: 'Bulk upload, batch management, eligibility filtering, and profile verification' },
  { icon: Calendar, title: 'Drive Coordination', desc: 'Schedule and manage campus drives with 50K+ partner employers across India' },
  { icon: BarChart2, title: 'Placement Analytics', desc: 'Real-time dashboards, placement trends, department-wise reports' },
  { icon: FileSpreadsheet, title: 'NAAC/NIRF Exports', desc: 'One-click formatted exports for accreditation submissions' },
  { icon: Building2, title: 'Institute Microsite', desc: 'Branded pages showcasing placement stats, top recruiters, and student achievements' },
  { icon: Trophy, title: 'Leaderboards', desc: 'Department-wise and batch-wise placement rankings to drive healthy competition' },
];

const TESTIMONIALS = [
  {
    quote: 'Interviewaxis reduced our placement coordination effort by 60%. The automated scheduling and real-time tracking is a game changer.',
    name: 'Dr. Priya Nair',
    title: 'TPO, VIT Vellore',
    initials: 'PN',
  },
  {
    quote: 'Our placement percentage jumped from 72% to 91% in one year after onboarding. The AI matching brings the right companies to our students.',
    name: 'Prof. Rajesh Sharma',
    title: 'Head of Placements, SRM University',
    initials: 'RS',
  },
  {
    quote: "The NAAC export feature alone saved our team weeks of manual work. The NIRF data compiles in minutes now.",
    name: 'Ms. Anita Kulkarni',
    title: 'Placement Officer, Symbiosis Pune',
    initials: 'AK',
  },
];

export default function InstitutesPage() {
  return (
    <>
      <PublicHeader />

      <div className="pt-16">
        {/* Hero */}
        <section className="py-20 bg-gradient-to-br from-[#0D1B2A] to-[#1a2e47] text-white">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="inline-flex items-center gap-2 bg-white/10 text-white/80 text-xs font-semibold px-4 py-1.5 rounded-full mb-6">
                <Zap className="w-3.5 h-3.5 text-[#C41E3A]" />
                Trusted by 680+ Institutes across India
              </div>
              <h1 className="text-4xl sm:text-5xl font-bold leading-tight mb-5">
                The Complete TPO Platform<br />
                <span className="text-[#C41E3A]">for Modern Institutes</span>
              </h1>
              <p className="text-white/60 text-lg max-w-2xl mx-auto mb-8">
                Digitise your entire campus placement process — from student onboarding to offer letter collection.
                Reduce workload, increase placement rates, and generate accreditation reports in one click.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link
                  href="/institutes/register"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#C41E3A] hover:bg-[#a01830] text-white font-bold rounded-xl transition-colors"
                >
                  Register Your Institute <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#plans"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-xl transition-colors border border-white/20"
                >
                  View Plans
                </a>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Features */}
        <section className="py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-[#0D1B2A] mb-3">Everything your TPO team needs</h2>
              <p className="text-gray-500 max-w-xl mx-auto">Purpose-built tools for India's placement offices — not generic HR software.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {FEATURES.map((f, i) => (
                <motion.div
                  key={f.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08 }}
                  className="p-6 rounded-2xl border border-gray-100 hover:border-gray-200 hover:shadow-lg transition-all"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#0D1B2A] flex items-center justify-center mb-4">
                    <f.icon className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="font-bold text-[#0D1B2A] mb-1">{f.title}</h3>
                  <p className="text-sm text-gray-500 leading-relaxed">{f.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Plans */}
        <section id="plans" className="py-20 bg-gray-50">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-[#0D1B2A] mb-3">Simple, transparent pricing</h2>
              <p className="text-gray-500">Start free. Scale as your placement programme grows.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {PLANS.map((plan, i) => (
                <motion.div
                  key={plan.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className={`relative bg-white rounded-2xl border-2 p-7 ${plan.color}`}
                >
                  {plan.badge && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 bg-[#C41E3A] text-white text-xs font-bold rounded-full">
                      {plan.badge}
                    </div>
                  )}
                  <div className="mb-6">
                    <h3 className="text-lg font-bold text-[#0D1B2A] mb-1">{plan.name}</h3>
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-bold text-[#0D1B2A]">{plan.price}</span>
                      <span className="text-sm text-gray-500">{plan.sub}</span>
                    </div>
                  </div>

                  <ul className="space-y-2.5 mb-6">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm text-gray-700">
                        <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                        {f}
                      </li>
                    ))}
                    {plan.missing.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm text-gray-400 line-through">
                        <div className="w-4 h-4 rounded-full border border-gray-200 mt-0.5 flex-shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>

                  <Link
                    href="/institutes/register"
                    className={`block w-full text-center py-2.5 rounded-xl font-semibold text-sm transition-colors ${plan.btnClass}`}
                  >
                    {plan.price === 'Custom' ? 'Contact Sales' : 'Get Started'}
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section className="py-20 bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-[#0D1B2A] mb-3">Trusted by placement officers nationwide</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {TESTIMONIALS.map((t, i) => (
                <motion.div
                  key={t.name}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="p-6 rounded-2xl bg-gray-50 border border-gray-100"
                >
                  <p className="text-sm text-gray-700 leading-relaxed mb-5 italic">&quot;{t.quote}&quot;</p>
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-[#0D1B2A] text-white flex items-center justify-center text-xs font-bold">
                      {t.initials}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-[#0D1B2A]">{t.name}</div>
                      <div className="text-xs text-gray-500">{t.title}</div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-16 bg-[#C41E3A]">
          <div className="max-w-3xl mx-auto px-4 text-center">
            <h2 className="text-3xl font-bold text-white mb-4">Ready to transform your placement process?</h2>
            <p className="text-white/80 mb-8">Join 680+ institutes already using Interviewaxis. Setup takes under 30 minutes.</p>
            <Link
              href="/institutes/register"
              className="inline-flex items-center gap-2 px-8 py-3.5 bg-white text-[#C41E3A] font-bold rounded-xl hover:bg-gray-100 transition-colors"
            >
              Register Your Institute Free <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </div>

      <PublicFooter />
    </>
  );
}
