'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, BriefcaseBusiness, Building2, CheckCircle2, Loader2, Plus, X } from 'lucide-react';
import Link from 'next/link';
import { useCreateOpportunity } from '@/hooks/use-opportunities';
import { hasMissingCompanyError, useMyCompany } from '@/hooks/use-companies';

const SKILL_SUGGESTIONS = ['React', 'Node.js', 'Python', 'Java', 'SQL', 'AWS', 'Docker', 'TypeScript', 'Machine Learning', 'Figma'];
const POSTING_DATE_ERROR = 'The job posting date must be at least 7 days from today. Please select a valid future date.';
const DURATION_SUGGESTIONS = ['Permanent', '1 month', '3 months', '6 months', '12 months', '24 months'];

const JOB_TYPE_OPTIONS = [
  { value: 'INTERNSHIP', label: 'Internship' },
  { value: 'FRESHER_JOB', label: 'Fresher' },
  { value: 'FULL_TIME', label: 'Intermediate' },
  { value: 'PART_TIME', label: 'Experienced' },
] as const;

function normalizeCompensationInput(value: string) {
  return value.replace(/[^\d.,\-–—/ a-zA-Z₹$€]/g, '').trim();
}

function getMinimumDeadlineDate() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + 7);
  return date.toISOString().slice(0, 10);
}

