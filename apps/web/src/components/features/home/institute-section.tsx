'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { ArrowRight, GraduationCap, BarChart2, Calendar, FileSpreadsheet, Building2, Trophy } from 'lucide-react';

const features = [
  { icon: GraduationCap, title: 'Student Management', desc: 'Bulk upload, batch management, eligibility filtering' },
  { icon: Calendar, title: 'Drive Coordination', desc: 'Schedule and manage campus drives with 50K+ employers' },
  { icon: BarChart2, title: 'Placement Analytics', desc: 'Real-time dashboards, reports, and trend insights' },
  { icon: FileSpreadsheet, title: 'CSV/Excel Exports', desc: 'One-click placement reports for NAAC and NIRF' },
  { icon: Building2, title: 'Institute Microsite', desc: 'Branded pages showcasing placement stats & recruiters' },
  { icon: Trophy, title: 'Leaderboards', desc: 'Department-wise and batch-wise placement rankings' },
];

export function InstituteSection() {
  return (
    <section className="py-24 bg-surface-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">

          {/* Left — Visual */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="order-2 lg:order-1"
          >
            <div className="ia-card p-6 shadow-card-xl">
              {/* Mini dashboard mockup */}
              <div className="flex items-center justify-between mb-6">
                <div>
                  <div className="text-xs text-surface-500 font-medium">Institute Dashboard</div>
                  <div className="text-lg font-bold text-navy-800 mt-0.5">Placement Season 2026</div>
                </div>
                <span className="badge-navy">Live</span>
              </div>

              {/* Stats row */}
              <div className="grid grid-cols-3 gap-3 mb-6">
                {[
                  { v: '1,240', l: 'Students', c: 'bg-blue-50 text-blue-700' },
                  { v: '87%', l: 'Placed', c: 'bg-green-50 text-green-700' },
                  { v: '₹18L', l: 'Avg Package', c: 'bg-crimson-50 text-crimson-600' },
                ].map((s) => (
                  <div key={s.l} className={`rounded-xl p-3 ${s.c.split(' ')[0]}`}>
                    <div className={`text-xl font-bold ${s.c.split(' ')[1]}`}>{s.v}</div>
                    <div className={`text-xs font-medium mt-0.5 opacity-70`}>{s.l}</div>
                  </div>
                ))}
              </div>

              {/* Progress bars */}
              <div className="space-y-3 mb-6">
                {[
                  { dept: 'Computer Science', pct: 94, color: 'bg-blue-500' },
                  { dept: 'Electronics', pct: 88, color: 'bg-purple-500' },
                  { dept: 'Mechanical', pct: 72, color: 'bg-amber-500' },
                  { dept: 'Civil', pct: 65, color: 'bg-green-500' },
                ].map((d) => (
                  <div key={d.dept}>
                    <div className="flex justify-between text-xs font-medium mb-1">
                      <span className="text-surface-700">{d.dept}</span>
                      <span className="text-surface-500">{d.pct}%</span>
                    </div>
                    <div className="h-2 bg-surface-100 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${d.pct}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                        className={`h-full rounded-full ${d.color}`}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Recent companies */}
              <div>
                <div className="text-xs font-semibold text-surface-400 uppercase tracking-widest mb-3">
                  Top Recruiters This Season
                </div>
                <div className="flex flex-wrap gap-2">
                  {['Microsoft', 'Infosys', 'Amazon', 'Wipro', 'L&T', 'TATA'].map((c) => (
                    <span key={c} className="text-xs px-2.5 py-1 rounded-full bg-surface-100 text-surface-700 font-medium">
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right — Content */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="order-1 lg:order-2"
          >
            <div className="inline-flex items-center gap-2 text-crimson-500 font-semibold text-sm mb-3">
              <div className="w-5 h-0.5 bg-crimson-500 rounded" />
              For Universities & Institutes
            </div>
            <h2 className="text-3xl font-bold text-navy-800 mb-4">
              The Complete{' '}
              <span className="text-gradient-crimson">TPO Platform</span>{' '}
              for Modern Institutes
            </h2>
            <p className="text-surface-600 leading-relaxed mb-8">
              From student onboarding to final placement letters — manage your entire campus
              placement process digitally. Trusted by 680+ top institutes across India.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
              {features.map((f) => (
                <div key={f.title} className="flex items-start gap-2.5 p-3 rounded-lg hover:bg-white transition-colors">
                  <div className="w-8 h-8 rounded-lg bg-navy-800 flex items-center justify-center shrink-0">
                    <f.icon className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-navy-800">{f.title}</div>
                    <div className="text-xs text-surface-500 mt-0.5">{f.desc}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Link href="/institutes/register" className="btn-secondary flex items-center gap-2">
                Register Your Institute <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/institutes" className="btn-outline flex items-center gap-2">
                View Institute Plans
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
