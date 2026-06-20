'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  Send, Bookmark, Eye, TrendingUp, ArrowRight, CalendarDays,
  Zap, Trophy, CheckCircle2, ChevronRight, Sparkles, Target,
} from 'lucide-react';
import { cn, APPLICATION_STATUS_COLORS, timeAgo } from '@/lib/utils';
import { apiClient } from '@/lib/api';
import { useCurrentUser } from '@/hooks/use-auth';
import { useCandidateAnalytics, useCandidateDashboard } from '@/hooks/use-analytics';
import { useMyApplications } from '@/hooks/use-applications';
import { normalizeSavedJobsResponse, readSavedJobsCache } from '@/lib/saved-jobs-cache';

const INTERVIEW_JOIN_EARLY_MS = 5 * 60 * 1000;
const INTERVIEW_ACTIVE_WINDOW_MS = 2 * 60 * 60 * 1000;

function canJoinInterview(scheduledAt: string, now: number) {
  const start = new Date(scheduledAt).getTime();
  return now >= start - INTERVIEW_JOIN_EARLY_MS && now <= start + INTERVIEW_ACTIVE_WINDOW_MS;
}

const APPLICATION_STATUS_LABELS: Record<string, string> = {
  APPLIED: 'Applied',
  UNDER_REVIEW: 'Under Review',
  SHORTLISTED: 'Shortlisted',
  INTERVIEW_SCHEDULED: 'Interview Scheduled',
  OFFER_EXTENDED: 'Offer Received',
  OFFER_ACCEPTED: 'Offer Accepted',
  REJECTED: 'Rejected',
  WITHDRAWN: 'Withdrawn',
};

