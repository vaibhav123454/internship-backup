'use client';

import { ArrowLeft, Building2, CheckCircle2, Loader2, Send } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { useCreateCampusDrive } from '@/hooks/use-campus-drives';

const DEPTS = ['Computer Science', 'Electronics & Communication', 'Mechanical Engineering', 'Information Technology', 'Civil Engineering', 'Electrical Engineering'];

export default function InviteCompanyPage() {
  const router = useRouter();
  const createDrive = useCreateCampusDrive();
  const [submitted, setSubmitted] = useState(false);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({
    companyId: '',
    roles: '',
    driveDate: '',
    registrationDeadline: '',
    mode: 'On-Campus',
    eligibility: '',
    venue: '',
    depts: [] as string[],
    message: '',
  });

  const { data: companiesResponse, isLoading: companiesLoading } = useQuery({
    queryKey: ['companies', 'campus-drive-picker'],
    queryFn: () => apiClient.get('/companies', { params: { limit: 100, search } }),
    staleTime: 60 * 1000,
  });

  const companies: any[] = (companiesResponse as any)?.data ?? [];
  const selectedCompany = companies.find((company) => company.id === form.companyId) ?? null;

  const filteredCompanies = useMemo(() => {
    if (!search.trim()) return companies;
    const query = search.trim().toLowerCase();
    return companies.filter((company) =>
      [company.name, company.industry?.name].filter(Boolean).join(' ').toLowerCase().includes(query)
    );
  }, [companies, search]);

  const set = (key: string, value: any) => setForm((prev) => ({ ...prev, [key]: value }));
  const toggleDept = (department: string) =>
    set('depts', form.depts.includes(department) ? form.depts.filter((item) => item !== department) : [...form.depts, department]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.companyId || !form.roles || !form.driveDate) return;

    const title = `${selectedCompany?.name ?? 'Campus'} Drive - ${form.roles}`;
    createDrive.mutate(
      {
        companyId: form.companyId,
        title,
        driveDate: form.driveDate,
        registrationDeadline: form.registrationDeadline || undefined,
        branchesAllowed: form.depts,
        venue: form.venue || undefined,
        description: form.message || undefined,
        eligibilityCriteria: {
          mode: form.mode,
          summary: form.eligibility || '',
        },
      },
      {
        onSuccess: () => {
          setSubmitted(true);
          setTimeout(() => router.push('/institute/drives'), 1200);
        },
      }
    );
  };

  if (submitted) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-xl font-bold text-navy-900 mb-2">Campus Drive Created</h2>
          <p className="text-sm text-surface-500">The campus drive has been linked to your institute and company.</p>
        </motion.div>
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center gap-3 mb-6">
        <Link href="/institute/drives" className="p-2 rounded-lg hover:bg-surface-100 transition-colors">
          <ArrowLeft className="w-4 h-4 text-surface-600" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-navy-900">Create Campus Drive</h1>
          <p className="text-sm text-surface-500 mt-0.5">Select a company and publish a real campus drive for your institute</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="max-w-3xl space-y-5">
        <div className="ia-card p-5 space-y-4">
          <h3 className="text-sm font-bold text-navy-800 flex items-center gap-2"><Building2 className="w-4 h-4" /> Company Selection</h3>
          <div>
            <label className="block text-xs font-medium text-surface-600 mb-1">Search Company</label>
            <input
              className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-navy-400 transition-colors"
              placeholder="Search registered companies..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-surface-600 mb-1">Company *</label>
            <select
              required
              value={form.companyId}
              onChange={(event) => set('companyId', event.target.value)}
              className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-navy-400 transition-colors bg-white"
            >
              <option value="">{companiesLoading ? 'Loading companies...' : 'Select company'}</option>
              {filteredCompanies.map((company) => (
                <option key={company.id} value={company.id}>
                  {company.name}{company.industry?.name ? ` - ${company.industry.name}` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="ia-card p-5 space-y-4">
          <h3 className="text-sm font-bold text-navy-800">Drive Details</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-surface-600 mb-1">Roles Offered *</label>
              <input required className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-navy-400 transition-colors" placeholder="e.g. SDE Intern, Data Analyst" value={form.roles} onChange={(e) => set('roles', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-surface-600 mb-1">Mode</label>
              <select className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-navy-400 transition-colors bg-white" value={form.mode} onChange={(e) => set('mode', e.target.value)}>
                <option>On-Campus</option>
                <option>Virtual</option>
                <option>Hybrid</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-surface-600 mb-1">Drive Date *</label>
              <input required type="date" className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-navy-400 transition-colors" value={form.driveDate} onChange={(e) => set('driveDate', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-surface-600 mb-1">Registration Deadline</label>
              <input type="date" className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-navy-400 transition-colors" value={form.registrationDeadline} onChange={(e) => set('registrationDeadline', e.target.value)} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-surface-600 mb-1">Venue</label>
            <input className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-navy-400 transition-colors" placeholder="On-campus venue or online details" value={form.venue} onChange={(e) => set('venue', e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-medium text-surface-600 mb-1">Eligibility Criteria</label>
            <input className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-navy-400 transition-colors" placeholder="e.g. CGPA >= 7.0, no active backlogs" value={form.eligibility} onChange={(e) => set('eligibility', e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-medium text-surface-600 mb-2">Target Departments</label>
            <div className="flex flex-wrap gap-2">
              {DEPTS.map((department) => (
                <button
                  type="button"
                  key={department}
                  onClick={() => toggleDept(department)}
                  className={`text-xs font-medium px-3 py-1.5 rounded-full border transition-colors ${form.depts.includes(department) ? 'bg-navy-800 text-white border-navy-800' : 'border-surface-200 text-surface-600 hover:border-navy-300'}`}
                >
                  {department}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="ia-card p-5">
          <label className="block text-xs font-medium text-surface-600 mb-1">Additional Notes</label>
          <textarea rows={4} className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-navy-400 transition-colors resize-none" placeholder="Add drive notes or instructions..." value={form.message} onChange={(e) => set('message', e.target.value)} />
        </div>

        <div className="flex justify-end gap-3">
          <Link href="/institute/drives" className="btn-secondary text-sm">Cancel</Link>
          <button type="submit" disabled={createDrive.isPending} className="btn-primary text-sm flex items-center gap-2">
            {createDrive.isPending ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating...</> : <><Send className="w-4 h-4" /> Create Drive</>}
          </button>
        </div>
      </form>
    </>
  );
}
