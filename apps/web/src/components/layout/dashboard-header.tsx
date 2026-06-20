'use client';

import { Bell, Search, Menu, ChevronDown, Settings, LogOut, User, CheckCheck, Building2, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { io, Socket } from 'socket.io-client';
import { cn, matchesSearchText, sanitizeSearchInput, timeAgo } from '@/lib/utils';
import { useLogout } from '@/hooks/use-auth';
import { useNotifications, useUnreadNotificationCount, useMarkAllNotificationsRead, useMarkNotificationRead } from '@/hooks/use-notifications';
import { hasMissingCompanyError, useMyCompany } from '@/hooks/use-companies';
import type { AuthUser } from '@/store/auth.store';
import { useAuthStore } from '@/store/auth.store';
import { apiClient } from '@/lib/api';

interface DashboardHeaderProps {
  title?: string;
  subtitle?: string;
  user?: AuthUser | null;
  sidebarCollapsed?: boolean;
  onMenuClick?: () => void;
}

interface SearchSuggestion {
  id: string;
  title: string;
  subtitle?: string;
  href: string;
}

function getWsBaseUrl() {
  if (process.env.NEXT_PUBLIC_WS_URL) {
    return process.env.NEXT_PUBLIC_WS_URL.replace(/\/$/, '');
  }

  const apiBase = process.env.NEXT_PUBLIC_API_URL;
  if (apiBase) {
    return apiBase.replace(/\/api\/v1\/?$/, '').replace(/\/$/, '');
  }

  if (typeof window !== 'undefined') {
    return window.location.origin;
  }

  return 'http://localhost:4000';
}

export function DashboardHeader({ title, subtitle, user, sidebarCollapsed, onMenuClick }: DashboardHeaderProps) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();
  const logout = useLogout();
  const accessToken = useAuthStore((state) => state.accessToken);
  const searchRef = useRef<HTMLDivElement | null>(null);
  const notificationRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);
  const { data: notifData } = useNotifications(1, 10);
  const { data: unreadData } = useUnreadNotificationCount();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const notificationsSocketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!accessToken) return;

    const socket = io(`${getWsBaseUrl()}/notifications`, {
      auth: { token: accessToken },
      transports: ['websocket', 'polling'],
    });

    socket.on('notification', () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications', 'unread-count'] });
    });

    notificationsSocketRef.current = socket;
    return () => {
      socket.disconnect();
      notificationsSocketRef.current = null;
    };
  }, [accessToken, queryClient]);

  const notificationsPayload = (notifData as any)?.data ?? notifData ?? {};
  const notifications: any[] = Array.isArray(notificationsPayload)
    ? notificationsPayload
    : Array.isArray(notificationsPayload?.data)
    ? notificationsPayload.data
    : [];
  const unreadCount: number =
    (unreadData as any)?.count ??
    (unreadData as any)?.data?.count ??
    0;

  const displayName = user
    ? [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email
    : '';
  const isEmployerRole =
    user?.role === 'EMPLOYER' ||
    user?.role === 'RECRUITER' ||
    user?.role === 'HIRING_MANAGER' ||
    user?.role === 'INTERVIEWER';
  const { data: companyResponse, error: companyError } = useMyCompany(!!user && isEmployerRole);
  const company = (companyResponse as any)?.data ?? companyResponse ?? null;
  const companyName = isEmployerRole
    ? company?.name ??
      (hasMissingCompanyError(companyError) ? 'Set up company' : '')
    : '';
  const companyMeta = company?.industry?.name || company?.headquarters || 'Open company profile';
  const roleLabel = user?.role
    ? user.role.toLowerCase().replace(/_/g, ' ')
    : 'account';
  const displayInitial = (displayName.charAt(0) || user?.email?.charAt(0) || 'A').toUpperCase();

  const roleDashboard = user?.role === 'CANDIDATE' || user?.role === 'STUDENT'
    ? '/candidate'
    : user?.role?.includes('EMPLOYER') || user?.role === 'RECRUITER'
    ? '/employer'
    : user?.role?.includes('INSTITUTE') || user?.role === 'TPO' || user?.role === 'PLACEMENT_OFFICER'
    ? '/institute'
    : '/admin';

  const profileHref = user?.role === 'CANDIDATE' || user?.role === 'STUDENT'
    ? '/candidate/profile'
    : user?.role?.includes('EMPLOYER') || user?.role === 'RECRUITER'
    ? '/employer/company'
    : user?.role?.includes('INSTITUTE') || user?.role === 'TPO' || user?.role === 'PLACEMENT_OFFICER'
    ? '/institute/profile'
    : '/admin/settings';

  const searchConfig = user?.role === 'CANDIDATE' || user?.role === 'STUDENT'
    ? { placeholder: 'Search jobs, companies, skills...', buildHref: (query: string) => `/candidate/search?q=${encodeURIComponent(query)}` }
    : user?.role === 'EMPLOYER' || user?.role === 'RECRUITER' || user?.role === 'HIRING_MANAGER' || user?.role === 'INTERVIEWER'
    ? { placeholder: 'Search candidates, colleges, skills...', buildHref: (query: string) => `/employer/search?q=${encodeURIComponent(query)}` }
    : user?.role === 'INSTITUTE_ADMIN' || user?.role === 'TPO' || user?.role === 'PLACEMENT_OFFICER'
    ? { placeholder: 'Search companies, sectors, locations...', buildHref: (query: string) => `/institute/companies?search=${encodeURIComponent(query)}` }
    : { placeholder: 'Search users, emails, names...', buildHref: (query: string) => `/admin/users?search=${encodeURIComponent(query)}` };

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setSearchFocused(false);
      }

      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }

      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const { data: rawSuggestions = [], isFetching: suggestionLoading } = useQuery({
    queryKey: ['dashboard-header-search', user?.role, debouncedSearch],
    enabled: debouncedSearch.length > 0,
    staleTime: 30 * 1000,
    queryFn: async () => {
      if (user?.role === 'CANDIDATE' || user?.role === 'STUDENT') {
        const res: any = await apiClient.get('/opportunities', { params: { search: debouncedSearch, limit: 6 } });
        const items: any[] = res?.data ?? [];
        return items.map((item: any) => ({
          id: item.id,
          title: item.title ?? 'Opportunity',
          subtitle: item.company?.name ?? item.type?.replace(/_/g, ' '),
          href: `/candidate/search?q=${encodeURIComponent(item.title ?? debouncedSearch)}`,
        })) as SearchSuggestion[];
      }

      if (user?.role === 'EMPLOYER' || user?.role === 'RECRUITER' || user?.role === 'HIRING_MANAGER' || user?.role === 'INTERVIEWER') {
        const res: any = await apiClient.get('/users/candidates', { params: { search: debouncedSearch, limit: 6 } });
        const items: any[] = res?.data ?? [];
        return items.map((item: any) => ({
          id: item.id,
          title: `${item.firstName ?? ''} ${item.lastName ?? ''}`.trim() || item.headline || 'Candidate',
          subtitle: item.headline || item.education?.[0]?.institution || item.currentLocation || 'Candidate profile',
          href: `/employer/search?q=${encodeURIComponent(`${item.firstName ?? ''} ${item.lastName ?? ''}`.trim() || debouncedSearch)}`,
        })) as SearchSuggestion[];
      }

      if (user?.role === 'INSTITUTE_ADMIN' || user?.role === 'TPO' || user?.role === 'PLACEMENT_OFFICER') {
        const res: any = await apiClient.get('/companies', { params: { search: debouncedSearch, limit: 6 } });
        const items: any[] = res?.data ?? [];
        return items.map((item: any) => ({
          id: item.id,
          title: item.name ?? 'Company',
          subtitle: item.industry?.name || `${item._count?.opportunities ?? 0} active jobs`,
          href: `/institute/companies?search=${encodeURIComponent(item.name ?? debouncedSearch)}`,
        })) as SearchSuggestion[];
      }

      const res: any = await apiClient.get('/admin/users', { params: { search: debouncedSearch, limit: 6 } });
      const items: any[] = res?.data ?? [];
      return items.map((item: any) => ({
        id: item.id,
        title:
          `${item.candidateProfile?.firstName ?? item.firstName ?? ''} ${item.candidateProfile?.lastName ?? item.lastName ?? ''}`.trim() ||
          item.email,
        subtitle: `${item.email} · ${item.role}`,
        href: `/admin/users?search=${encodeURIComponent(item.email ?? debouncedSearch)}`,
      })) as SearchSuggestion[];
    },
  });

  const suggestions = rawSuggestions.filter((item) =>
    matchesSearchText(`${item.title} ${item.subtitle ?? ''}`, debouncedSearch)
  );

  const showSuggestions = searchFocused && debouncedSearch.length > 0;

  return (
    <header className="ia-header">
      {/* Left */}
      <div className="flex items-center gap-4 flex-1">
        <button onClick={onMenuClick} className="lg:hidden p-2 rounded-lg hover:bg-surface-100">
          <Menu className="w-5 h-5" />
        </button>
        {(title || subtitle) && (
          <div className="hidden sm:block">
            {title && <h1 className="text-lg font-bold text-navy-800">{title}</h1>}
            {subtitle && <p className="text-xs text-surface-500 mt-0.5">{subtitle}</p>}
          </div>
        )}
      </div>

      {/* Center — Search */}
      <div className="hidden md:flex flex-1 max-w-sm">
        <div ref={searchRef} className="relative w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
          <input
            type="text"
            placeholder={searchConfig.placeholder}
            value={searchQuery}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => setSearchQuery(sanitizeSearchInput(e.target.value))}
            onKeyDown={(e) => {
              const normalizedQuery = sanitizeSearchInput(searchQuery).trim();
              if (e.key === 'Enter' && normalizedQuery) {
                router.push(searchConfig.buildHref(normalizedQuery));
                setSearchQuery('');
                setSearchFocused(false);
              }
            }}
            className="w-full h-9 pl-9 pr-4 text-sm rounded-lg border border-surface-200 bg-surface-50
                       placeholder:text-surface-400 focus:outline-none focus:ring-2 focus:ring-crimson-500/20
                       focus:border-crimson-500 focus:bg-white transition-all"
          />
          {showSuggestions && (
            <div className="absolute top-full mt-2 w-full bg-white rounded-xl shadow-card-xl border border-surface-200 z-50 overflow-hidden">
              {suggestionLoading ? (
                <div className="px-4 py-3 text-sm text-surface-500">Searching...</div>
              ) : suggestions.length === 0 ? (
                <div className="px-4 py-3 text-sm text-surface-500">No suggestions found</div>
              ) : (
                suggestions.map((suggestion) => (
                  <button
                    key={suggestion.id}
                    onClick={() => {
                      router.push(suggestion.href);
                      setSearchQuery(suggestion.title);
                      setSearchFocused(false);
                    }}
                    className="w-full text-left px-4 py-3 hover:bg-surface-50 transition-colors border-b border-surface-100 last:border-b-0"
                  >
                    <div className="text-sm font-semibold text-navy-800 truncate">{suggestion.title}</div>
                    {suggestion.subtitle && (
                      <div className="text-xs text-surface-500 truncate mt-0.5">{suggestion.subtitle}</div>
                    )}
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-2">
        {companyName && (
          <Link
            href="/employer/company"
            className="group relative hidden h-10 items-center gap-2 overflow-visible rounded-xl border border-surface-200/80 bg-white/95 px-3 shadow-sm transition-all duration-200 hover:border-crimson-200 hover:shadow-md lg:flex"
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-navy-800 via-navy-700 to-crimson-600 text-white shadow-sm transition-transform duration-200 group-hover:scale-105">
              <Building2 className="h-[14px] w-[14px]" />
            </div>
            <div className="min-w-0 max-w-[180px]">
              <div className="truncate text-sm font-semibold leading-none text-navy-800">
                {companyName}
              </div>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-surface-300 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-crimson-500" />

            <div className="pointer-events-none absolute right-0 top-full z-40 mt-3 hidden w-72 rounded-2xl border border-surface-200 bg-white p-4 text-left shadow-card-xl xl:block xl:translate-y-2 xl:opacity-0 xl:transition-all xl:duration-200 group-hover:xl:translate-y-0 group-hover:xl:opacity-100">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-crimson-50 text-crimson-600">
                  <Building2 className="h-[18px] w-[18px]" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-navy-900">{companyName}</div>
                  <div className="mt-1 text-xs leading-5 text-surface-500">
                    {companyMeta}
                  </div>
                  <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-navy-50 px-2.5 py-1 text-[11px] font-medium text-navy-700">
                    Company profile
                  </div>
                </div>
              </div>
              <div className="mt-3 text-xs text-surface-500">
                Click to manage your company profile and hiring details.
              </div>
            </div>
          </Link>
        )}

        {/* Notifications */}
        <div ref={notificationRef} className="relative">
          <button
            onClick={() => { setNotifOpen(!notifOpen); setProfileOpen(false); }}
            className="relative p-2 rounded-lg hover:bg-surface-100 transition-colors"
          >
            <Bell className="w-5 h-5 text-surface-600" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 flex items-center justify-center rounded-full bg-crimson-500 text-white text-[9px] font-bold">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-xl shadow-card-xl border border-surface-200 z-50">
              <div className="flex items-center justify-between px-4 py-3 border-b border-surface-100">
                <span className="text-sm font-bold text-navy-800">
                  Notifications {unreadCount > 0 && <span className="text-crimson-500">({unreadCount})</span>}
                </span>
                {unreadCount > 0 && (
                  <button
                    onClick={() => markAllRead.mutate()}
                    className="text-xs text-crimson-500 font-medium flex items-center gap-1 hover:underline"
                  >
                    <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                  </button>
                )}
              </div>
              <div className="divide-y divide-surface-100 max-h-72 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="px-4 py-6 text-center text-sm text-surface-400">No notifications</div>
                ) : (
                  notifications.map((n: any) => (
                    <div
                      key={n.id}
                      onClick={() => {
                        if (!n.isRead) markRead.mutate(n.id);
                        if (n.actionUrl) {
                          setNotifOpen(false);
                          router.push(n.actionUrl);
                        }
                      }}
                      className={cn('px-4 py-3 hover:bg-surface-50 cursor-pointer transition-colors', !n.isRead && 'bg-crimson-50/40')}
                    >
                      <div className="flex gap-3">
                        {!n.isRead && <div className="w-2 h-2 rounded-full bg-crimson-500 mt-1.5 shrink-0" />}
                        <div className={!n.isRead ? '' : 'pl-5'}>
                          <p className="text-xs font-semibold text-navy-800">{n.title}</p>
                          <p className="text-xs text-surface-600 mt-0.5">{n.message ?? n.body ?? ''}</p>
                          <p className="text-xs text-surface-400 mt-1">{timeAgo(n.createdAt)}</p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div className="px-4 py-2.5 border-t border-surface-100">
                <button
                  onClick={() => setNotifOpen(false)}
                  className="text-xs text-crimson-500 font-medium hover:underline"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Profile dropdown */}
        {user && (
          <div ref={profileRef} className="relative">
            <button
              onClick={() => { setProfileOpen(!profileOpen); setNotifOpen(false); }}
              className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-lg hover:bg-surface-100 transition-colors"
            >
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt="" className="w-8 h-8 rounded-full object-cover" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-crimson-600 flex items-center justify-center text-white text-xs font-bold">
                  {displayInitial}
                </div>
              )}
              <div className="hidden sm:block text-left">
                <div className="text-sm font-semibold text-navy-800 leading-none">
                  {(displayName.split(' ')[0]) || 'Account'}
                </div>
                <div className="text-xs text-surface-400 mt-0.5 capitalize">
                  {roleLabel}
                </div>
              </div>
              <ChevronDown className={cn('w-4 h-4 text-surface-400 transition-transform', profileOpen && 'rotate-180')} />
            </button>

            {profileOpen && (
              <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-xl shadow-card-xl border border-surface-200 z-50 overflow-hidden">
                <div className="px-4 py-3 border-b border-surface-100">
                  <div className="text-sm font-semibold text-navy-800">{displayName}</div>
                  <div className="text-xs text-surface-500 mt-0.5 truncate">{user.email}</div>
                </div>
                <div className="p-1">
                  <Link
                    href={profileHref}
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-sm text-surface-700 hover:bg-surface-50 rounded-lg"
                  >
                    <User className="w-4 h-4" /> My Profile
                  </Link>
                  <Link
                    href={`${roleDashboard}/settings`}
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-sm text-surface-700 hover:bg-surface-50 rounded-lg"
                  >
                    <Settings className="w-4 h-4" /> Settings
                  </Link>
                </div>
                <div className="p-1 border-t border-surface-100">
                  <button
                    onClick={() => { setProfileOpen(false); logout(); }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <LogOut className="w-4 h-4" /> Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
