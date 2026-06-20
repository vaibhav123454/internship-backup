'use client';

import { useRef, useState } from 'react';
import { Building2, MapPin, Globe, Users, Briefcase, Edit3, Save, Camera } from 'lucide-react';
import { hasMissingCompanyError, useMyCompany, useCreateCompany, useUpdateCompany } from '@/hooks/use-companies';
import { apiClient } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { resolveAssetUrl } from '@/lib/assets';

type CompanyDraft = Record<string, string>;

const INDUSTRY_OPTIONS = [
  'Information Technology',
  'Software Development',
  'Artificial Intelligence',
  'FinTech',
  'EdTech',
  'HealthTech',
  'E-commerce',
  'Marketing & Advertising',
  'Media & Entertainment',
  'Telecommunications',
  'Manufacturing',
  'Automobile',
  'Construction',
  'Logistics & Supply Chain',
  'Retail',
  'Real Estate',
  'Banking & Finance',
  'Insurance',
  'Consulting',
  'Human Resources',
  'Pharmaceuticals',
  'Biotechnology',
  'Food & Beverage',
  'Travel & Hospitality',
  'Energy & Utilities',
  'Agriculture',
  'Education',
  'Government',
  'Nonprofit',
  'Other',
];

const EMPTY_CREATE_FORM: CompanyDraft = {
  name: '',
  websiteUrl: '',
  about: '',
  industry: '',
  companySize: '',
  headquarters: '',
  foundedYear: '',
  logoUrl: '',
};

function getIndustryOptions(currentValue?: string) {
  const normalizedCurrentValue = currentValue?.trim();
  if (!normalizedCurrentValue) return INDUSTRY_OPTIONS;
  if (INDUSTRY_OPTIONS.includes(normalizedCurrentValue)) return INDUSTRY_OPTIONS;
  return [normalizedCurrentValue, ...INDUSTRY_OPTIONS];
}

function normalizeAssetUrl(url?: string | null) {
  const rawUrl = String(url ?? '').trim();
  if (!rawUrl) return '';

  const uploadsIndex = rawUrl.indexOf('/uploads/');
  if (uploadsIndex >= 0) {
    return rawUrl.slice(uploadsIndex);
  }

  return rawUrl;
}

