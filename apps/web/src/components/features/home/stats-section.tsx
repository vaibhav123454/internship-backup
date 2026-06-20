'use client';

import { motion, useInView } from 'framer-motion';
import { useRef } from 'react';
import { TrendingUp, Users, Building2, GraduationCap, Award, Globe } from 'lucide-react';

const stats = [
  { icon: Users, value: '1.2M+', label: 'Registered Candidates', desc: 'Students & professionals' },
  { icon: Building2, value: '52K+', label: 'Hiring Companies', desc: 'Startups to Fortune 500' },
  { icon: GraduationCap, value: '680+', label: 'Partner Institutes', desc: 'Top colleges & universities' },
  { icon: Award, value: '2.8M+', label: 'Successful Hires', desc: 'Since inception' },
  { icon: Globe, value: '28', label: 'Cities Covered', desc: 'Pan-India + International' },
  { icon: TrendingUp, value: '94%', label: 'Placement Rate', desc: 'Active campus partners' },
];

export function StatsSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section ref={ref} className="py-24 bg-gradient-navy relative overflow-hidden">
      {/* Subtle background pattern */}
      <div className="absolute inset-0 opacity-5" style={{
        backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
        backgroundSize: '40px 40px',
      }} />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl font-bold text-white mb-4">
            India's Most Trusted Talent Platform
          </h2>
          <p className="text-navy-200 text-lg max-w-2xl mx-auto">
            Numbers that reflect real impact — from campus placements to enterprise hiring.
          </p>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-8">
          {stats.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 30 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="text-center group"
            >
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-white/10 mb-5
                              group-hover:bg-crimson-500/20 transition-colors">
                <stat.icon className="w-7 h-7 text-crimson-400" />
              </div>
              <div className="text-4xl font-bold text-white mb-1.5">{stat.value}</div>
              <div className="text-sm font-semibold text-white/90 mb-1">{stat.label}</div>
              <div className="text-xs text-white/50">{stat.desc}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
