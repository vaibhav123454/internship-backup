'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, ChevronDown, LayoutDashboard, LogOut } from 'lucide-react';
import { InterviewaxisLogo } from '@/components/shared/logo';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';
import { useLogout } from '@/hooks/use-auth';

const navItems = [
  {
    label: 'For Candidates',
    href: '/candidates',
    children: [
      { label: 'Browse Internships', href: '/internships', desc: 'Find internships at top companies' },
      { label: 'Browse Jobs', href: '/jobs', desc: 'Fresher & experienced roles' },
      { label: 'Campus Drives', href: '/campus-drives', desc: 'Register for campus placements' },
      { label: 'Resume Builder', href: '/resume-builder', desc: 'Create ATS-optimized resumes' },
      { label: 'Mock Interviews', href: '/mock-interviews', desc: 'Practice with AI assistance' },
      { label: 'Skill Assessments', href: '/assessments', desc: 'Test and certify your skills' },
    ],
  },
  {
    label: 'For Employers',
    href: '/employers',
    children: [
      { label: 'Post a Job', href: '/employers/post-job', desc: 'Hire from 1M+ talent pool' },
      { label: 'Campus Hiring', href: '/employers/campus', desc: 'Recruit directly from colleges' },
      { label: 'AI Screening', href: '/employers/ai-screening', desc: 'Smart candidate filtering' },
      { label: 'Employer Branding', href: '/employers/branding', desc: 'Build your employer brand' },
      { label: 'Pricing', href: '/employers/pricing', desc: 'Plans for every team size' },
    ],
  },
  {
    label: 'For Institutes',
    href: '/institutes',
    children: [
      { label: 'TPO Dashboard', href: '/institutes/tpo', desc: 'Manage placements efficiently' },
      { label: 'Student Portal', href: '/institutes/students', desc: 'Bulk student management' },
      { label: 'Drive Management', href: '/institutes/drives', desc: 'Coordinate campus drives' },
      { label: 'Placement Reports', href: '/institutes/reports', desc: 'Analytics & insights' },
      { label: 'Institute Pricing', href: '/institutes/pricing', desc: 'Flexible plans for all sizes' },
    ],
  },
  { label: 'Blog', href: '/blog' },
];

