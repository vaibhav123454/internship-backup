import Link from 'next/link';
import { Metadata } from 'next';
import { PublicHeader } from '@/components/layout/public-header';
import { PublicFooter } from '@/components/layout/public-footer';

const candidateLinks = [
  { label: 'Browse Internships', href: '/internships', description: 'Discover internships from active hiring companies.' },
  { label: 'Browse Jobs', href: '/jobs', description: 'Explore fresher and entry-level job openings.' },
  { label: 'Campus Drives', href: '/campus-drives', description: 'Register for ongoing campus and placement drives.' },
  { label: 'All Opportunities', href: '/opportunities', description: 'See all public opportunities in one place.' },
];

export const metadata: Metadata = {
  title: 'For Candidates | Interviewaxis',
};

export default function CandidatesPage() {
  return (
    <>
      <PublicHeader />
      <main className="min-h-screen bg-surface-50 pt-24 pb-16">
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center rounded-full bg-crimson-50 px-3 py-1 text-sm font-semibold text-crimson-600">
              For Candidates
            </span>
            <h1 className="mt-4 text-4xl font-bold tracking-tight text-navy-800 sm:text-5xl">
              Find internships, jobs, and campus drives without the guesswork.
            </h1>
            <p className="mt-4 text-lg text-surface-600">
              Interviewaxis helps candidates discover verified opportunities and apply faster from one place.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {candidateLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-2xl border border-surface-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:border-crimson-200 hover:shadow-md"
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
