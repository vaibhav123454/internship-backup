'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Building2, Search, Globe, Users, ShieldCheck, Loader2 } from 'lucide-react';
import { cn, matchesSearchText, sanitizeSearchInput } from '@/lib/utils';
import { apiClient } from '@/lib/api';

type CompanyRow = {
  id: string;
  name: string;
  slug?: string | null;
  logoUrl?: string | null;
  websiteUrl?: string | null;
  verificationStatus?: string;
  industry?: { name?: string | null } | null;
  _count?: { opportunities?: number };
};

export default function CompaniesPage() {
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(sanitizeSearchInput(searchParams.get('search') ?? searchParams.get('q') ?? ''));
  const [companies, setCompanies] = useState<CompanyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setSearch(sanitizeSearchInput(searchParams.get('search') ?? searchParams.get('q') ?? ''));
  }, [searchParams]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const instituteRes: any = await apiClient.get('/institutes/me');
        const institute = instituteRes?.data ?? instituteRes;
        const companiesRes: any = await apiClient.get(`/institutes/${institute.id}/companies`);
        setCompanies(Array.isArray((companiesRes as any)?.data) ? (companiesRes as any).data : Array.isArray(companiesRes) ? companiesRes as any : []);
      } catch (err: any) {
        setCompanies([]);
        setError(err?.response?.data?.message ?? 'Unable to load companies right now.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const filtered = useMemo(() => companies.filter((company) =>
    matchesSearchText(
      [company.name, company.industry?.name, company.websiteUrl].filter(Boolean).join(' '),
      search
    )
  ), [companies, search]);

  const totalActiveJobs = companies.reduce((sum, company) => sum + (company._count?.opportunities ?? 0), 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-crimson-500" />
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-navy-900">Companies</h1>
          <p className="text-sm text-surface-500 mt-0.5">{companies.length} companies from candidate search</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Total Companies', href: '/institute/companies', value: companies.length, icon: Building2, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Active Jobs', href: '/institute/companies', value: totalActiveJobs, icon: Users, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Verified Companies', href: '/institute/companies', value: companies.filter((company) => company.verificationStatus === 'VERIFIED').length, icon: ShieldCheck, color: 'text-amber-600', bg: 'bg-amber-50' },
        ].map((stat, index) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }}>
            <Link href={stat.href} className="ia-stat-card block transition-transform hover:-translate-y-0.5">
              <div className="flex items-start justify-between">
                <div><div className="ia-stat-value">{stat.value}</div><div className="ia-stat-label mt-1">{stat.label}</div></div>
                <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', stat.bg)}>
                  <stat.icon className={cn('w-5 h-5', stat.color)} />
                </div>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>

      <div className="ia-card">
        <div className="flex items-center gap-3 p-4 border-b border-surface-100">
          <div className="flex items-center gap-2 flex-1 min-w-[200px] bg-surface-50 border border-surface-200 rounded-lg px-3 py-2">
            <Search className="w-4 h-4 text-surface-400" />
            <input
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-surface-400"
              placeholder="Search companies..."
              value={search}
              onChange={(event) => setSearch(sanitizeSearchInput(event.target.value))}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-surface-100">
                {['Company', 'Industry', 'Website', 'Active Jobs', 'Status'].map((heading) => (
                  <th key={heading} className="text-left text-xs font-semibold text-surface-500 uppercase tracking-wider px-4 py-3">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-50">
              {filtered.map((company, index) => (
                <motion.tr key={company.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: index * 0.03 }} className="hover:bg-surface-50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {company.logoUrl ? (
                        <img src={company.logoUrl} alt={company.name} className="w-8 h-8 rounded-lg object-cover shrink-0" />
                      ) : (
                        <div className="w-8 h-8 rounded-lg bg-navy-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
                          {company.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="text-sm font-semibold text-navy-800">{company.name}</div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-surface-600">{company.industry?.name || '-'}</td>
                  <td className="px-4 py-3 text-sm text-surface-600">
                    {company.websiteUrl ? (
                      <a href={company.websiteUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-crimson-500 hover:underline">
                        <Globe className="w-3.5 h-3.5" /> Visit
                      </a>
                    ) : '-'}
                  </td>
                  <td className="px-4 py-3 text-sm text-surface-600">{company._count?.opportunities ?? 0}</td>
                  <td className="px-4 py-3">
                    <span className={cn(
                      'text-xs font-medium px-2.5 py-0.5 rounded-full',
                      company.verificationStatus === 'VERIFIED' ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'
                    )}>
                      {company.verificationStatus ?? 'PENDING'}
                    </span>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
          {error && <div className="py-10 text-center text-sm text-red-500">{error}</div>}
          {!error && filtered.length === 0 && <div className="py-16 text-center text-sm text-surface-400">No companies match your search.</div>}
        </div>
      </div>
    </>
  );
}