export function PublicHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();
  const logout = useLogout();
  const { user, isAuthenticated, hasHydrated } = useAuthStore();

  const dashboardHref = user?.role === 'CANDIDATE' || user?.role === 'STUDENT'
    ? '/candidate/dashboard'
    : user?.role === 'EMPLOYER' || user?.role === 'RECRUITER' || user?.role === 'HIRING_MANAGER' || user?.role === 'INTERVIEWER'
    ? '/employer/dashboard'
    : user?.role === 'INSTITUTE_ADMIN' || user?.role === 'TPO' || user?.role === 'PLACEMENT_OFFICER'
    ? '/institute/dashboard'
    : '/admin/dashboard';

  const hasToken =
    typeof window !== 'undefined' && !!window.localStorage.getItem('access_token');
  const showAuthenticatedActions = mounted && hasHydrated && (isAuthenticated || hasToken);
  const userLabel = user
    ? [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email
    : 'My Dashboard';

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handler);
    return () => window.removeEventListener('scroll', handler);
  }, []);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setActiveDropdown(null);
  }, [pathname]);

  return (
    <header
      className={cn(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
        scrolled
          ? 'bg-white/95 backdrop-blur-md shadow-card border-b border-surface-200'
          : 'bg-transparent',
      )}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* Logo */}
          <InterviewaxisLogo size="md" variant={scrolled ? 'dark' : 'dark'} />

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => (
              <div
                key={item.label}
                className="relative"
                onMouseEnter={() => item.children && setActiveDropdown(item.label)}
                onMouseLeave={() => setActiveDropdown(null)}
              >
                <Link
                  href={item.href}
                  className={cn(
                    'flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                    scrolled
                      ? 'text-surface-700 hover:text-navy-800 hover:bg-surface-100'
                      : 'text-surface-700 hover:text-navy-800 hover:bg-surface-100',
                    pathname.startsWith(item.href) && 'text-crimson-500',
                  )}
                >
                  {item.label}
                  {item.children && (
                    <ChevronDown
                      className={cn(
                        'w-3.5 h-3.5 transition-transform',
                        activeDropdown === item.label && 'rotate-180',
                      )}
                    />
                  )}
                </Link>

                {item.children && (
                  <AnimatePresence>
                    {activeDropdown === item.label && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.97 }}
                        transition={{ duration: 0.15 }}
                        className="absolute top-full left-0 mt-1 w-72 bg-white rounded-xl shadow-card-xl border border-surface-200 overflow-hidden"
                      >
                        <div className="p-2">
                          {item.children.map((child) => (
                            <Link
                              key={child.href}
                              href={child.href}
                              className="flex items-start gap-3 px-3 py-2.5 rounded-lg hover:bg-surface-50 transition-colors group"
                            >
                              <div className="w-8 h-8 rounded-md bg-crimson-50 flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-crimson-100 transition-colors">
                                <div className="w-2 h-2 rounded-full bg-crimson-500" />
                              </div>
                              <div>
                                <div className="text-sm font-semibold text-navy-800">{child.label}</div>
                                <div className="text-xs text-surface-500 mt-0.5">{child.desc}</div>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                )}
              </div>
            ))}
          </nav>

          {/* CTA Buttons */}
          <div className="hidden lg:flex items-center gap-3">
            {showAuthenticatedActions ? (
              <>
                <Link
                  href={dashboardHref}
                  className={cn(
                    'inline-flex items-center gap-2 text-sm font-semibold px-4 py-2 rounded-lg transition-colors',
                    scrolled
                      ? 'text-navy-800 hover:bg-surface-100'
                      : 'text-navy-800 hover:bg-surface-100',
                  )}
                >
                  <LayoutDashboard className="w-4 h-4" />
                  {userLabel}
                </Link>
                <button
                  onClick={logout}
                  className="btn-primary text-sm px-5 py-2 inline-flex items-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/auth/login"
                  className={cn(
                    'text-sm font-semibold px-4 py-2 rounded-lg transition-colors',
                    scrolled
                      ? 'text-navy-800 hover:bg-surface-100'
                      : 'text-navy-800 hover:bg-surface-100',
                  )}
                >
                  Sign In
                </Link>
                <Link
                  href="/auth/register"
                  className="btn-primary text-sm px-5 py-2"
                >
                  Get Started Free
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-2 rounded-lg hover:bg-surface-100 transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden bg-white border-t border-surface-200 overflow-hidden"
          >
            <div className="px-4 py-4 space-y-1">
              {navItems.map((item) => (
                <div key={item.label}>
                  <Link
                    href={item.href}
                    className="block px-3 py-2.5 text-sm font-semibold text-navy-800 hover:bg-surface-50 rounded-lg transition-colors"
                  >
                    {item.label}
                  </Link>
                  {item.children && (
                    <div className="pl-4 space-y-0.5 mt-0.5">
                      {item.children.map((child) => (
                        <Link
                          key={child.href}
                          href={child.href}
                          className="block px-3 py-2 text-sm text-surface-600 hover:text-crimson-500 rounded-lg transition-colors"
                        >
                          {child.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              <div className="pt-3 border-t border-surface-200 flex flex-col gap-2">
                {showAuthenticatedActions ? (
                  <>
                    <Link href={dashboardHref} className="btn-outline text-sm text-center">
                      Dashboard
                    </Link>
                    <button onClick={logout} className="btn-primary text-sm text-center">
                      Logout
                    </button>
                  </>
                ) : (
                  <>
                    <Link href="/auth/login" className="btn-outline text-sm text-center">
                      Sign In
                    </Link>
                    <Link href="/auth/register" className="btn-primary text-sm text-center">
                      Get Started Free
                    </Link>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
