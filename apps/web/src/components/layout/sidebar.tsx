'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Search, Bookmark, Send, User, FileText,
  BriefcaseBusiness, Bell, MessageSquare, Settings, ChevronLeft,
  ChevronRight, LogOut, GraduationCap, BarChart3, Building2,
  Users, ShieldCheck, Globe, CalendarDays, Trophy,
  BookOpen, ChevronDown, ScrollText, Library, Shield, UserCheck, CreditCard, Tag,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { InterviewaxisLogo } from '@/components/shared/logo';
import { useLogout } from '@/hooks/use-auth';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { mergeSavedJobsItems, normalizeSavedJobsResponse, readSavedJobsCache, writeSavedJobsCache } from '@/lib/saved-jobs-cache';
import { useSidebarCounts } from '@/hooks/use-analytics';
import {
  SIDEBAR_SEEN_UPDATED_EVENT,
  getSidebarBucketUnseenTotal,
  getSidebarBucketSeenKey,
  getSidebarSeenKey,
  markSidebarBucketsSeen,
  readSidebarSeenMap,
  type SidebarBucketTotals,
  type SidebarRole,
  type SidebarSeenMap,
  writeSidebarSeenMap,
} from '@/lib/sidebar-seen';

function isSidebarRouteOpen(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function normalizeRole(role?: string): SidebarRole {
  const r = (role || '').toUpperCase();
  if (['CANDIDATE', 'STUDENT', 'MENTOR', 'TRAINER'].includes(r)) return 'candidate';
  if (['EMPLOYER', 'EMPLOYER_ADMIN', 'HIRING_MANAGER', 'RECRUITER'].includes(r)) return 'employer';
  if (['TPO', 'PLACEMENT_OFFICER', 'INSTITUTE_ADMIN'].includes(r)) return 'institute';
  if (['ADMIN', 'SUPER_ADMIN', 'SUPPORT'].includes(r)) return 'admin';
  const lower = role?.toLowerCase() as SidebarRole;
  return (['candidate', 'employer', 'institute', 'admin'].includes(lower) ? lower : 'candidate');
}

interface NavItem {
  label: string;
  href: string;
  icon: any;
  badge?: number | string;
  children?: NavItem[];
}

interface SidebarBadgeSource {
  total: number;
  ready: boolean;
  bucketTotals?: SidebarBucketTotals;
}

function buildExpandedGroups(items: NavItem[], pathname: string) {
  const expanded: Record<string, boolean> = {};

  items.forEach((item) => {
    if (item.children) {
      expanded[item.href] = item.children.some((child) => pathname === child.href || pathname.startsWith(child.href + '/'));
    }
  });

  return expanded;
}

const NAV_CONFIG: Record<SidebarRole, NavItem[]> = {
  candidate: [
    { label: 'Dashboard', href: '/candidate/dashboard', icon: LayoutDashboard },
    { label: 'Find Opportunities', href: '/candidate/search', icon: Search },
    { label: 'Applications', href: '/candidate/applications', icon: Send },
    { label: 'Onboarding', href: '/candidate/onboarding', icon: UserCheck },
    { label: 'Interviews', href: '/candidate/interviews', icon: CalendarDays },
    { label: 'Saved Jobs', href: '/candidate/saved', icon: Bookmark },
    { label: 'My Profile', href: '/candidate/profile', icon: User },
    { label: 'Resume Builder', href: '/candidate/resume', icon: FileText },
    { label: 'Assessments', href: '/candidate/assessments', icon: Trophy },
    { label: 'Learning', href: '/candidate/learning', icon: BookOpen },
    { label: 'Messages', href: '/candidate/messages', icon: MessageSquare },
    { label: 'Notifications', href: '/candidate/notifications', icon: Bell },
    { label: 'Settings', href: '/candidate/settings', icon: Settings },
  ],
  employer: [
    { label: 'Dashboard', href: '/employer/dashboard', icon: LayoutDashboard },
    { label: 'Job Postings', href: '/employer/jobs', icon: BriefcaseBusiness },
    { label: 'Applications', href: '/employer/applications', icon: Send },
    { label: 'Talent Search', href: '/employer/search', icon: Search },
    { label: 'Campus Drives', href: '/employer/drives', icon: GraduationCap },
    { label: 'Talent Pools', href: '/employer/pools', icon: Users },
    { label: 'Interviews', href: '/employer/interviews', icon: CalendarDays },
    {
      label: 'Offer Letters', href: '/employer/offers', icon: ScrollText,
      children: [
        { label: 'All Offers', href: '/employer/offers', icon: ScrollText },
        { label: 'Templates', href: '/employer/offers/templates', icon: Library },
        { label: 'Approvals', href: '/employer/offers/approvals', icon: Shield },
        { label: 'Onboarding', href: '/employer/offers/onboarding', icon: UserCheck },
        { label: 'Compensation', href: '/employer/offers/compensation', icon: CreditCard },
        { label: 'Probation', href: '/employer/offers/probation', icon: CalendarDays },
      ],
    },
    { label: 'Analytics', href: '/employer/analytics', icon: BarChart3 },
    { label: 'Company Profile', href: '/employer/company', icon: Building2 },
    { label: 'Team', href: '/employer/team', icon: Users },
    { label: 'Messages', href: '/employer/messages', icon: MessageSquare },
    { label: 'Settings', href: '/employer/settings', icon: Settings },
  ],
  institute: [
    { label: 'Dashboard', href: '/institute/dashboard', icon: LayoutDashboard },
    { label: 'Students', href: '/institute/students', icon: Users },
    { label: 'Departments', href: '/institute/departments', icon: Building2 },
    { label: 'Campus Drives', href: '/institute/drives', icon: GraduationCap },
    { label: 'Companies', href: '/institute/companies', icon: BriefcaseBusiness },
    { label: 'Placements', href: '/institute/placements', icon: Trophy },
    { label: 'Analytics', href: '/institute/analytics', icon: BarChart3 },
    { label: 'Messages', href: '/institute/messages', icon: MessageSquare },
    { label: 'Reports', href: '/institute/reports', icon: FileText },
    { label: 'Institute Profile', href: '/institute/profile', icon: Globe },
    { label: 'Settings', href: '/institute/settings', icon: Settings },
  ],
  admin: [
    { label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Users', href: '/admin/users', icon: Users },
    { label: 'Companies', href: '/admin/companies', icon: Building2 },
    { label: 'Institutes', href: '/admin/institutes', icon: GraduationCap },
    { label: 'Job Approvals', href: '/admin/opportunities', icon: BriefcaseBusiness },
    { label: 'Campus Drive Approvals', href: '/admin/campus-drives', icon: CalendarDays },
    { label: 'Applications', href: '/admin/applications', icon: Send },
    { label: 'Verifications', href: '/admin/verifications', icon: ShieldCheck },
    { label: 'Analytics', href: '/admin/analytics', icon: BarChart3 },
    { label: 'Messages', href: '/admin/messages', icon: MessageSquare },
    { label: 'Coupons', href: '/admin/coupons', icon: Tag },
    { label: 'Settings', href: '/admin/settings', icon: Settings },
  ],
};

interface SidebarProps {
  role?: string;
  user?: {
    name?: string;
    firstName?: string;
    lastName?: string;
    email: string;
    role?: string;
    avatarUrl?: string;
    profileCompletePct?: number;
  };
}

export function Sidebar({ role = 'candidate', user }: SidebarProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const logout = useLogout();
  const { isAuthenticated, hasHydrated } = useAuthStore();
  const hasToken = typeof window !== 'undefined' && !!window.localStorage.getItem('access_token');
  const normalizedRole = normalizeRole(role);
  const rawRole = String(user?.role ?? role ?? '').toUpperCase();
  const baseNavItems = NAV_CONFIG[normalizedRole];
  const roleAwareNavItems =
    normalizedRole === 'employer' && rawRole === 'HIRING_MANAGER'
      ? baseNavItems.filter((item) => item.href !== '/employer/offers')
      : baseNavItems;
  const { data: unreadChatData } = useQuery({
    queryKey: ['chat', 'unread-count'],
    queryFn: async () => {
      try {
        return await apiClient.get('/chat/unread-count');
      } catch {
        return { count: 0 };
      }
    },
    staleTime: 15 * 1000,
    refetchInterval: 5 * 1000,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  });
  const { data: savedJobsData } = useQuery({
    queryKey: ['saved-jobs'],
    queryFn: async () => {
      const response = await apiClient.get('/users/me/saved-opportunities');
      const mergedItems = mergeSavedJobsItems(readSavedJobsCache(), normalizeSavedJobsResponse(response));
      writeSavedJobsCache(mergedItems);
      return mergedItems;
    },
    enabled: normalizedRole === 'candidate' && (hasToken || (hasHydrated && isAuthenticated)),
    initialData: () => readSavedJobsCache(),
    staleTime: 60 * 1000,
  });
  const unreadChatCount = Number((unreadChatData as any)?.count ?? (unreadChatData as any)?.data?.count ?? 0);
  const savedJobsCount = normalizeSavedJobsResponse(savedJobsData).length;
  const sidebarCounts = useSidebarCounts(normalizedRole);
  const adminStats = sidebarCounts.admin;
  const [seenSidebarCounts, setSeenSidebarCounts] = useState<SidebarSeenMap>(() => readSidebarSeenMap());
  const [hasLoadedSeenSidebarCounts, setHasLoadedSeenSidebarCounts] = useState(false);

  useEffect(() => {
    const syncSeenCounts = () => {
      setSeenSidebarCounts(readSidebarSeenMap());
    };

    syncSeenCounts();
    setHasLoadedSeenSidebarCounts(true);
    window.addEventListener(SIDEBAR_SEEN_UPDATED_EVENT, syncSeenCounts);

    return () => {
      window.removeEventListener(SIDEBAR_SEEN_UPDATED_EVENT, syncSeenCounts);
    };
  }, []);

  const badgeSources: Record<string, SidebarBadgeSource> = {
    '/candidate/search': {
      total: Number(sidebarCounts.candidate.opportunitiesCount ?? 0),
      ready: !!sidebarCounts.readiness?.candidate?.opportunities,
    },
    '/candidate/applications': {
      total: Number(sidebarCounts.candidate.totalApplications ?? 0),
      ready: !!sidebarCounts.readiness?.candidate?.applications,
      bucketTotals: sidebarCounts.candidate.applicationStatusCounts,
    },
    '/candidate/onboarding': {
      total: Number(sidebarCounts.candidate.onboardingCount ?? 0),
      ready: !!sidebarCounts.readiness?.candidate?.onboarding,
    },
    '/candidate/interviews': {
      total: Number(sidebarCounts.candidate.upcomingInterviews ?? 0),
      ready: !!sidebarCounts.readiness?.candidate?.interviews,
    },
    '/employer/applications': {
      total: Number(sidebarCounts.employer.totalApplications ?? 0),
      ready: !!sidebarCounts.readiness?.employer?.applications,
      bucketTotals: sidebarCounts.employer.applicationStatusCounts,
    },
    '/employer/drives': {
      total: Number(sidebarCounts.employer.campusDrivesCount ?? 0),
      ready: !!sidebarCounts.readiness?.employer?.drives,
    },
    '/employer/interviews': {
      total: Number(sidebarCounts.employer.interviewsCount ?? 0),
      ready: !!sidebarCounts.readiness?.employer?.interviews,
      bucketTotals: sidebarCounts.employer.interviewStatusCounts,
    },
    '/institute/drives': {
      total: Number(sidebarCounts.institute.campusDrives ?? 0),
      ready: !!sidebarCounts.readiness?.institute?.drives,
    },
    '/institute/companies': {
      total: Number(sidebarCounts.institute.companiesCount ?? 0),
      ready: !!sidebarCounts.readiness?.institute?.companies,
    },
    '/institute/placements': {
      total: Number(sidebarCounts.institute.placementsCount ?? 0),
      ready: !!sidebarCounts.readiness?.institute?.placements,
    },
    '/institute/students': {
      total: Number(sidebarCounts.institute.totalStudents ?? 0),
      ready: !!sidebarCounts.readiness?.institute?.students,
      bucketTotals: sidebarCounts.institute.studentStatusCounts,
    },
    '/institute/departments': {
      total: Number(sidebarCounts.institute.departmentsCount ?? 0),
      ready: !!sidebarCounts.readiness?.institute?.departments,
    },
    '/admin/users': {
      total: Number(adminStats.pendingUsers ?? adminStats.totalUsers ?? 0),
      ready: !!sidebarCounts.readiness?.admin?.stats,
    },
    '/admin/companies': {
      total: Number(adminStats.pendingCompanies ?? adminStats.totalCompanies ?? 0),
      ready: !!sidebarCounts.readiness?.admin?.stats,
    },
    '/admin/institutes': {
      total: Number(adminStats.pendingInstitutes ?? adminStats.totalInstitutes ?? 0),
      ready: !!sidebarCounts.readiness?.admin?.stats,
    },
    '/admin/opportunities': {
      total: Number(adminStats.pendingOpportunities ?? 0),
      ready: !!sidebarCounts.readiness?.admin?.stats,
    },
    '/admin/campus-drives': {
      total: Number(adminStats.pendingCampusDrives ?? 0),
      ready: !!sidebarCounts.readiness?.admin?.stats,
    },
    '/admin/applications': {
      total: Number(adminStats.pendingApplications ?? 0),
      ready: !!sidebarCounts.readiness?.admin?.stats,
      bucketTotals: adminStats.applicationStatusCounts,
    },
    '/admin/verifications': {
      total: Number(adminStats.pendingVerifications ?? 0),
      ready: !!sidebarCounts.readiness?.admin?.stats,
      bucketTotals: sidebarCounts.admin.verificationStatusCounts,
    },
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const nextSeen = { ...readSidebarSeenMap() };
    let changed = false;

    Object.entries(badgeSources).forEach(([href, source]) => {
      if (!source.ready) {
        return;
      }

      if (source.bucketTotals) {
        Object.entries(source.bucketTotals).forEach(([bucket, total]) => {
          const bucketKey = getSidebarBucketSeenKey(normalizedRole, href, bucket);
          const safeBucketTotal = Math.max(0, Number(total ?? 0));
          const currentBucketSeen = Math.max(0, Number(nextSeen[bucketKey] ?? 0));

          if (currentBucketSeen > safeBucketTotal) {
            nextSeen[bucketKey] = safeBucketTotal;
            changed = true;
          }
        });

        if (isSidebarRouteOpen(pathname, href)) {
          const statusFilter = String(searchParams.get('status') ?? '').toUpperCase().trim();
          const activeBuckets =
            statusFilter && statusFilter in source.bucketTotals
              ? [statusFilter]
              : Object.keys(source.bucketTotals);

          markSidebarBucketsSeen(normalizedRole, href, source.bucketTotals, activeBuckets);
        }

        return;
      }

      const safeTotal = Math.max(0, Number(source.total ?? 0));
      const storageKey = getSidebarSeenKey(normalizedRole, href);
      const currentSeen = Math.max(0, Number(nextSeen[storageKey] ?? 0));

      if (safeTotal < currentSeen) {
        nextSeen[storageKey] = safeTotal;
        changed = true;
      }

      if (!source.bucketTotals && isSidebarRouteOpen(pathname, href) && safeTotal !== currentSeen) {
        nextSeen[storageKey] = safeTotal;
        changed = true;
      }
    });

    if (changed) {
      writeSidebarSeenMap(nextSeen);
      setSeenSidebarCounts(nextSeen);
    }
  }, [badgeSources, normalizedRole, pathname, searchParams]);

  const getNewSidebarBadge = (href: string, total: number) => {
    if (!hasLoadedSeenSidebarCounts) {
      return undefined;
    }

    const source = badgeSources[href];
    if (!source?.ready) {
      return undefined;
    }

    if (source.bucketTotals) {
      const unseenTotal = getSidebarBucketUnseenTotal(normalizedRole, href, source.bucketTotals, seenSidebarCounts);
      return unseenTotal > 0 ? unseenTotal : undefined;
    }

    if (isSidebarRouteOpen(pathname, href)) {
      return undefined;
    }

    const safeTotal = Math.max(0, Number(total ?? 0));
    const seenTotal = Math.max(0, Number(seenSidebarCounts[getSidebarSeenKey(normalizedRole, href)] ?? 0));
    const unseenTotal = Math.max(0, safeTotal - seenTotal);
    return unseenTotal > 0 ? unseenTotal : undefined;
  };

  const navItems = roleAwareNavItems.map((item) => {
    if (item.label === 'Messages') {
      return { ...item, badge: unreadChatCount > 0 ? unreadChatCount : undefined };
    }
    if (item.label === 'Saved Jobs' && normalizedRole === 'candidate') {
      const badgeValue = Number(sidebarCounts.candidate.bookmarksCount ?? savedJobsCount);
      return { ...item, badge: badgeValue > 0 ? badgeValue : undefined };
    }
    if (item.label === 'Notifications' && normalizedRole === 'candidate') {
      return {
        ...item,
        badge: Number(sidebarCounts.candidate.unreadNotifications ?? 0) || undefined,
      };
    }
    if (normalizedRole === 'candidate') {
      if (item.label === 'Find Opportunities') {
        return { ...item, badge: getNewSidebarBadge('/candidate/search', Number(sidebarCounts.candidate.opportunitiesCount ?? 0)) };
      }
      if (item.label === 'Applications') {
        return { ...item, badge: getNewSidebarBadge('/candidate/applications', Number(sidebarCounts.candidate.totalApplications ?? 0)) };
      }
      if (item.label === 'Onboarding') {
        return { ...item, badge: getNewSidebarBadge('/candidate/onboarding', Number(sidebarCounts.candidate.onboardingCount ?? 0)) };
      }
      if (item.label === 'Interviews') {
        return { ...item, badge: getNewSidebarBadge('/candidate/interviews', Number(sidebarCounts.candidate.upcomingInterviews ?? 0)) };
      }
    }
    if (normalizedRole === 'employer') {
      if (item.label === 'Job Postings') {
        return { ...item, badge: undefined };
      }
      if (item.label === 'Applications') {
        return { ...item, badge: getNewSidebarBadge('/employer/applications', Number(sidebarCounts.employer.totalApplications ?? 0)) };
      }
      if (item.label === 'Campus Drives') {
        return { ...item, badge: getNewSidebarBadge('/employer/drives', Number(sidebarCounts.employer.campusDrivesCount ?? 0)) };
      }
      if (item.label === 'Interviews') {
        return { ...item, badge: getNewSidebarBadge('/employer/interviews', Number(sidebarCounts.employer.interviewsCount ?? 0)) };
      }
    }
    if (normalizedRole === 'institute') {
      if (item.label === 'Companies') {
        return { ...item, badge: getNewSidebarBadge('/institute/companies', Number(sidebarCounts.institute.companiesCount ?? 0)) };
      }
      if (item.label === 'Placements') {
        return { ...item, badge: getNewSidebarBadge('/institute/placements', Number(sidebarCounts.institute.placementsCount ?? 0)) };
      }
      if (item.label === 'Students') {
        return { ...item, badge: getNewSidebarBadge('/institute/students', Number(sidebarCounts.institute.totalStudents ?? 0)) };
      }
      if (item.label === 'Departments') {
        return { ...item, badge: getNewSidebarBadge('/institute/departments', Number(sidebarCounts.institute.departmentsCount ?? 0)) };
      }
      if (item.label === 'Campus Drives') {
        return { ...item, badge: getNewSidebarBadge('/institute/drives', Number(sidebarCounts.institute.campusDrives ?? 0)) };
      }
    }
    if (normalizedRole === 'admin') {
      if (item.label === 'Users') {
        return { ...item, badge: getNewSidebarBadge('/admin/users', Number(adminStats.pendingUsers ?? adminStats.totalUsers ?? 0)) };
      }
      if (item.label === 'Companies') {
        return { ...item, badge: getNewSidebarBadge('/admin/companies', Number(adminStats.pendingCompanies ?? adminStats.totalCompanies ?? 0)) };
      }
      if (item.label === 'Institutes') {
        return { ...item, badge: getNewSidebarBadge('/admin/institutes', Number(adminStats.pendingInstitutes ?? adminStats.totalInstitutes ?? 0)) };
      }
      if (item.label === 'Job Approvals') {
        return { ...item, badge: getNewSidebarBadge('/admin/opportunities', Number(adminStats.pendingOpportunities ?? 0)) };
      }
      if (item.label === 'Campus Drive Approvals') {
        return { ...item, badge: getNewSidebarBadge('/admin/campus-drives', Number(adminStats.pendingCampusDrives ?? 0)) };
      }
      if (item.label === 'Applications') {
        return { ...item, badge: getNewSidebarBadge('/admin/applications', Number(adminStats.pendingApplications ?? 0)) };
      }
      if (item.label === 'Verifications') {
        return { ...item, badge: getNewSidebarBadge('/admin/verifications', Number(adminStats.pendingVerifications ?? 0)) };
      }
    }
    return item;
  });

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    setExpandedGroups((prev) => {
      const next = { ...prev };
      roleAwareNavItems.forEach((item) => {
        if (item.children) {
          next[item.href] = item.children.some((c) => pathname === c.href || pathname.startsWith(c.href + '/'));
        }
      });
      return next;
    });
  }, [normalizedRole, pathname, rawRole]);

  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(
    () => buildExpandedGroups(roleAwareNavItems, pathname)
  );

  const NavLink = ({ item }: { item: NavItem }) => {
    const isActive = pathname === item.href || (item.href !== '/employer/offers' && pathname.startsWith(item.href + '/'));
    const isGroupActive = item.children?.some(c => pathname === c.href || pathname.startsWith(c.href + '/'));
    const isExpanded = !!expandedGroups[item.href];

    if (item.children && !collapsed) {
      return (
        <div>
          <button
            onClick={() => setExpandedGroups(prev => ({ ...prev, [item.href]: !prev[item.href] }))}
            className={cn('ia-sidebar-item w-full', (isGroupActive && !isExpanded) && 'active')}
          >
            <item.icon className={cn('w-5 h-5 shrink-0 ia-nav-icon transition-colors',
              isGroupActive ? 'text-[var(--sidebar-active-text)]' : 'text-[var(--sidebar-text-muted)]'
            )} />
            <span className="flex-1 truncate text-left">{item.label}</span>
            <ChevronDown className={cn('w-3.5 h-3.5 text-[var(--sidebar-text-muted)] transition-transform shrink-0', isExpanded && 'rotate-180')} />
          </button>
          <AnimatePresence initial={false}>
            {isExpanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="overflow-hidden"
              >
                <div className="pl-4 py-1 space-y-0.5">
                  {item.children.map(child => {
                    const childActive = pathname === child.href || pathname.startsWith(child.href + '/');
                    return (
                      <Link
                        key={child.href}
                        href={child.href}
                        className={cn(
                          'flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                          childActive
                            ? 'bg-white/15 text-white'
                            : 'text-[var(--sidebar-text-muted)] hover:text-white hover:bg-white/10'
                        )}
                      >
                        <child.icon className="w-3.5 h-3.5 shrink-0" />
                        {child.label}
                      </Link>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      );
    }

    return (
      <Link
        href={item.href}
        className={cn('ia-sidebar-item', isActive && 'active')}
        title={collapsed ? item.label : undefined}
      >
        <item.icon className={cn('w-5 h-5 shrink-0 ia-nav-icon transition-colors',
          isActive ? 'text-[var(--sidebar-active-text)]' : 'text-[var(--sidebar-text-muted)]'
        )} />
        {!collapsed && (
          <>
            <span className="flex-1 truncate">{item.label}</span>
            {item.badge !== undefined && (
              <span className="shrink-0 min-w-[18px] h-[18px] rounded-full bg-crimson-500 text-white
                               text-[10px] font-bold flex items-center justify-center px-1">
                {item.badge}
              </span>
            )}
          </>
        )}
        {collapsed && item.badge !== undefined && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[14px] h-[14px] rounded-full bg-crimson-500
                           text-white text-[9px] font-bold flex items-center justify-center px-0.5">
            {item.badge}
          </span>
        )}
      </Link>
    );
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Logo */}
      <div className={cn(
        'flex items-center border-b border-[var(--sidebar-border)] shrink-0 bg-[var(--sidebar-bg)]',
        collapsed ? 'justify-center py-5 px-2' : 'px-5 py-5 gap-3',
      )}>
        {collapsed ? (
          <InterviewaxisLogo variant="icon-only" size="sm" href="/" showTM={false} />
        ) : (
          <InterviewaxisLogo variant="white" size="sm" href="/" showTM={false} />
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3">
        {navItems.map((item) => (
          <div key={item.href} className="relative">
            <NavLink item={item} />
          </div>
        ))}
      </nav>

      {/* User section */}
      {user && (
        <div className={cn(
          'shrink-0 border-t border-[var(--sidebar-border)] p-3',
        )}>
          {collapsed ? (
            <div className="flex justify-center">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt="" className="w-9 h-9 rounded-full object-cover" />
              ) : (
                <div className="w-9 h-9 rounded-full bg-crimson-600 flex items-center justify-center text-white text-xs font-bold">
                  {(user.name || user.firstName || user.email || '?').charAt(0).toUpperCase()}
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-3">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt="" className="w-9 h-9 rounded-full object-cover shrink-0" />
              ) : (
                <div className="w-9 h-9 rounded-full bg-crimson-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
                  {(user.name || user.firstName || user.email || '?').charAt(0).toUpperCase()}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-white truncate">{user.name || [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email}</div>
                <div className="text-xs text-white/50 truncate">{user.email}</div>
              </div>
              <button onClick={logout} className="shrink-0 p-1 rounded hover:bg-white/10 transition-colors" title="Sign out">
                <LogOut className="w-4 h-4 text-white/40" />
              </button>
            </div>
          )}

          {/* Profile completeness */}
          {!collapsed && user.profileCompletePct !== undefined && (
            <div className="mt-3 px-1">
              <div className="flex justify-between text-xs text-white/40 mb-1">
                <span>Profile</span>
                <span>{user.profileCompletePct}%</span>
              </div>
              <div className="h-1 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-crimson-500 rounded-full transition-all"
                  style={{ width: `${user.profileCompletePct}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute top-1/2 -right-3 z-10 w-6 h-6 rounded-full bg-white border border-surface-200
                   shadow-card flex items-center justify-center hover:shadow-card-md transition-shadow"
      >
        {collapsed
          ? <ChevronRight className="w-3.5 h-3.5 text-navy-800" />
          : <ChevronLeft className="w-3.5 h-3.5 text-navy-800" />
        }
      </button>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className="ia-sidebar hidden lg:flex"
        style={{ width: collapsed ? 'var(--sidebar-collapsed)' : 'var(--sidebar-width)' }}
      >
        <SidebarContent />
      </aside>

      {/* Mobile overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/60 z-40 lg:hidden"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween', duration: 0.25 }}
              className="fixed left-0 top-0 bottom-0 w-[260px] ia-sidebar z-50 lg:hidden flex flex-col"
            >
              <SidebarContent />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