export default function CompanyProfilePage() {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<CompanyDraft>({});
  const [createForm, setCreateForm] = useState<CompanyDraft>(EMPTY_CREATE_FORM);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const queryClient = useQueryClient();
  const { data: res, isLoading, isError, error } = useMyCompany();
  const company: any = (res as any)?.data ?? null;
  const createCompany = useCreateCompany();
  const updateCompany = useUpdateCompany(company?.slug);
  const createIndustryOptions = getIndustryOptions(createForm.industry);
  const editIndustryOptions = getIndustryOptions(draft.industry || company?.industry?.name);

  const noCompanyFound = isError && hasMissingCompanyError(error);

  const uploadLogo = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      return apiClient.upload('/upload/logo', formData);
    },
    onSuccess: (response: any) => {
      const nextLogoUrl = normalizeAssetUrl(response?.url ?? response?.data?.url ?? '');
      if (!nextLogoUrl) {
        toast.error('Logo uploaded but URL was missing');
        return;
      }

      if (noCompanyFound) {
        setCreateForm((prev) => ({ ...prev, logoUrl: nextLogoUrl }));
      } else {
        setDraft((prev) => ({ ...prev, logoUrl: nextLogoUrl }));
      }
      queryClient.invalidateQueries({ queryKey: ['companies', 'me'] });
      toast.success('Company logo uploaded');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message ?? 'Failed to upload logo');
    },
  });

  const startEdit = () => {
    setDraft({
      name: company?.name ?? '',
      about: company?.about ?? '',
      industry: company?.industry?.name ?? '',
      websiteUrl: company?.websiteUrl ?? '',
      headquarters: company?.headquarters ?? '',
      companySize: company?.companySize ?? '',
      foundedYear: String(company?.foundedYear ?? ''),
      logoUrl: normalizeAssetUrl(company?.logoUrl ?? ''),
    });
    setEditing(true);
  };

  const handleSave = (event?: React.FormEvent) => {
    event?.preventDefault();

    const foundedYearRaw = draft.foundedYear?.trim();
    const payload = {
      name: draft.name?.trim() || company?.name,
      about: draft.about?.trim() || null,
      industry: draft.industry?.trim() || null,
      websiteUrl: draft.websiteUrl?.trim() || null,
      headquarters: draft.headquarters?.trim() || null,
      companySize: draft.companySize?.trim() || null,
      foundedYear: foundedYearRaw ? Number(foundedYearRaw) : null,
      logoUrl: draft.logoUrl?.trim() || null,
    };

    updateCompany.mutate(payload, { onSuccess: () => setEditing(false) });
  };

  const handleLogoFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Logo must be under 5 MB');
      return;
    }

    await uploadLogo.mutateAsync(file);
  };

  const handleCreate = () => {
    const foundedYearRaw = createForm.foundedYear?.trim();
    createCompany.mutate({
      name: createForm.name?.trim() || '',
      websiteUrl: createForm.websiteUrl?.trim() || null,
      about: createForm.about?.trim() || null,
      industry: createForm.industry?.trim() || null,
      companySize: createForm.companySize?.trim() || null,
      headquarters: createForm.headquarters?.trim() || null,
      foundedYear: foundedYearRaw ? Number(foundedYearRaw) : null,
      logoUrl: createForm.logoUrl?.trim() || null,
    }, {
      onSuccess: () => setCreateForm(EMPTY_CREATE_FORM),
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 bg-surface-100 rounded w-1/4" />
        <div className="ia-card p-5 h-40 bg-surface-50" />
      </div>
    );
  }

  if (noCompanyFound) {
    return (
      <div className="max-w-3xl">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleLogoFileChange}
        />
        <div className="mb-6">
          <h1 className="text-xl font-bold text-navy-900">Create Company Profile</h1>
          <p className="text-sm text-surface-500 mt-0.5">
            New employer account detected. Add your company details to continue hiring.
          </p>
        </div>

        <div className="ia-card p-6 space-y-5">
          <div className="flex items-center gap-4">
            <div className="relative">
              {createForm.logoUrl ? (
                <img src={resolveAssetUrl(createForm.logoUrl)} alt="Company logo" className="w-20 h-20 rounded-2xl object-cover" />
              ) : (
                <div className="w-20 h-20 rounded-2xl bg-navy-700 text-white text-2xl font-bold flex items-center justify-center">
                  {(createForm.name || 'C').charAt(0)}
                </div>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadLogo.isPending}
                className="absolute -bottom-1 -right-1 w-7 h-7 bg-crimson-500 text-white rounded-full flex items-center justify-center disabled:opacity-60"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>
            <div>
              <p className="text-sm font-medium text-navy-800">Company Logo</p>
              <p className="text-xs text-surface-400 mt-1">
                {uploadLogo.isPending ? 'Uploading logo...' : 'Upload logo while creating company profile'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-sm font-medium text-navy-800 mb-1.5">Company Name</span>
              <input
                value={createForm.name}
                onChange={(e) => setCreateForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="Enter company name"
                className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-navy-400"
              />
            </label>

            <label className="block">
              <span className="block text-sm font-medium text-navy-800 mb-1.5">Website</span>
              <input
                value={createForm.websiteUrl}
                onChange={(e) => setCreateForm((prev) => ({ ...prev, websiteUrl: e.target.value }))}
                placeholder="https://company.com"
                className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-navy-400"
              />
            </label>
          </div>

          <label className="block">
            <span className="block text-sm font-medium text-navy-800 mb-1.5">Industry</span>
            <select
              value={createForm.industry}
              onChange={(e) => setCreateForm((prev) => ({ ...prev, industry: e.target.value }))}
              className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-navy-400"
            >
              <option value="">Select industry</option>
              {createIndustryOptions.map((industry) => (
                <option key={industry} value={industry}>
                  {industry}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-sm font-medium text-navy-800 mb-1.5">Company Size</span>
              <input
                value={createForm.companySize}
                onChange={(e) => setCreateForm((prev) => ({ ...prev, companySize: e.target.value }))}
                placeholder="e.g. 11-50"
                className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-navy-400"
              />
            </label>

            <label className="block">
              <span className="block text-sm font-medium text-navy-800 mb-1.5">Founded Year</span>
              <input
                value={createForm.foundedYear}
                onChange={(e) => setCreateForm((prev) => ({ ...prev, foundedYear: e.target.value }))}
                type="number"
                placeholder="e.g. 2020"
                className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-navy-400"
              />
            </label>
          </div>

          <label className="block">
            <span className="block text-sm font-medium text-navy-800 mb-1.5">Headquarters</span>
            <input
              value={createForm.headquarters}
              onChange={(e) => setCreateForm((prev) => ({ ...prev, headquarters: e.target.value }))}
              placeholder="e.g. Bengaluru, Karnataka"
              className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-navy-400"
            />
          </label>

          <label className="block">
            <span className="block text-sm font-medium text-navy-800 mb-1.5">About Company</span>
            <textarea
              rows={5}
              value={createForm.about}
              onChange={(e) => setCreateForm((prev) => ({ ...prev, about: e.target.value }))}
              placeholder="Write a short introduction about your company"
              className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-navy-400 resize-none"
            />
          </label>

          <div className="flex justify-end">
            <button
              onClick={handleCreate}
              disabled={createCompany.isPending || !createForm.name.trim()}
              className="btn-primary flex items-center gap-2 text-sm"
            >
              <Building2 className="w-4 h-4" />
              {createCompany.isPending ? 'Creating...' : 'Create Company'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!company) {
    return (
      <div className="text-center py-16 text-surface-400 text-sm">
        Failed to load company profile. Please try again.
      </div>
    );
  }

  const fields: { key: string; label: string; editable?: boolean }[] = [
    { key: 'name', label: 'Company Name', editable: true },
    { key: 'industry', label: 'Industry', editable: true },
    { key: 'companySize', label: 'Company Size', editable: true },
    { key: 'foundedYear', label: 'Founded Year', editable: true },
    { key: 'headquarters', label: 'Headquarters', editable: true },
    { key: 'websiteUrl', label: 'Website', editable: true },
  ];

  const displayValue = (key: string): string => {
    if (key === 'industry') return (editing ? draft.industry : company.industry?.name) ?? '-';
    return (editing ? draft[key] : company[key]) || '-';
  };

  const currentLogoUrl = resolveAssetUrl(editing ? draft.logoUrl || company.logoUrl : company.logoUrl);

  return (
    <form onSubmit={handleSave}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleLogoFileChange}
      />
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-navy-900">Company Profile</h1>
          <p className="text-sm text-surface-500 mt-0.5">Manage your company's public profile on Interview Axis</p>
        </div>
        {editing ? (
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setEditing(false)} className="btn-secondary flex items-center gap-2 text-sm">Cancel</button>
            <button type="submit" disabled={updateCompany.isPending} className="btn-primary flex items-center gap-2 text-sm">
              <Save className="w-4 h-4" /> {updateCompany.isPending ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        ) : (
          <button type="button" onClick={startEdit} className="btn-secondary flex items-center gap-2 text-sm">
            <Edit3 className="w-4 h-4" /> Edit Profile
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="space-y-4">
          <div className="ia-card p-5 text-center">
            <div className="relative inline-block mb-3">
              {currentLogoUrl ? (
                <img src={currentLogoUrl} alt={company.name} className="w-20 h-20 rounded-2xl mx-auto object-cover" />
              ) : (
                <div className="w-20 h-20 rounded-2xl bg-navy-700 text-white text-2xl font-bold flex items-center justify-center mx-auto">
                  {(company.name || 'C').charAt(0)}
                </div>
              )}
              {editing && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadLogo.isPending}
                  className="absolute -bottom-1 -right-1 w-7 h-7 bg-crimson-500 text-white rounded-full flex items-center justify-center disabled:opacity-60"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            {editing && (
              <p className="mb-2 text-xs text-surface-400">
                {uploadLogo.isPending ? 'Uploading logo...' : 'Click the camera icon to upload logo'}
              </p>
            )}
            <h2 className="text-base font-bold text-navy-900">{company.name}</h2>
            <p className="text-sm text-surface-500">{company.industry?.name ?? ''}{company.headquarters ? ` · ${company.headquarters}` : ''}</p>
            {company.verificationStatus === 'VERIFIED' && (
              <div className="flex items-center justify-center gap-1 mt-2">
                <span className="text-xs bg-green-50 text-green-700 font-semibold px-2.5 py-0.5 rounded-full">Verified</span>
              </div>
            )}
          </div>

          <div className="ia-card p-4">
            <h3 className="text-sm font-bold text-navy-800 mb-3">Quick Stats</h3>
            <div className="space-y-2.5">
              {[
                { icon: Users, label: 'Employees', value: company.companySize ?? '-' },
                { icon: Briefcase, label: 'Active Jobs', value: company._count?.opportunities?.toString() ?? '-' },
                { icon: MapPin, label: 'Headquarters', value: company.headquarters ?? '-' },
                { icon: Globe, label: 'Website', value: (company.websiteUrl ?? '').replace(/^https?:\/\//, '') || '-' },
              ].map((s) => (
                <div key={s.label} className="flex items-center gap-3 text-sm">
                  <s.icon className="w-4 h-4 text-surface-400 shrink-0" />
                  <span className="text-surface-500 flex-1">{s.label}</span>
                  <span className="font-medium text-navy-800 truncate max-w-[120px]">{s.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="xl:col-span-2 space-y-4">
          <div className="ia-card p-5">
            <h3 className="section-title text-base mb-4">Company Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {fields.map((f) => (
                <div key={f.key}>
                  <label className="block text-xs font-semibold text-surface-500 uppercase tracking-wide mb-1.5">{f.label}</label>
                  {editing && f.editable ? (
                    f.key === 'industry' ? (
                      <select
                        value={draft.industry ?? ''}
                        onChange={(e) => setDraft((p) => ({ ...p, industry: e.target.value }))}
                        className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-navy-400 transition-colors"
                      >
                        <option value="">Select industry</option>
                        {editIndustryOptions.map((industry) => (
                          <option key={industry} value={industry}>
                            {industry}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        value={draft[f.key] ?? ''}
                        onChange={(e) => setDraft((p) => ({ ...p, [f.key]: e.target.value }))}
                        type={f.key === 'foundedYear' ? 'number' : 'text'}
                        className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-navy-400 transition-colors"
                      />
                    )
                  ) : (
                    <p className="text-sm font-medium text-navy-800">{displayValue(f.key)}</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="ia-card p-5">
            <h3 className="section-title text-base mb-3">About Company</h3>
            {editing ? (
              <textarea
                value={draft.about ?? ''}
                onChange={(e) => setDraft((p) => ({ ...p, about: e.target.value }))}
                rows={5}
                className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-navy-400 transition-colors resize-none"
              />
            ) : (
              <p className="text-sm text-surface-600 leading-relaxed">{company.about || 'No description added yet.'}</p>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}
