'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, BriefcaseBusiness, Building2, CheckCircle2, Loader2, Plus, Save, X } from 'lucide-react';
import Link from 'next/link';
import { hasMissingCompanyError, useMyCompany } from '@/hooks/use-companies';
import { useOpportunity, useUpdateOpportunity } from '@/hooks/use-opportunities';
import { getOpportunityEditLockReason, isOpportunityEditLocked } from '@/lib/opportunity-edit-window';

const SKILL_SUGGESTIONS = ['React', 'Node.js', 'Python', 'Java', 'SQL', 'AWS', 'Docker', 'TypeScript', 'Machine Learning', 'Figma'];
const POSTING_DATE_ERROR = 'The job posting date must be at least 7 days from today. Please select a valid future date.';

function getMinimumDeadlineDate() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + 7);
  return date.toISOString().slice(0, 10);
}

export default function EditEmployerJobPage({ params }: { params: { slug: string } }) {
  const router = useRouter();
  const slug = decodeURIComponent(params.slug);
  const updateOpportunity = useUpdateOpportunity();
  const { data: opportunityResponse, isLoading: isOpportunityLoading, isError: isOpportunityError } = useOpportunity(slug);
  const { isLoading: isCompanyLoading, isError: isCompanyError, error: companyError } = useMyCompany();
  const [submitted, setSubmitted] = useState(false);
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState('');
  const [deadlineError, setDeadlineError] = useState('');
  const [currentTimeMs, setCurrentTimeMs] = useState(() => Date.now());
  const minimumDeadlineDate = getMinimumDeadlineDate();
  const opportunity = useMemo(
    () => (opportunityResponse as any)?.data ?? opportunityResponse ?? null,
    [opportunityResponse],
  );
  const isEditLocked = isOpportunityEditLocked(opportunity, currentTimeMs);
  const editLockReason = getOpportunityEditLockReason(opportunity, currentTimeMs);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setCurrentTimeMs(Date.now());
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, []);

  const [form, setForm] = useState({
    title: '',
    type: 'INTERNSHIP',
    location: '',
    mode: 'HYBRID',
    stipend: '',
    duration: '',
    openings: '1',
    deadline: '',
    description: '',
    requirements: '',
  });

  useEffect(() => {
    if (!opportunity) return;

    const primaryLocation =
      Array.isArray(opportunity.locations) && opportunity.locations[0]
        ? (
            typeof opportunity.locations[0] === 'string'
              ? opportunity.locations[0]
              : opportunity.locations[0]?.city ?? opportunity.locations[0]?.label ?? ''
          )
        : opportunity.location ?? '';

    setForm({
      title: opportunity.title ?? '',
      type: opportunity.type ?? 'INTERNSHIP',
      location: primaryLocation,
      mode: opportunity.workMode ?? 'HYBRID',
      stipend: opportunity.stipendAmount ? String(opportunity.stipendAmount) : opportunity.stipend ?? '',
      duration: opportunity.duration ?? '',
      openings: String(opportunity.openings ?? 1),
      deadline: opportunity.applicationDeadline ? new Date(opportunity.applicationDeadline).toISOString().slice(0, 10) : '',
      description: opportunity.description ?? '',
      requirements: opportunity.requirements ?? '',
    });
    setSkills(
      Array.isArray(opportunity.skills)
        ? opportunity.skills.map((skill: any) => skill?.skill?.name ?? skill?.name ?? skill).filter(Boolean)
        : []
    );
  }, [opportunity]);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (name === 'deadline') {
      setDeadlineError(value && value < minimumDeadlineDate ? POSTING_DATE_ERROR : '');
    }
  };

  const addSkill = (skill: string) => {
    const normalized = skill.trim();
    if (normalized && !skills.includes(normalized)) {
      setSkills((prev) => [...prev, normalized]);
    }
    setSkillInput('');
  };

  const removeSkill = (skill: string) => setSkills((prev) => prev.filter((value) => value !== skill));
  const noCompanyFound = isCompanyError && hasMissingCompanyError(companyError);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!opportunity?.id) return;
    if (isEditLocked) {
      setDeadlineError('');
      return;
    }
    if (form.deadline < minimumDeadlineDate) {
      setDeadlineError(POSTING_DATE_ERROR);
      return;
    }

    setDeadlineError('');

    updateOpportunity.mutate(
      {
        id: opportunity.id,
        title: form.title,
        type: form.type,
        location: form.location || undefined,
        workMode: form.mode,
        stipendAmount: form.stipend?.trim() || undefined,
        duration: form.duration || undefined,
        openings: parseInt(form.openings, 10) || 1,
        applicationDeadline: form.deadline,
        description: form.description,
        requirements: form.requirements || undefined,
        skills,
      },
      {
        onSuccess: () => {
          setSubmitted(true);
          setTimeout(() => router.push('/employer/jobs'), 1500);
        },
      },
    );
  };

  if (isCompanyLoading || isOpportunityLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-surface-400" />
      </div>
    );
  }

  if (noCompanyFound) {
    return (
      <div className="ia-card max-w-2xl p-8">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-50 text-navy-700">
          <Building2 className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-navy-900">Company profile required</h1>
        <p className="mt-2 text-sm text-surface-500">
          Before editing jobs, please complete your company profile.
        </p>
        <div className="mt-6 flex items-center gap-3">
          <Link href="/employer/company" className="btn-primary inline-flex items-center gap-2 text-sm">
            <Building2 className="h-4 w-4" />
            Add Company
          </Link>
          <Link href="/employer/jobs" className="btn-secondary text-sm">
            Back to Jobs
          </Link>
        </div>
      </div>
    );
  }

  if (isOpportunityError || !opportunity) {
    return (
      <div className="ia-card max-w-2xl p-8">
        <h1 className="text-xl font-bold text-navy-900">Unable to load this job</h1>
        <p className="mt-2 text-sm text-surface-500">
          This job could not be found or you may not have permission to edit it.
        </p>
        <div className="mt-6">
          <Link href="/employer/jobs" className="btn-secondary text-sm">
            Back to Jobs
          </Link>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
          <CheckCircle2 className="h-8 w-8 text-green-600" />
        </motion.div>
        <h2 className="text-xl font-bold text-navy-900">Job Updated Successfully!</h2>
        <p className="text-sm text-surface-500">Redirecting to your jobs list...</p>
      </div>
    );
  }

  return (
    <>
      <div className="mb-6 flex items-center gap-3">
        <Link href="/employer/jobs" className="rounded-lg p-2 transition-colors hover:bg-surface-100">
          <ArrowLeft className="h-4 w-4 text-surface-500" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-navy-900">Edit Job</h1>
          <p className="mt-0.5 text-sm text-surface-500">Update role details and keep your listing fresh</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
        {isEditLocked && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
            {editLockReason}
          </div>
        )}
        <div className="ia-card space-y-4 p-6">
          <h2 className="section-title flex items-center gap-2 text-base"><BriefcaseBusiness className="h-4 w-4" /> Basic Information</h2>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-surface-700">Job Title *</label>
            <input name="title" value={form.title} onChange={handleChange} required className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-surface-700">Job Type</label>
              <select name="type" value={form.type} onChange={handleChange} className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-navy-400">
                <option value="INTERNSHIP">Internship</option>
                <option value="FRESHER_JOB">Fresher Job</option>
                <option value="PPO">PPO</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-surface-700">Work Mode</label>
              <select name="mode" value={form.mode} onChange={handleChange} className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-navy-400">
                <option value="HYBRID">Hybrid</option>
                <option value="REMOTE">Remote</option>
                <option value="ONSITE">On-site</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <input name="location" value={form.location} onChange={handleChange} placeholder="Location" className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400" />
            <input name="stipend" value={form.stipend} onChange={handleChange} placeholder="Stipend / Salary" className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <input name="duration" value={form.duration} onChange={handleChange} placeholder="Duration" className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400" />
            <input name="openings" type="number" min="1" value={form.openings} onChange={handleChange} className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400" />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-surface-700">Application Deadline *</label>
            <input name="deadline" type="date" value={form.deadline} onChange={handleChange} required min={minimumDeadlineDate} className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400" />
            {deadlineError && (
              <p className="mt-2 text-sm font-medium text-red-600">{deadlineError}</p>
            )}
          </div>
        </div>

        <div className="ia-card space-y-4 p-6">
          <h2 className="section-title text-base">Required Skills</h2>
          <div className="flex min-h-[36px] flex-wrap gap-2">
            {skills.map((skill) => (
              <span key={skill} className="flex items-center gap-1.5 rounded-full border border-navy-200 bg-navy-50 px-2.5 py-1 text-sm text-navy-700">
                {skill}
                <button type="button" onClick={() => removeSkill(skill)} className="transition-colors hover:text-red-500"><X className="h-3 w-3" /></button>
              </span>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <input
              value={skillInput}
              onChange={(event) => setSkillInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  addSkill(skillInput);
                }
              }}
              placeholder="Type a skill and press Enter"
              className="flex-1 rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400"
            />
            <button type="button" onClick={() => addSkill(skillInput)} className="btn-secondary flex items-center gap-1 text-sm">
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {SKILL_SUGGESTIONS.filter((skill) => !skills.includes(skill)).map((skill) => (
              <button key={skill} type="button" onClick={() => addSkill(skill)} className="rounded-full bg-surface-100 px-2.5 py-1 text-xs text-surface-600 transition-colors hover:bg-surface-200">
                + {skill}
              </button>
            ))}
          </div>
        </div>

        <div className="ia-card space-y-4 p-6">
          <h2 className="section-title text-base">Job Details</h2>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-surface-700">Job Description *</label>
            <textarea name="description" value={form.description} onChange={handleChange} rows={12} required className="w-full resize-y rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400" />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-surface-700">Requirements & Qualifications</label>
            <textarea name="requirements" value={form.requirements} onChange={handleChange} rows={10} className="w-full resize-y rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400" />
          </div>
        </div>

        <div className="flex items-center gap-3 pb-6">
          <button type="submit" disabled={updateOpportunity.isPending || isEditLocked} className="btn-primary flex items-center gap-2 px-6 text-sm disabled:cursor-not-allowed disabled:opacity-60">
            {updateOpportunity.isPending ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving...</> : <><Save className="h-4 w-4" /> Save Changes</>}
          </button>
          <Link href="/employer/jobs" className="btn-secondary text-sm">Cancel</Link>
        </div>
      </form>
    </>
  );
}
