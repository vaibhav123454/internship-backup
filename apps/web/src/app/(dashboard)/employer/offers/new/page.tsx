'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Search, FileText, User, Briefcase, Calendar, Check, Loader2, IndianRupee } from 'lucide-react';
import Link from 'next/link';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { clearPendingOfferTemplate, mergeOfferTemplates, readPendingOfferTemplate } from '../template-cache';

const STEPS = ['Select Candidate', 'Choose Template', 'Offer Terms', 'Review'];

function extractListPayload(payload: any): any[] {
  const queue = [payload];
  const seen = new Set<any>();

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current || seen.has(current)) continue;

    if (Array.isArray(current)) {
      return current.filter((item) => item && typeof item === 'object');
    }

    if (typeof current !== 'object') continue;
    seen.add(current);
    queue.push(current.data, current.items, current.results);
  }

  return [];
}

function extractTemplates(payload: any): any[] {
  return extractListPayload(payload);
}

function useApplications(search: string) {
  return useQuery({
    queryKey: ['applications-for-offer', search],
    queryFn: () => apiClient.get(`/applications/company?status=SHORTLISTED&search=${encodeURIComponent(search)}&limit=20`),
    staleTime: 30000,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });
}

function useTemplates() {
  return useQuery({
    queryKey: ['offer-templates'],
    queryFn: () => apiClient.get('/offers/templates'),
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });
}

const WORK_MODES = ['On-site', 'Remote', 'Hybrid'];