function normalizeSkillKey(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitSkillInput(value: string) {
  return value
    .split(/[\n,]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export default function PostJobPage() {
  const router = useRouter();
  const createOpportunity = useCreateOpportunity();
  const { isLoading: isCompanyLoading, isError: isCompanyError, error: companyError } = useMyCompany();
  const [submitted, setSubmitted] = useState(false);
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState('');
  const [deadlineError, setDeadlineError] = useState('');
  const minimumDeadlineDate = getMinimumDeadlineDate();

  const [form, setForm] = useState({
    title: '',
    type: 'INTERNSHIP',
    location: '',
    mode: 'HYBRID',
    stipend: '',
    duration: '',
    experience: '',
    openings: '1',
    deadline: '',
    description: '',
    requirements: '',
    benefits: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    const nextValue = name === 'stipend' ? normalizeCompensationInput(value) : value;
    setForm((prev) => ({ ...prev, [name]: nextValue }));

    if (name === 'deadline') {
      setDeadlineError(nextValue && nextValue < minimumDeadlineDate ? POSTING_DATE_ERROR : '');
    }
  };

  const addSkill = (skill: string) => {
    const incomingSkills = splitSkillInput(skill);
    if (incomingSkills.length === 0) {
      setSkillInput('');
      return;
    }

    setSkills((prev) => {
      const existingKeys = new Set(prev.map((item) => normalizeSkillKey(item)));
      const nextSkills = [...prev];

      incomingSkills.forEach((item) => {
        const normalizedItem = normalizeSkillKey(item);
        if (!normalizedItem || existingKeys.has(normalizedItem)) return;
        existingKeys.add(normalizedItem);
        nextSkills.push(item);
      });

      return nextSkills;
    });

    setSkillInput('');
  };

  const removeSkill = (skill: string) => setSkills((prev) => prev.filter((item) => item !== skill));
  const noCompanyFound = isCompanyError && hasMissingCompanyError(companyError);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.title || !form.deadline || !form.description) return;
    if (form.deadline < minimumDeadlineDate) {
      setDeadlineError(POSTING_DATE_ERROR);
      return;
    }

    setDeadlineError('');
    createOpportunity.mutate(
      {
        title: form.title,
        type: form.type,
        location: form.location || undefined,
        workMode: form.mode,
        stipendAmount: form.stipend || undefined,
        duration: form.duration || undefined,
        experienceMin: form.experience ? Number(form.experience) : undefined,
        openings: parseInt(form.openings, 10) || 1,
        applicationDeadline: form.deadline,
        description: form.description,
        requirements: form.requirements || undefined,
        benefits: form.benefits || undefined,
        skills,
      },
      {
        onSuccess: () => {
          setSubmitted(true);
          setTimeout(() => router.push('/employer/jobs'), 2000);
        },
      },
    );
  };

  if (isCompanyLoading) {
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
          Before posting a job, please add your company on the employer company page. Once that is done, this form will work normally.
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

  if (submitted) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
          <CheckCircle2 className="h-8 w-8 text-green-600" />
        </motion.div>
        <h2 className="text-xl font-bold text-navy-900">Job Posted Successfully!</h2>
        <p className="text-sm text-surface-500">Your listing is now live. Redirecting...</p>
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
          <h1 className="text-xl font-bold text-navy-900">Post a New Role</h1>
          <p className="mt-0.5 text-sm text-surface-500">Fill in the details to reach 1.2M+ candidates</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
        <div className="ia-card space-y-4 p-6">
          <h2 className="section-title flex items-center gap-2 text-base">
            <BriefcaseBusiness className="h-4 w-4" />
            Basic Information
          </h2>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-surface-700">Job Title *</label>
            <input
              name="title"
              value={form.title}
              onChange={handleChange}
              required
              placeholder="e.g. Software Engineering Intern"
              className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-surface-700">Job Type</label>
              <select
                name="type"
                value={form.type}
                onChange={handleChange}
                className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-navy-400"
              >
                {JOB_TYPE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-surface-700">Work Mode</label>
              <select
                name="mode"
                value={form.mode}
                onChange={handleChange}
                className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-navy-400"
              >
                <option value="HYBRID">Hybrid</option>
                <option value="REMOTE">Remote</option>
                <option value="ONSITE">On-site</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-surface-700">Location</label>
              <input
                name="location"
                value={form.location}
                onChange={handleChange}
                placeholder="e.g. Bengaluru, Karnataka"
                className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-surface-700">Stipend / Salary</label>
              <input
                name="stipend"
                value={form.stipend}
                onChange={handleChange}
                placeholder="e.g. ₹15,000 - ₹25,000/month"
                className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-surface-700">Duration</label>
              <input
                list="duration-options"
                name="duration"
                value={form.duration}
                onChange={handleChange}
                placeholder="Select or type duration"
                className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400"
              />
              <datalist id="duration-options">
                {DURATION_SUGGESTIONS.map((option) => (
                  <option key={option} value={option} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-surface-700">Experience</label>
              <input
                name="experience"
                type="number"
                min="0"
                step="1"
                value={form.experience}
                onChange={handleChange}
                placeholder="e.g. 0, 1, 2"
                className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-surface-700">No. of Openings</label>
              <input
                name="openings"
                type="number"
                min="1"
                value={form.openings}
                onChange={handleChange}
                className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-surface-700">Application Deadline *</label>
              <input
                name="deadline"
                type="date"
                value={form.deadline}
                onChange={handleChange}
                required
                min={minimumDeadlineDate}
                className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400"
              />
            </div>
          </div>
          {deadlineError && <p className="-mt-1 text-sm font-medium text-red-600">{deadlineError}</p>}
        </div>

        <div className="ia-card space-y-4 p-6">
          <h2 className="section-title text-base">Required Skills</h2>
          <div className="flex min-h-[36px] flex-wrap gap-2">
            {skills.map((skill) => (
              <span key={skill} className="flex items-center gap-1.5 rounded-full border border-navy-200 bg-navy-50 px-2.5 py-1 text-sm text-navy-700">
                {skill}
                <button type="button" onClick={() => removeSkill(skill)} className="transition-colors hover:text-red-500">
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <input
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSkill(skillInput);
                }
              }}
              placeholder="Type a skill and press Enter"
              className="flex-1 rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400"
            />
            <button type="button" onClick={() => addSkill(skillInput)} className="btn-secondary flex items-center gap-1 text-sm">
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {SKILL_SUGGESTIONS.filter((skill) => !skills.includes(skill)).map((skill) => (
              <button
                key={skill}
                type="button"
                onClick={() => addSkill(skill)}
                className="rounded-full bg-surface-100 px-2.5 py-1 text-xs text-surface-600 transition-colors hover:bg-surface-200"
              >
                + {skill}
              </button>
            ))}
          </div>
        </div>

        <div className="ia-card space-y-4 p-6">
          <h2 className="section-title text-base">Job Details</h2>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-surface-700">About the Role *</label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              required
              rows={8}
              placeholder="Describe the role, responsibilities, and what the candidate will work on..."
              className="h-40 w-full overflow-y-auto rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400 resize-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-surface-700">Requirements & Qualifications</label>
            <textarea
              name="requirements"
              value={form.requirements}
              onChange={handleChange}
              rows={8}
              placeholder="e.g. B.Tech CS/IT, 7+ CGPA, experience with React..."
              className="h-40 w-full overflow-y-auto rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400 resize-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-surface-700">What We Offer</label>
            <textarea
              name="benefits"
              value={form.benefits}
              onChange={handleChange}
              rows={8}
              placeholder="Mention benefits, perks, growth opportunities, and support offered..."
              className="h-40 w-full overflow-y-auto rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400 resize-none"
            />
          </div>
        </div>

        <div className="flex items-center gap-3 pb-6">
          <button type="submit" disabled={createOpportunity.isPending} className="btn-primary flex items-center gap-2 px-6 text-sm">
            {createOpportunity.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Publishing...
              </>
            ) : (
              <>Post Job</>
            )}
          </button>
          <Link href="/employer/jobs" className="btn-secondary text-sm">
            Cancel
          </Link>
        </div>
      </form>
    </>
  );
}
