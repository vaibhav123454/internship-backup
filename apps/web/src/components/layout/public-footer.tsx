import Link from 'next/link';
import { InterviewaxisLogo } from '@/components/shared/logo';
import { Twitter, Linkedin, Instagram, Youtube, Mail, Phone, MapPin } from 'lucide-react';

const footerLinks = {
  'For Candidates': [
    { label: 'Browse Internships', href: '/internships' },
    { label: 'Browse Jobs', href: '/jobs' },
    { label: 'Campus Drives', href: '/campus-drives' },
    { label: 'Resume Builder', href: '/resume-builder' },
    { label: 'Mock Interviews', href: '/mock-interviews' },
    { label: 'Skill Assessments', href: '/assessments' },
    { label: 'Career Blog', href: '/blog' },
  ],
  'For Employers': [
    { label: 'Post a Job', href: '/employers/post-job' },
    { label: 'Campus Hiring', href: '/employers/campus' },
    { label: 'AI Screening', href: '/employers/ai-screening' },
    { label: 'Employer Branding', href: '/employers/branding' },
    { label: 'Pricing', href: '/employers/pricing' },
    { label: 'Enterprise Solutions', href: '/employers/enterprise' },
  ],
  'For Institutes': [
    { label: 'TPO Dashboard', href: '/institutes/tpo' },
    { label: 'Student Management', href: '/institutes/students' },
    { label: 'Campus Drives', href: '/institutes/drives' },
    { label: 'Placement Reports', href: '/institutes/reports' },
    { label: 'Institute Pricing', href: '/institutes/pricing' },
    { label: 'Partner Program', href: '/institutes/partner' },
  ],
  Company: [
    { label: 'About Us', href: '/about' },
    { label: 'Careers', href: '/careers' },
    { label: 'Press', href: '/press' },
    { label: 'Blog', href: '/blog' },
    { label: 'Help Center', href: '/help' },
    { label: 'Contact', href: '/contact' },
  ],
};

const sectionLinks: Record<string, string> = {
  'For Candidates': '/candidates',
  'For Employers': '/employers',
  'For Institutes': '/institutes',
  Company: '/blog',
};

const socialLinks = [
  { icon: Linkedin, href: 'https://www.linkedin.com/company/interviewaxis1/', label: 'LinkedIn' },
  { icon: Twitter, href: 'https://twitter.com/interviewaxis', label: 'Twitter' },
  { icon: Instagram, href: 'https://instagram.com/interviewaxis', label: 'Instagram' },
  { icon: Youtube, href: 'https://youtube.com/@interviewaxis', label: 'YouTube' },
];

export function PublicFooter() {
  return (
    <footer className="bg-navy-800 text-white">
      <div className="max-w-7xl mx-auto px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <InterviewaxisLogo variant="white" size="md" href="/" className="mb-5" />
            <p className="mb-6 max-w-xs text-sm leading-relaxed text-white/60">
              India&apos;s most trusted enterprise talent platform connecting
              students, employers, and institutes.
            </p>

            <div className="space-y-2 text-sm text-white/50">
              <a href="mailto:info@interviewaxis.com" className="flex items-center gap-2 transition-colors hover:text-white">
                <Mail className="h-4 w-4 shrink-0" />
                info@interviewaxis.com
              </a>
              <a href="tel:+917745861997" className="flex items-center gap-2 transition-colors hover:text-white">
                <Phone className="h-4 w-4 shrink-0" />
                7745861997
              </a>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0" />
                Pune, India
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white/60 transition-all hover:bg-crimson-500/30 hover:text-white"
                  aria-label={social.label}
                >
                  <social.icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          {Object.entries(footerLinks).map(([section, links]) => (
            <div key={section}>
              <Link
                href={sectionLinks[section] ?? '/'}
                className="mb-4 inline-block text-sm font-bold text-white transition-colors hover:text-crimson-200"
              >
                {section}
              </Link>
              <ul className="space-y-2.5">
                {links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm text-white/50 transition-colors hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto flex flex-col items-center justify-between gap-3 px-4 py-5 sm:flex-row sm:px-6 lg:px-8">
          <div className="text-xs text-white/40">
            Copyright {new Date().getFullYear()} Interviewaxis. All rights reserved.
          </div>
          <div className="flex items-center gap-5">
            {[
              { label: 'Privacy Policy', href: '/privacy' },
              { label: 'Terms of Service', href: '/terms' },
              { label: 'Cookie Policy', href: '/cookies' },
              { label: 'Grievance', href: '/grievance' },
            ].map((link) => (
              <Link key={link.href} href={link.href} className="text-xs text-white/40 transition-colors hover:text-white">
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