export default function NewOfferPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [search, setSearch] = useState('');
  const [selectedApp, setSelectedApp] = useState<any>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<any>(null);
  const [terms, setTerms] = useState({
    designation: '',
    department: '',
    joiningDate: '',
    ctc: '',
    workMode: 'On-site',
    location: '',
    reportingTo: '',
    probationDays: '90',
    noticePeriodDays: '30',
    notes: '',
  });

  const { data: appsData, isLoading: appsLoading } = useApplications(search);
  const { data: templatesData, isLoading: templatesLoading } = useTemplates();
  const [pendingTemplate, setPendingTemplate] = useState<any>(null);

  const apps = extractListPayload(appsData);
  const fetchedTemplates = extractTemplates(templatesData);
  const templates = mergeOfferTemplates(fetchedTemplates, pendingTemplate)
    .filter((template) => template.isActive !== false);

  useEffect(() => {
    setPendingTemplate(readPendingOfferTemplate());
  }, []);

  useEffect(() => {
    if (!pendingTemplate?.id) return;

    const isPersistedInList = fetchedTemplates.some((template) => template?.id === pendingTemplate.id);
    if (!isPersistedInList) return;

    clearPendingOfferTemplate(pendingTemplate.id);
    setPendingTemplate(null);
  }, [fetchedTemplates, pendingTemplate]);

  const createMutation = useMutation({
    mutationFn: (payload: any) => apiClient.post('/offers', payload),
    onSuccess: (res: any) => {
      const id = res?.data?.id ?? res?.id;
      toast.success('Offer letter created');
      if (id) router.push(`/employer/offers/${id}/builder`);
      else router.push('/employer/offers');
    },
    onError: () => toast.error('Failed to create offer'),
  });

  const handleCreate = () => {
    createMutation.mutate({
      applicationId: selectedApp?.id,
      templateId: selectedTemplate?.id,
      designation: terms.designation || selectedApp?.opportunity?.title,
      department: terms.department,
      joiningDate: terms.joiningDate ? new Date(terms.joiningDate).toISOString() : undefined,
      ctc: terms.ctc ? Number(terms.ctc) : undefined,
      workMode: terms.workMode?.toUpperCase().replace('-', '_'),
      location: terms.location,
      reportingTo: terms.reportingTo,
      probationDays: terms.probationDays ? Number(terms.probationDays) : 90,
      noticePeriodDays: terms.noticePeriodDays ? Number(terms.noticePeriodDays) : 30,
    });
  };

  const canNext = [
    !!selectedApp,
    !!selectedTemplate,
    !!(terms.designation || selectedApp?.opportunity?.title),
    true,
  ][step];

  const candidateName = selectedApp
    ? `${selectedApp.candidate?.firstName ?? ''} ${selectedApp.candidate?.lastName ?? ''}`.trim()
    : '';

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Link href="/employer/offers" className="p-1.5 rounded-lg hover:bg-surface-100 text-surface-500">
          <ChevronLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-lg font-bold text-navy-900">Create Offer Letter</h1>
          <p className="text-xs text-surface-500 mt-0.5">Step {step + 1} of {STEPS.length}: {STEPS[step]}</p>
        </div>
      </div>

      {/* Step indicator */}
      <div className="flex items-center gap-0 mb-8">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center flex-1">
            <div className={cn(
              'w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-colors',
              i < step ? 'bg-green-500 text-white' : i === step ? 'bg-navy-800 text-white' : 'bg-surface-200 text-surface-400'
            )}>
              {i < step ? <Check className="w-3.5 h-3.5" /> : i + 1}
            </div>
            {i < STEPS.length - 1 && (
              <div className={cn('flex-1 h-0.5 mx-1', i < step ? 'bg-green-400' : 'bg-surface-200')} />
            )}
          </div>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* Step 0: Select Candidate */}
        {step === 0 && (
          <motion.div key="step0" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}>
            <div className="ia-card p-5">
              <h2 className="text-sm font-bold text-navy-800 mb-4">Select a shortlisted candidate for the offer</h2>
              <div className="flex items-center gap-2 bg-surface-50 border border-surface-200 rounded-lg px-3 py-2 mb-4">
                <Search className="w-3.5 h-3.5 text-surface-400 shrink-0" />
                <input
                  className="flex-1 bg-transparent text-sm outline-none placeholder:text-surface-400"
                  placeholder="Search candidate name or role..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
              {appsLoading ? (
                <div className="flex justify-center py-8"><Loader2 className="w-4 h-4 animate-spin text-surface-400" /></div>
              ) : apps.length === 0 ? (
                <div className="text-center py-8 text-sm text-surface-400">No shortlisted candidates found</div>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {apps.map(app => {
                    const name = `${app.candidate?.firstName ?? ''} ${app.candidate?.lastName ?? ''}`.trim() || 'Unknown';
                    const role = app.opportunity?.title ?? '—';
                    return (
                      <div
                        key={app.id}
                        onClick={() => { setSelectedApp(app); setTerms(t => ({ ...t, designation: role, location: app.opportunity?.location ?? '' })); }}
                        className={cn(
                          'flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all',
                          selectedApp?.id === app.id ? 'border-navy-800 bg-navy-50' : 'border-surface-100 hover:border-surface-300'
                        )}
                      >
                        <div className="w-9 h-9 rounded-full bg-navy-700 text-white text-sm font-bold flex items-center justify-center shrink-0">
                          {name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-semibold text-navy-800">{name}</div>
                          <div className="text-xs text-surface-500 flex items-center gap-1 mt-0.5">
                            <Briefcase className="w-3 h-3" /> {role}
                          </div>
                        </div>
                        {selectedApp?.id === app.id && <Check className="w-4 h-4 text-navy-800 shrink-0" />}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* Step 1: Choose Template */}
        {step === 1 && (
          <motion.div key="step1" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}>
            <div className="ia-card p-5">
              <h2 className="text-sm font-bold text-navy-800 mb-4">Choose an offer letter template</h2>
              {templatesLoading ? (
                <div className="flex justify-center py-8"><Loader2 className="w-4 h-4 animate-spin text-surface-400" /></div>
              ) : templates.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-sm text-surface-400 mb-3">No templates available</p>
                  <Link href="/employer/offers/templates/new" className="text-xs text-navy-600 hover:underline">Create a template first</Link>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {templates.map(t => (
                    <div
                      key={t.id}
                      onClick={() => setSelectedTemplate(t)}
                      className={cn(
                        'p-4 rounded-xl border-2 cursor-pointer transition-all',
                        selectedTemplate?.id === t.id ? 'border-navy-800 bg-navy-50' : 'border-surface-100 hover:border-surface-300'
                      )}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <FileText className="w-4 h-4 text-navy-600" />
                        <span className="text-sm font-semibold text-navy-800 truncate">{t.name}</span>
                        {selectedTemplate?.id === t.id && <Check className="w-3.5 h-3.5 text-navy-800 shrink-0 ml-auto" />}
                      </div>
                      {t.description && <p className="text-xs text-surface-500 line-clamp-2">{t.description}</p>}
                      <div className="mt-2 text-xs text-surface-400">{t.category?.toLowerCase()}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* Step 2: Offer Terms */}
        {step === 2 && (
          <motion.div key="step2" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}>
            <div className="ia-card p-5">
              <h2 className="text-sm font-bold text-navy-800 mb-4">Fill offer details</h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-surface-600 mb-1 block">Designation *</label>
                  <input className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-navy-400" value={terms.designation} onChange={e => setTerms(t => ({ ...t, designation: e.target.value }))} placeholder="e.g. Software Engineer" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-surface-600 mb-1 block">Department</label>
                  <input className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-navy-400" value={terms.department} onChange={e => setTerms(t => ({ ...t, department: e.target.value }))} placeholder="e.g. Engineering" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-surface-600 mb-1 block">Date of Joining</label>
                  <input type="date" className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-navy-400" value={terms.joiningDate} onChange={e => setTerms(t => ({ ...t, joiningDate: e.target.value }))} />
                </div>
                <div>
                  <label className="text-xs font-semibold text-surface-600 mb-1 block">Annual CTC (₹)</label>
                  <div className="relative">
                    <IndianRupee className="absolute left-3 top-2.5 w-3.5 h-3.5 text-surface-400" />
                    <input type="number" className="w-full text-sm border border-surface-200 rounded-lg pl-8 pr-3 py-2 outline-none focus:ring-1 focus:ring-navy-400" value={terms.ctc} onChange={e => setTerms(t => ({ ...t, ctc: e.target.value }))} placeholder="600000" />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-surface-600 mb-1 block">Work Mode</label>
                  <select className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-navy-400" value={terms.workMode} onChange={e => setTerms(t => ({ ...t, workMode: e.target.value }))}>
                    {WORK_MODES.map(m => <option key={m}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-surface-600 mb-1 block">Location</label>
                  <input className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-navy-400" value={terms.location} onChange={e => setTerms(t => ({ ...t, location: e.target.value }))} placeholder="e.g. Bengaluru, KA" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-surface-600 mb-1 block">Reporting To</label>
                  <input className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-navy-400" value={terms.reportingTo} onChange={e => setTerms(t => ({ ...t, reportingTo: e.target.value }))} placeholder="Manager name" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-surface-600 mb-1 block">Probation (days)</label>
                  <input type="number" className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-navy-400" value={terms.probationDays} onChange={e => setTerms(t => ({ ...t, probationDays: e.target.value }))} />
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Step 3: Review */}
        {step === 3 && (
          <motion.div key="step3" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}>
            <div className="ia-card p-5 space-y-4">
              <h2 className="text-sm font-bold text-navy-800 mb-2">Review offer details</h2>
              <div className="flex items-center gap-3 p-3 bg-surface-50 rounded-xl">
                <div className="w-10 h-10 rounded-full bg-navy-700 text-white font-bold flex items-center justify-center text-sm">
                  {candidateName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                </div>
                <div>
                  <div className="text-sm font-semibold text-navy-800">{candidateName}</div>
                  <div className="text-xs text-surface-500">{selectedApp?.candidate?.user?.email}</div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                {[
                  ['Template', selectedTemplate?.name],
                  ['Designation', terms.designation || selectedApp?.opportunity?.title],
                  ['Department', terms.department || '—'],
                  ['Date of Joining', terms.joiningDate || '—'],
                  ['Annual CTC', terms.ctc ? `₹ ${Number(terms.ctc).toLocaleString('en-IN')}` : '—'],
                  ['Work Mode', terms.workMode],
                  ['Location', terms.location || '—'],
                  ['Probation', `${terms.probationDays} days`],
                ].map(([label, value]) => (
                  <div key={label} className="flex flex-col gap-0.5 p-2.5 bg-surface-50 rounded-lg">
                    <span className="text-xs text-surface-400">{label}</span>
                    <span className="text-xs font-semibold text-navy-800">{value}</span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-surface-400 bg-amber-50 text-amber-700 p-3 rounded-lg">
                After creating, you'll be taken to the offer builder to review the full document before sending.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Navigation */}
      <div className="flex items-center justify-between mt-6">
        <button
          onClick={() => setStep(s => s - 1)}
          disabled={step === 0}
          className="flex items-center gap-2 text-sm text-surface-600 hover:text-navy-800 disabled:opacity-30 disabled:pointer-events-none transition-colors px-3 py-2 rounded-lg hover:bg-surface-100"
        >
          <ChevronLeft className="w-4 h-4" /> Back
        </button>
        {step < STEPS.length - 1 ? (
          <button
            onClick={() => setStep(s => s + 1)}
            disabled={!canNext}
            className="btn-primary flex items-center gap-2 text-sm px-5 py-2 disabled:opacity-40"
          >
            Continue <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={handleCreate}
            disabled={createMutation.isPending}
            className="btn-primary flex items-center gap-2 text-sm px-5 py-2"
          >
            {createMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
            Create Offer Draft
          </button>
        )}
      </div>
    </div>
  );
}