export default function CandidateDashboard() {
  const router = useRouter();
  const [currentTime, setCurrentTime] = useState(() => Date.now());
  const { data: user } = useCurrentUser();
  const { data: analytics } = useCandidateAnalytics();
  const { data: dashboard } = useCandidateDashboard();
  const { data: applicationsData } = useMyApplications({ limit: 5 });
  const { data: savedJobsCount } = useQuery({
    queryKey: ['saved-jobs'],
    queryFn: () => apiClient.get('/users/me/saved-opportunities'),
    initialData: () => readSavedJobsCache(),
    staleTime: 60 * 1000,
    select: (response: any) => normalizeSavedJobsResponse(response).length,
  });
  const analyticsData = (analytics as any)?.data ?? analytics ?? {};
  const dashboardData = (dashboard as any)?.data ?? dashboard ?? {};
  const applicationsPayload = (applicationsData as any)?.data ?? applicationsData ?? {};

  const firstName = (user as any)?.candidateProfile?.firstName || user?.email?.split('@')[0] || 'there';
  const profilePct = (user as any)?.profileCompletePct ?? 0;

  const recentApplications: any[] = Array.isArray(applicationsPayload)
    ? applicationsPayload
    : Array.isArray(applicationsPayload?.data)
    ? applicationsPayload.data
    : [];
  const upcomingInterviews: any[] = Array.isArray(dashboardData?.upcomingInterviews)
    ? dashboardData.upcomingInterviews
    : Array.isArray(dashboardData?.data?.upcomingInterviews)
    ? dashboardData.data.upcomingInterviews
    : [];

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentTime(Date.now());
    }, 30 * 1000);

    return () => window.clearInterval(timer);
  }, []);

  const stats = [
    {
      label: 'Applications',
      value: analyticsData?.totalApplications ?? 0,
      change: `${analyticsData?.applicationsByStatus?.APPLIED ?? 0} pending review`,
      icon: Send,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
      href: '/candidate/applications',
    },
    {
      label: 'Interviews',
      value: analyticsData?.applicationsByStatus?.INTERVIEW_SCHEDULED ?? 0,
      change: upcomingInterviews.length > 0 ? `${upcomingInterviews.length} upcoming` : 'None scheduled',
      icon: CalendarDays,
      color: 'text-purple-600',
      bg: 'bg-purple-50',
      href: '/candidate/interviews',
    },
    {
      label: 'Saved Jobs',
      value: savedJobsCount ?? analyticsData?.bookmarksCount ?? 0,
      change: 'View saved',
      icon: Bookmark,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
      href: '/candidate/saved',
    },
    {
      label: 'Profile Views',
      value: analyticsData?.profileViews ?? 0,
      change: 'Last 30 days',
      icon: Eye,
      color: 'text-green-600',
      bg: 'bg-green-50',
      href: '/candidate/profile',
    },
  ];

  return (
    <div>
      {/* Profile completion banner */}
      {profilePct < 80 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-navy-800 to-navy-700 rounded-xl p-4 mb-6
                     flex items-center gap-4 shadow-navy"
        >
          <div className="w-10 h-10 rounded-lg bg-crimson-500/20 flex items-center justify-center shrink-0">
            <Target className="w-5 h-5 text-crimson-400" />
          </div>
          <div className="flex-1">
            <div className="text-sm font-semibold text-white">
              Complete your profile to get 3x more visibility
            </div>
            <div className="flex items-center gap-3 mt-2">
              <div className="flex-1 h-1.5 bg-white/20 rounded-full overflow-hidden">
                <div
                  className="h-full bg-crimson-400 rounded-full transition-all"
                  style={{ width: `${profilePct}%` }}
                />
              </div>
              <span className="text-xs text-white/70 whitespace-nowrap">{profilePct}% complete</span>
            </div>
          </div>
          <Link
            href="/candidate/profile"
            className="shrink-0 bg-white text-navy-800 text-xs font-bold px-4 py-2 rounded-lg hover:bg-surface-100 transition-colors whitespace-nowrap"
          >
            Complete Profile
          </Link>
        </motion.div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
          >
            <Link href={stat.href} className="ia-stat-card block transition-transform hover:-translate-y-0.5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="ia-stat-value">{stat.value}</div>
                  <div className="ia-stat-label mt-1">{stat.label}</div>
                </div>
                <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', stat.bg)}>
                  <stat.icon className={cn('w-5 h-5', stat.color)} />
                </div>
              </div>
              <div className="ia-stat-change positive text-xs flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                {stat.change}
              </div>
            </Link>
          </motion.div>
        ))}
      </div>

      {/* Main content grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

        {/* Left col */}
        <div className="xl:col-span-2 space-y-6">

          {/* Upcoming interview alerts */}
          {upcomingInterviews.map((iv: any) => (
            <motion.div
              key={iv.id}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <Link href="/candidate/interviews" className="block bg-gradient-to-r from-crimson-500 to-crimson-600 rounded-xl p-5 text-white shadow-crimson">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
                <span className="text-xs font-bold uppercase tracking-wider opacity-80">Upcoming Interview</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-lg font-bold">{iv.application?.opportunity?.title ?? 'Interview'}</div>
                  <div className="text-sm opacity-80 mt-0.5">
                    {iv.application?.opportunity?.company?.name} &middot;{' '}
                    {new Date(iv.scheduledAt).toLocaleDateString()} at{' '}
                    {new Date(iv.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} &middot; {iv.type}
                  </div>
                </div>
                {iv.meetingUrl && canJoinInterview(iv.scheduledAt, currentTime) && (
                  <span className="bg-white text-crimson-600 text-sm font-bold px-5 py-2.5 rounded-lg whitespace-nowrap">
                    Start Interview
                  </span>
                )}
                {iv.meetingUrl && !canJoinInterview(iv.scheduledAt, currentTime) && (
                  <span className="bg-white/15 text-white/80 text-sm font-semibold px-5 py-2.5 rounded-lg whitespace-nowrap">
                    Opens 5 mins before start
                  </span>
                )}
              </div>
              </Link>
            </motion.div>
          ))}

          {/* Recent Applications */}
          <div className="ia-card">
            <div className="flex items-center justify-between p-5 border-b border-surface-100">
              <div>
                <h2 className="section-title">Recent Applications</h2>
                <p className="section-subtitle">Track your application pipeline</p>
              </div>
              <Link href="/candidate/applications" className="text-xs font-semibold text-crimson-500 hover:text-crimson-600 flex items-center gap-1">
                View all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-surface-100">
              {recentApplications.length === 0 ? (
                <div className="p-8 text-center text-surface-400 text-sm">
                  No applications yet.{' '}
                  <Link href="/opportunities" className="text-crimson-500 font-medium hover:underline">
                    Browse opportunities
                  </Link>
                </div>
              ) : (
                recentApplications.map((app: any) => {
                  const offerLetter = Array.isArray(app.offerLetters) ? app.offerLetters[0] : null;
                  const offerLink = offerLetter?.candidateToken ? `/offer/${offerLetter.candidateToken}` : null;

                  return (
                    <div
                      key={app.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => router.push('/candidate/applications')}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          router.push('/candidate/applications');
                        }
                      }}
                      className="flex items-center gap-4 p-4 hover:bg-surface-50 transition-colors cursor-pointer"
                    >
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-navy-100 text-navy-700 font-bold text-sm shrink-0 overflow-hidden">
                        {app.opportunity?.company?.logoUrl ? (
                          <img src={app.opportunity.company.logoUrl} alt="" className="w-full h-full object-cover" />
                        ) : (
                          (app.opportunity?.company?.name?.[0] ?? '?')
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-navy-800 truncate">{app.opportunity?.title}</div>
                        <div className="text-xs text-surface-500 mt-0.5">{app.opportunity?.company?.name}</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={cn(
                          'text-xs font-medium px-2.5 py-1 rounded-full',
                          APPLICATION_STATUS_COLORS[app.status] || 'bg-surface-100 text-surface-600',
                        )}>
                          {APPLICATION_STATUS_LABELS[app.status] || app.status}
                        </span>
                        {offerLink && ['OFFER_EXTENDED', 'OFFER_ACCEPTED'].includes(app.status) && (
                          <Link
                            href={offerLink}
                            onClick={(event) => event.stopPropagation()}
                            className="hidden rounded-lg border border-green-200 bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700 hover:bg-green-100 sm:inline-flex"
                          >
                            Review Offer
                          </Link>
                        )}
                        <span className="text-xs text-surface-400 hidden sm:block">{timeAgo(app.createdAt)}</span>
                        <ChevronRight className="w-4 h-4 text-surface-300 hover:text-surface-500" />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Career Score */}
          <div className="ia-card p-5">
            <div className="flex items-start gap-4">
              <div className="relative w-20 h-20 shrink-0">
                <svg className="w-20 h-20 -rotate-90" viewBox="0 0 36 36">
                  <path className="text-surface-100" stroke="currentColor" strokeWidth="3" fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                  <path className="text-crimson-500" stroke="currentColor" strokeWidth="3" fill="none"
                    strokeDasharray={`${profilePct}, 100`}
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xl font-bold text-navy-800">{profilePct}</span>
                </div>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <Trophy className="w-4 h-4 text-amber-500" />
                  <span className="text-base font-bold text-navy-800">Profile Score</span>
                </div>
                <p className="text-sm text-surface-500 mb-3">
                  {profilePct >= 80
                    ? 'Great profile! You have premium visibility.'
                    : 'Complete your profile to get 3x more matches and visibility.'}
                </p>
                <Link href="/candidate/profile" className="text-sm text-crimson-500 font-semibold hover:underline flex items-center gap-1">
                  Edit Profile <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Right col */}
        <div className="space-y-6">
          {/* AI Recommendations placeholder */}
          <div className="ia-card">
            <div className="flex items-center gap-2 p-5 border-b border-surface-100">
              <Sparkles className="w-4 h-4 text-crimson-500" />
              <div>
                <h2 className="section-title text-base">AI Matches</h2>
                <p className="section-subtitle text-xs">Personalized for you</p>
              </div>
            </div>
            <div className="p-5 text-center text-surface-400 text-sm">
              <Sparkles className="w-8 h-8 mx-auto mb-2 text-surface-200" />
              Complete your profile to unlock personalized job matches.
            </div>
            <div className="p-3 border-t border-surface-100">
              <Link
                href="/opportunities"
                className="w-full btn-primary text-sm flex items-center justify-center gap-2 h-9"
              >
                Browse Opportunities <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="ia-card p-5">
            <h2 className="section-title text-base mb-4">Quick Actions</h2>
            <div className="space-y-2.5">
              {[
                { label: 'Update Your Resume', href: '/candidate/resume', icon: '📄' },
                { label: 'Edit Your Profile', href: '/candidate/profile', icon: '👤' },
                { label: 'View Applications', href: '/candidate/applications', icon: '📋' },
                { label: 'Account Settings', href: '/candidate/settings', icon: '⚙️' },
              ].map((action) => (
                <Link
                  key={action.href}
                  href={action.href}
                  className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-surface-50 transition-colors group"
                >
                  <span className="text-base w-8 h-8 flex items-center justify-center rounded-lg bg-surface-100">
                    {action.icon}
                  </span>
                  <span className="text-sm font-medium text-surface-700 group-hover:text-navy-800 flex-1">
                    {action.label}
                  </span>
                  <ChevronRight className="w-4 h-4 text-surface-300 group-hover:text-surface-500" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
