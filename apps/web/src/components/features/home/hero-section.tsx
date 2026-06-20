'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Search, MapPin, Briefcase, TrendingUp, Zap, ArrowRight, Star } from 'lucide-react';

const POPULAR_SEARCHES = [
  'Software Engineering Intern', 'Product Management', 'Data Science',
  'UI/UX Design', 'Finance Intern', 'Marketing', 'Business Analyst',
];

const QUICK_STATS = [
  { value: '1M+', label: 'Active Candidates' },
  { value: '50K+', label: 'Companies Hiring' },
  { value: '500+', label: 'Partner Institutes' },
  { value: '2M+', label: 'Successful Placements' },
];

export function HeroSection() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [location, setLocation] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'internships' | 'jobs' | 'drives'>('all');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    if (location) params.set('location', location);
    const path = activeTab === 'drives' ? '/campus-drives' :
                 activeTab === 'internships' ? '/internships' :
                 activeTab === 'jobs' ? '/jobs' : '/opportunities';
    router.push(`${path}?${params.toString()}`);
  };

  return (
    <section className="relative min-h-screen flex items-center pt-16 overflow-hidden bg-white">

      {/* Background decoration */}
      <div className="absolute inset-0 hero-pattern opacity-50" />
      <div className="absolute top-0 right-0 w-[600px] h-[600px] rounded-full bg-gradient-to-bl from-crimson-50 via-transparent to-transparent opacity-60 blur-3xl" />
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full bg-gradient-to-tr from-navy-50 via-transparent to-transparent opacity-40 blur-3xl" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="max-w-4xl mx-auto text-center">

          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 bg-navy-800 text-white text-xs font-semibold px-4 py-1.5 rounded-full mb-8"
          >
            <Zap className="w-3.5 h-3.5 text-crimson-400" />
            <span>AI-Powered Talent Matching — Now Live</span>
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
          </motion.div>

          {/* Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-navy-800 leading-[1.1] mb-6"
          >
            Launch Your{' '}
            <span className="relative">
              <span className="text-gradient-crimson">Career</span>
              <svg
                className="absolute -bottom-1 left-0 w-full"
                viewBox="0 0 300 12"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M2 8 C50 2, 150 2, 298 8"
                  stroke="#C41E3A"
                  strokeWidth="3"
                  strokeLinecap="round"
                  fill="none"
                  opacity="0.4"
                />
              </svg>
            </span>
            {' '}with{' '}
            <span className="text-gradient-brand">Interviewaxis</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-lg sm:text-xl text-surface-600 mb-10 max-w-2xl mx-auto leading-relaxed"
          >
            The enterprise platform connecting top talent with leading companies.
            Find internships, fresher jobs, and campus drives — with AI that works for you.
          </motion.p>

          {/* Search Tabs */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="bg-white rounded-2xl shadow-card-xl border border-surface-200 p-2 mb-4"
          >
            {/* Tab switcher */}
            <div className="flex gap-1 mb-3 p-1 bg-surface-50 rounded-xl">
              {[
                { id: 'all', label: 'All Opportunities' },
                { id: 'internships', label: 'Internships' },
                { id: 'jobs', label: 'Jobs' },
                { id: 'drives', label: 'Campus Drives' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex-1 text-sm font-semibold py-2 rounded-lg transition-all duration-200 ${
                    activeTab === tab.id
                      ? 'bg-white text-navy-800 shadow-card'
                      : 'text-surface-500 hover:text-surface-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Search form */}
            <form onSubmit={handleSearch} className="flex gap-3">
              <div className="flex-1 relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
                <input
                  type="text"
                  placeholder="Job title, company, or skills..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="w-full h-12 pl-10 pr-4 rounded-xl border border-surface-200 bg-white text-sm
                             placeholder:text-surface-400 focus:outline-none focus:ring-2 focus:ring-crimson-500/20
                             focus:border-crimson-500 transition-colors"
                />
              </div>
              <div className="relative w-48">
                <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
                <input
                  type="text"
                  placeholder="Location or Remote"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full h-12 pl-10 pr-4 rounded-xl border border-surface-200 bg-white text-sm
                             placeholder:text-surface-400 focus:outline-none focus:ring-2 focus:ring-crimson-500/20
                             focus:border-crimson-500 transition-colors"
                />
              </div>
              <button
                type="submit"
                className="h-12 px-7 bg-crimson-500 hover:bg-crimson-600 text-white font-bold rounded-xl
                           transition-all shadow-crimson flex items-center gap-2 whitespace-nowrap"
              >
                Search <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </motion.div>

          {/* Popular searches */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="flex flex-wrap items-center justify-center gap-2 mb-16"
          >
            <span className="text-xs text-surface-500 font-medium">Popular:</span>
            {POPULAR_SEARCHES.map((s) => (
              <button
                key={s}
                onClick={() => { setQuery(s); }}
                className="text-xs font-medium px-3 py-1.5 rounded-full bg-surface-100 hover:bg-crimson-50
                           hover:text-crimson-600 text-surface-600 transition-colors"
              >
                {s}
              </button>
            ))}
          </motion.div>

          {/* Quick stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="grid grid-cols-2 sm:grid-cols-4 gap-6"
          >
            {QUICK_STATS.map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.5 + i * 0.1 }}
                className="text-center"
              >
                <div className="text-3xl font-bold text-navy-800">{stat.value}</div>
                <div className="text-sm text-surface-500 mt-1">{stat.label}</div>
              </motion.div>
            ))}
          </motion.div>

        </div>
      </div>
    </section>
  );
}
