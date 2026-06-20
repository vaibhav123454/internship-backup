'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  MapPin, Clock, DollarSign, Briefcase, ArrowRight,
  BookmarkPlus, ExternalLink, Star, Building2,
} from 'lucide-react';
import { cn, WORK_MODE_LABELS, OPPORTUNITY_TYPE_LABELS } from '@/lib/utils';

const MOCK_OPPORTUNITIES = [
  {
    id: '1',
    title: 'Software Engineering Intern',
    company: { name: 'Google', logoUrl: null, slug: 'google', rating: 4.8, size: '10000+' },
    type: 'INTERNSHIP',
    workMode: 'HYBRID',
    locations: [{ city: 'Bangalore', state: 'Karnataka' }],
    salaryMin: 80000,
    salaryMax: 100000,
    duration: '6 months',
    skills: ['React', 'Node.js', 'Python'],
    isFeatured: true,
    isUrgent: false,
    applicationDeadline: '2026-02-15',
    applicationCount: 847,
  },
  {
    id: '2',
    title: 'Product Management Trainee',
    company: { name: 'Flipkart', logoUrl: null, slug: 'flipkart', rating: 4.5, size: '5000+' },
    type: 'FRESHER_JOB',
    workMode: 'ONSITE',
    locations: [{ city: 'Bangalore', state: 'Karnataka' }],
    salaryMin: 1200000,
    salaryMax: 1500000,
    duration: null,
    skills: ['Product Strategy', 'Analytics', 'SQL'],
    isFeatured: true,
    isUrgent: true,
    applicationDeadline: '2026-02-10',
    applicationCount: 1243,
  },
  {
    id: '3',
    title: 'Data Science Intern',
    company: { name: 'Microsoft', logoUrl: null, slug: 'microsoft', rating: 4.7, size: '10000+' },
    type: 'INTERNSHIP',
    workMode: 'REMOTE',
    locations: [{ city: 'Hyderabad', state: 'Telangana' }],
    salaryMin: 75000,
    salaryMax: 90000,
    duration: '3 months',
    skills: ['Python', 'Machine Learning', 'TensorFlow'],
    isFeatured: false,
    isUrgent: false,
    applicationDeadline: '2026-02-20',
    applicationCount: 562,
  },
  {
    id: '4',
    title: 'UI/UX Design Intern',
    company: { name: 'Razorpay', logoUrl: null, slug: 'razorpay', rating: 4.6, size: '2000+' },
    type: 'INTERNSHIP',
    workMode: 'HYBRID',
    locations: [{ city: 'Bangalore', state: 'Karnataka' }],
    salaryMin: 40000,
    salaryMax: 60000,
    duration: '4 months',
    skills: ['Figma', 'User Research', 'Prototyping'],
    isFeatured: false,
    isUrgent: true,
    applicationDeadline: '2026-02-12',
    applicationCount: 328,
  },
  {
    id: '5',
    title: 'Backend Engineer — Fresher',
    company: { name: 'CRED', logoUrl: null, slug: 'cred', rating: 4.3, size: '500+' },
    type: 'FRESHER_JOB',
    workMode: 'HYBRID',
    locations: [{ city: 'Bangalore', state: 'Karnataka' }],
    salaryMin: 1000000,
    salaryMax: 1400000,
    duration: null,
    skills: ['Go', 'Kafka', 'PostgreSQL'],
    isFeatured: false,
    isUrgent: false,
    applicationDeadline: '2026-03-01',
    applicationCount: 445,
  },
  {
    id: '6',
    title: 'Finance & Investment Analyst',
    company: { name: 'Goldman Sachs', logoUrl: null, slug: 'goldman-sachs', rating: 4.9, size: '10000+' },
    type: 'INTERNSHIP',
    workMode: 'ONSITE',
    locations: [{ city: 'Mumbai', state: 'Maharashtra' }],
    salaryMin: 120000,
    salaryMax: 150000,
    duration: '6 months',
    skills: ['Financial Modeling', 'Excel', 'Valuation'],
    isFeatured: true,
    isUrgent: false,
    applicationDeadline: '2026-02-28',
    applicationCount: 2105,
  },
];

function formatSalaryBadge(type: string, min: number, max: number, duration?: string | null) {
  if (type === 'INTERNSHIP') {
    const monthly = Math.round((min + max) / 2 / (duration?.includes('6') ? 6 : 3));
    return `₹${Math.round(monthly / 1000)}K/mo`;
  }
  return `${(min / 100000).toFixed(0)}–${(max / 100000).toFixed(0)} LPA`;
}

function CompanyInitial({ name, className }: { name: string; className?: string }) {
  const colors = [
    'bg-blue-600', 'bg-green-600', 'bg-purple-600', 'bg-amber-600',
    'bg-pink-600', 'bg-indigo-600', 'bg-teal-600', 'bg-rose-600',
  ];
  const color = colors[name.charCodeAt(0) % colors.length];
  return (
    <div className={cn('flex items-center justify-center text-white font-bold text-sm rounded-xl', color, className)}>
      {name.charAt(0)}
    </div>
  );
}

