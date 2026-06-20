import Link from 'next/link';
import { Metadata } from 'next';
import { PublicHeader } from '@/components/layout/public-header';
import { PublicFooter } from '@/components/layout/public-footer';

const employerLinks = [
  { label: 'Get Started', href: '/employers/register', description: 'Create your employer account and start hiring.' },
  { label: 'Explore Talent', href: '/opportunities', description: 'Review the public opportunity experience candidates use.' },
  { label: 'Campus Drives', href: '/campus-drives', description: 'See how Interviewaxis supports campus hiring workflows.' },
  { label: 'Institutes Network', href: '/institutes', description: 'Connect with institutes and placement teams.' },
];

export const metadata: Metadata = {
  title: 'For Employers | Interviewaxis',
};

export default function EmployersPage() {
  return (
    <>
      <PublicHeader />
      <main className="min-h-screen bg-surface-50 pt-24 pb-16">
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center rounded-full bg-navy-100 px-3 py-1 text-sm font-semibold text-navy-700">
              For Employers
            </span>
            <h1 className="mt-4 text-4xl font-bold tracking-tight text-navy-800 sm:text-5xl">
              Hire interns and early talent with a faster, cleaner workflow.
            </h1>
            <p className="mt-4 text-lg text-surface-600">
              Use Interviewaxis to attract candidates, coordinate campus hiring, and move from sourcing to shortlist more efficiently.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {employerLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-2xl border border-surface-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:border-navy-200 hover:shadow-md"
              >
                <div className="text-lg font-semibold text-navy-800">{item.label}</div>
                <p className="mt-2 text-sm leading-6 text-surface-600">{item.description}</p>
              </Link>
            ))}
          </div>
        </section>
      </main>
      <PublicFooter />
    </>
  );
}
