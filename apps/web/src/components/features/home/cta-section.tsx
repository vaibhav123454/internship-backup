'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { ArrowRight, Zap } from 'lucide-react';
import { InterviewaxisLogo } from '@/components/shared/logo';

export function CtaSection() {
  return (
    <section className="py-24 bg-gradient-navy relative overflow-hidden">
      {/* Background dots */}
      <div className="absolute inset-0 opacity-5" style={{
        backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
        backgroundSize: '32px 32px',
      }} />
      {/* Crimson glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-crimson-500 opacity-10 blur-3xl" />

      <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <div className="flex justify-center mb-6">
            <InterviewaxisLogo variant="white" size="lg" href="/" showTM />
          </div>

          <h2 className="text-4xl sm:text-5xl font-bold text-white mb-6 leading-tight">
            Your Next Opportunity{' '}
            <span className="text-crimson-400">Starts Today</span>
          </h2>
          <p className="text-white/70 text-lg mb-10 max-w-2xl mx-auto leading-relaxed">
            Join 1.2 million candidates, 52,000 companies, and 680+ institutes who trust
            Interviewaxis to build careers and teams of tomorrow.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/auth/register?role=candidate"
              className="inline-flex items-center justify-center gap-2 bg-crimson-500 hover:bg-crimson-400
                         text-white font-bold px-8 py-3.5 rounded-xl transition-all shadow-crimson
                         hover:shadow-lg hover:-translate-y-0.5 text-base"
            >
              <Zap className="w-4.5 h-4.5" />
              Find Opportunities — It's Free
            </Link>
            <Link
              href="/employers/register"
              className="inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20
                         text-white font-bold px-8 py-3.5 rounded-xl border border-white/20
                         transition-all text-base"
            >
              Start Hiring <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <p className="text-white/40 text-sm mt-6">
            No credit card required · Setup in 2 minutes · Cancel anytime
          </p>
        </motion.div>
      </div>
    </section>
  );
}