export function FeaturedOpportunities() {
  return (
    <section className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="flex items-end justify-between mb-10">
          <div>
            <div className="inline-flex items-center gap-2 text-crimson-500 font-semibold text-sm mb-2">
              <div className="w-5 h-0.5 bg-crimson-500 rounded" />
              Featured Opportunities
            </div>
            <h2 className="text-3xl font-bold text-navy-800">Top Roles Hiring Now</h2>
            <p className="text-surface-500 mt-2">
              Curated by our team — quality over quantity.
            </p>
          </div>
          <Link
            href="/opportunities"
            className="hidden sm:flex items-center gap-1.5 text-sm font-semibold text-crimson-500
                       hover:text-crimson-600 transition-colors"
          >
            View all opportunities <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Filter pills */}
        <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
          {['All', 'Internships', 'Fresher Jobs', 'Remote', 'Bangalore', 'Mumbai', 'Hyderabad'].map((f) => (
            <button
              key={f}
              className={cn(
                'shrink-0 text-sm font-medium px-4 py-1.5 rounded-full transition-all',
                f === 'All'
                  ? 'bg-navy-800 text-white'
                  : 'bg-surface-100 text-surface-600 hover:bg-surface-200',
              )}
            >
              {f}
            </button>
          ))}
        </div>

        {/* Job Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {MOCK_OPPORTUNITIES.map((opp, i) => (
            <motion.div
              key={opp.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-50px' }}
              transition={{ duration: 0.4, delay: i * 0.05 }}
            >
              <Link href={`/opportunities/${opp.id}`}>
                <div className="group ia-card-hover p-5 flex flex-col gap-4 h-full">

                  {/* Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <CompanyInitial name={opp.company.name} className="w-11 h-11 shrink-0" />
                      <div>
                        <div className="text-xs font-medium text-surface-500">{opp.company.name}</div>
                        <div className="text-base font-bold text-navy-800 group-hover:text-crimson-500 transition-colors leading-tight mt-0.5">
                          {opp.title}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={(e) => { e.preventDefault(); }}
                      className="shrink-0 p-1.5 rounded-lg hover:bg-surface-100 text-surface-400
                                 hover:text-crimson-500 transition-colors"
                    >
                      <BookmarkPlus className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Tags row */}
                  <div className="flex flex-wrap gap-1.5">
                    <span className={cn(
                      'text-xs font-medium px-2.5 py-1 rounded-full',
                      opp.type === 'INTERNSHIP' ? 'tag-internship' : 'tag-full-time',
                    )}>
                      {OPPORTUNITY_TYPE_LABELS[opp.type]}
                    </span>
                    <span className={cn(
                      'text-xs font-medium px-2.5 py-1 rounded-full border',
                      opp.workMode === 'REMOTE' ? 'tag-remote' :
                      opp.workMode === 'HYBRID' ? 'tag-hybrid' : 'bg-surface-50 text-surface-600 border-surface-200',
                    )}>
                      {WORK_MODE_LABELS[opp.workMode]}
                    </span>
                    {opp.isUrgent && (
                      <span className="badge-crimson">Urgent</span>
                    )}
                    {opp.isFeatured && (
                      <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-100">
                        ⭐ Featured
                      </span>
                    )}
                  </div>

                  {/* Details */}
                  <div className="flex flex-col gap-2 text-sm text-surface-500">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      {opp.locations[0].city}, {opp.locations[0].state}
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="flex items-center gap-1.5">
                        <DollarSign className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-navy-800 font-semibold text-sm">
                          {formatSalaryBadge(opp.type, opp.salaryMin, opp.salaryMax, opp.duration)}
                        </span>
                      </span>
                      {opp.duration && (
                        <span className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          {opp.duration}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Skills */}
                  <div className="flex flex-wrap gap-1.5">
                    {opp.skills.slice(0, 3).map((skill) => (
                      <span
                        key={skill}
                        className="text-xs px-2 py-0.5 rounded bg-surface-100 text-surface-600"
                      >
                        {skill}
                      </span>
                    ))}
                    {opp.skills.length > 3 && (
                      <span className="text-xs px-2 py-0.5 rounded bg-surface-100 text-surface-500">
                        +{opp.skills.length - 3}
                      </span>
                    )}
                  </div>

                  {/* Footer */}
                  <div className="flex items-center justify-between pt-3 border-t border-surface-100 mt-auto">
                    <div className="text-xs text-surface-400">
                      {opp.applicationCount.toLocaleString()} applicants
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                      <span className="text-xs font-medium text-surface-600">{opp.company.rating}</span>
                    </div>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>

        {/* Mobile CTA */}
        <div className="mt-8 sm:hidden text-center">
          <Link href="/opportunities" className="btn-secondary inline-flex items-center gap-2">
            View All Opportunities <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
