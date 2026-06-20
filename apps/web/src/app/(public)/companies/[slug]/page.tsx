'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, BriefcaseBusiness, Building2, ExternalLink, Globe, Loader2, MapPin, Users } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { PublicHeader } from '@/components/layout/public-header';
import { PublicFooter } from '@/components/layout/public-footer';
import { timeAgo } from '@/lib/utils';

function formatCompensation(opportunity: any) {
  if (opportunity?.salaryMin) {
    return `₹${(Number(opportunity.salaryMin) / 100000).toFixed(1)} LPA`;
  }

  return opportunity?.type?.replace(/_/g, ' ') ?? 'Opportunity';
}

export default function CompanyDetailsPage() {
  const params = useParams();
  const slug = String(params?.slug ?? '');

  const { data, isLoading } = useQuery({
    queryKey: ['public-company', slug],
    queryFn: () => apiClient.get(`/companies/${slug}`),
    enabled: !!slug,
    staleTime: 2 * 60 * 1000,
  });

  const company = (data as any)?.data ?? data ?? null;

  return (
    <>
      <PublicHeader />
      <div className="min-h-screen bg-gray-50 pt-16">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <Link href="/opportunities" className="mb-6 inline-flex items-center gap-2 text-sm text-gray-500 transition-colors hover:text-gray-700">
            <ArrowLeft className="h-4 w-4" />
            Back to opportunities
          </Link>

          {isLoading ? (
            <div className="flex min-h-[40vh] items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
            </div>
          ) : !company ? (
            <div className="ia-card p-8 text-center">
              <h1 className="text-lg font-semibold text-gray-900">Company not found</h1>
              <p className="mt-2 text-sm text-gray-500">This company profile is not available right now.</p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="ia-card p-6">
                <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
                  <div className="flex items-start gap-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-navy-700 text-xl font-bold text-white">
                      {company.logoUrl ? (
                        <img src={company.logoUrl} alt={company.name} className="h-full w-full object-cover" />
                      ) : (
                        (company.name ?? 'C').slice(0, 2).toUpperCase()
                      )}
                    </div>
                    <div>
                      <h1 className="text-2xl font-bold text-gray-900">{company.name}</h1>
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-gray-500">
                        {company.industry?.name && (
                          <span className="inline-flex items-center gap-1.5">
                            <Building2 className="h-4 w-4" />
                            {company.industry.name}
                          </span>
                        )}
                        {company.headquarters && (
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="h-4 w-4" />
                            {company.headquarters}
                          </span>
                        )}
                        {company.companySize && (
                          <span className="inline-flex items-center gap-1.5">
                            <Users className="h-4 w-4" />
                            {company.companySize}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  {company.websiteUrl && (
                    <a
                      href={company.websiteUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl border border-surface-200 bg-white px-4 py-2 text-sm font-medium text-navy-700 transition-colors hover:border-crimson-200 hover:text-crimson-600"
                    >
                      <Globe className="h-4 w-4" />
                      Visit website
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </div>

                {(company.about || company.description) && (
                  <div className="mt-5 border-t border-surface-100 pt-5">
                    <h2 className="text-sm font-semibold text-gray-900">About company</h2>
                    <p className="mt-2 text-sm leading-6 text-gray-600">{company.about || company.description}</p>
                  </div>
                )}
              </div>

              <div className="grid gap-6 lg:grid-cols-[1.7fr_1fr]">
                <div className="ia-card p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-semibold text-gray-900">Open roles</h2>
                      <p className="mt-1 text-sm text-gray-500">
                        {company._count?.opportunities ?? company.opportunities?.length ?? 0} active opportunities
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 space-y-3">
                    {(company.opportunities ?? []).length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-surface-200 px-5 py-8 text-center text-sm text-gray-500">
                        No active roles available right now.
                      </div>
                    ) : (
                      company.opportunities.map((opportunity: any) => (
                        <Link
                          key={opportunity.id}
                          href={`/opportunities/${opportunity.slug ?? opportunity.id}`}
                          className="block rounded-2xl border border-surface-100 px-4 py-4 transition-colors hover:border-crimson-200 hover:bg-crimson-50/30"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="text-sm font-semibold text-gray-900">{opportunity.title}</div>
                              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                                {opportunity.type && <span>{String(opportunity.type).replace(/_/g, ' ')}</span>}
                                {opportunity.workMode && <span>{opportunity.workMode}</span>}
                                <span>{formatCompensation(opportunity)}</span>
                              </div>
                            </div>
                            {opportunity.publishedAt && (
                              <span className="shrink-0 text-xs text-gray-400">{timeAgo(opportunity.publishedAt)}</span>
                            )}
                          </div>
                        </Link>
                      ))
                    )}
                  </div>
                </div>

                <div className="ia-card p-6">
                  <h2 className="text-lg font-semibold text-gray-900">Quick facts</h2>
                  <div className="mt-4 space-y-3 text-sm text-gray-600">
                    <div className="flex items-center justify-between gap-3">
                      <span>Company size</span>
                      <span className="font-medium text-gray-900">{company.companySize || '-'}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span>Founded</span>
                      <span className="font-medium text-gray-900">{company.foundedYear || '-'}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span>Headquarters</span>
                      <span className="text-right font-medium text-gray-900">{company.headquarters || '-'}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span>Total active roles</span>
                      <span className="font-medium text-gray-900">{company._count?.opportunities ?? company.opportunities?.length ?? 0}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span>Campus drives</span>
                      <span className="font-medium text-gray-900">{company._count?.campusDrives ?? 0}</span>
                    </div>
                  </div>

                  <Link href="/opportunities" className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-crimson-600 hover:text-crimson-700">
                    <BriefcaseBusiness className="h-4 w-4" />
                    Browse more jobs
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      <PublicFooter />
    </>
  );
}
