'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { CheckCircle2, ArrowRight, Zap, Users, BarChart3, Shield } from 'lucide-react';

const features = [
  { icon: Zap, title: 'AI-Powered Screening', desc: 'Automatically rank candidates by skill match and profile quality' },
  { icon: Users, title: 'Campus Hiring Engine', desc: 'Schedule drives, manage registrations, and hire from 680+ institutes' },
  { icon: BarChart3, title: 'Hiring Analytics', desc: 'Real-time funnel analytics, source attribution, and DEI insights' },
  { icon: Shield, title: 'Verified Talent Pool', desc: 'Every candidate profile is scored, screened, and fraud-detected' },
];

const outcomes = [
  '70% faster time-to-hire vs traditional methods',
  'Access to 1.2M+ pre-screened candidates',
  'Dedicated campus recruitment workflow',
  'ATS-integrated employer dashboard',
  'Branded employer pages with reviews',
  'Bulk shortlisting and bulk communication',
];

export function EmployerSection() {
  return (
    <section className="py-24 bg-white overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">

          {/* Left — Content */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <div className="inline-flex items-center gap-2 text-crimson-500 font-semibold text-sm mb-3">
              <div className="w-5 h-0.5 bg-crimson-500 rounded" />
              For Employers
            </div>
            <h2 className="text-3xl font-bold text-navy-800 mb-4">
              Hire Smarter with the{' '}
              <span className="text-gradient-crimson">Interviewaxis Employer Platform</span>
            </h2>
            <p className="text-surface-600 leading-relaxed mb-8">
              From startup to enterprise, Interviewaxis gives you a complete hiring command
              center — with AI screening, campus drives, and rich analytics all in one place.
            </p>

            {/* Feature cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
              {features.map((f) => (
                <div key={f.title} className="flex items-start gap-3 p-4 rounded-xl bg-surface-50 border border-surface-200">
                  <div className="w-9 h-9 rounded-lg bg-crimson-50 flex items-center justify-center shrink-0">
                    <f.icon className="w-4.5 h-4.5 text-crimson-500" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-navy-800">{f.title}</div>
                    <div className="text-xs text-surface-500 mt-0.5">{f.desc}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Link href="/employers/register" className="btn-primary flex items-center gap-2">
                Start Hiring Free <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/employers" className="btn-outline flex items-center gap-2">
                View Employer Plans
              </Link>
            </div>
          </motion.div>

          {/* Right — Outcomes panel */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="relative"
          >
            <div className="absolute inset-0 bg-gradient-navy rounded-3xl opacity-5 -rotate-2" />
            <div className="relative bg-gradient-navy rounded-3xl p-8 text-white shadow-navy">
              <div className="text-xs font-semibold text-white/50 uppercase tracking-widest mb-5">
                Why Companies Choose Interviewaxis
              </div>
              <div className="space-y-4">
                {outcomes.map((item) => (
                  <div key={item} className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-crimson-400 shrink-0 mt-0.5" />
                    <span className="text-sm text-white/85 leading-relaxed">{item}</span>
                  </div>
                ))}
              </div>

              {/* Bottom stat bar */}
              <div className="mt-8 pt-6 border-t border-white/10 grid grid-cols-3 gap-4">
                {[
                  { v: '52K+', l: 'Companies' },
                  { v: '3.5x', l: 'Faster Hire' },
                  { v: '94%', l: 'Satisfaction' },
                ].map((s) => (
                  <div key={s.l} className="text-center">
                    <div className="text-2xl font-bold text-white">{s.v}</div>
                    <div className="text-xs text-white/50 mt-0.5">{s.l}</div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
