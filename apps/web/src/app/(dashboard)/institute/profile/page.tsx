'use client';

import { useEffect, useState } from 'react';
import { Check, Edit2, Loader2, MapPin, X } from 'lucide-react';
import { apiClient } from '@/lib/api';

type InstituteProfileData = {
  name: string;
  shortName: string;
  type: string;
  established: string;
  naac: string;
  nirf: string;
  affiliation: string;
  address: string;
  city: string;
  state: string;
  phone: string;
  email: string;
  website: string;
  tpoName: string;
  tpoEmail: string;
  tpoPhone: string;
  totalStudents: string;
  departments: string;
  about: string;
};

const EMPTY_PROFILE: InstituteProfileData = {
  name: '',
  shortName: '',
  type: '',
  established: '',
  naac: '',
  nirf: '',
  affiliation: '',
  address: '',
  city: '',
  state: '',
  phone: '',
  email: '',
  website: '',
  tpoName: '',
  tpoEmail: '',
  tpoPhone: '',
  totalStudents: '',
  departments: '',
  about: '',
};

function text(value: unknown) {
  return String(value ?? '').trim();
}

function display(value: string) {
  return value.trim() || '-';
}

export default function InstituteProfilePage() {
  const [profile, setProfile] = useState<InstituteProfileData>(EMPTY_PROFILE);
  const [draft, setDraft] = useState<InstituteProfileData>(EMPTY_PROFILE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');

    try {
      const response: any = await apiClient.get('/institutes/me');
      const institute = response?.data ?? response ?? {};
      const metadata = institute?.metadata && typeof institute.metadata === 'object' ? institute.metadata : {};
      const address = [institute?.addressLine1, institute?.addressLine2].filter(Boolean).join(', ');

      const nextProfile = {
        name: text(institute?.name),
        shortName: text(institute?.shortName),
        type: text(institute?.instituteType),
        established: text(institute?.establishedYear),
        naac: text(institute?.naacGrade),
        nirf: text(metadata?.nirfRank),
        affiliation: text(institute?.affiliatedTo),
        address: text(address),
        city: text(institute?.city),
        state: text(institute?.state),
        phone: text(institute?.contactPhone),
        email: text(institute?.contactEmail),
        website: text(institute?.websiteUrl),
        tpoName: text(metadata?.tpoName),
        tpoEmail: text(metadata?.tpoEmail ?? institute?.contactEmail),
        tpoPhone: text(metadata?.tpoPhone ?? institute?.contactPhone),
        totalStudents: text(institute?.totalStudents),
        departments: text(metadata?.departmentCount),
        about: text(institute?.description),
      };

      setProfile(nextProfile);
      setDraft(nextProfile);
    } catch (err: any) {
      setProfile(EMPTY_PROFILE);
      setDraft(EMPTY_PROFILE);
      setError(err?.response?.data?.message ?? 'Unable to load institute profile right now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const setField = (field: keyof InstituteProfileData, value: string) => {
    setDraft((current) => ({ ...current, [field]: value }));
  };

  const handleCancel = () => {
    setDraft(profile);
    setEditing(false);
    setMessage('');
    setError('');
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setMessage('');

    try {
      await apiClient.patch('/institutes/me', {
        name: draft.name,
        shortName: draft.shortName,
        type: draft.type,
        established: draft.established,
        naac: draft.naac,
        nirfRank: draft.nirf,
        affiliation: draft.affiliation,
        address: draft.address,
        city: draft.city,
        state: draft.state,
        phone: draft.phone,
        email: draft.email,
        website: draft.website,
        tpoName: draft.tpoName,
        tpoEmail: draft.tpoEmail,
        tpoPhone: draft.tpoPhone,
        totalStudents: draft.totalStudents,
        departmentCount: draft.departments,
        about: draft.about,
      });

      setEditing(false);
      setMessage('Institute profile updated successfully.');
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Unable to save institute profile right now.');
    } finally {
      setSaving(false);
    }
  };

  const Field = ({
    label,
    field,
    type = 'text',
    fullWidth = false,
  }: {
    label: string;
    field: keyof InstituteProfileData;
    type?: string;
    fullWidth?: boolean;
  }) => (
    <div className={fullWidth ? 'col-span-2' : ''}>
      <label className="mb-1 block text-xs font-medium text-surface-500">{label}</label>
      {editing ? (
        <input
          type={type}
          className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400"
          value={draft[field]}
          onChange={(event) => setField(field, event.target.value)}
        />
      ) : (
        <p className="text-sm font-medium text-navy-800">{display(profile[field])}</p>
      )}
    </div>
  );

  if (loading) {
    return (
      <div className="flex min-h-[320px] items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-surface-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading institute profile...
        </div>
      </div>
    );
  }

  if (error && !editing && !profile.name) {
    return (
      <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
        {error}
      </div>
    );
  }

  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-navy-900">Institute Profile</h1>
          <p className="mt-0.5 text-sm text-surface-500">Each TPO login now loads and edits its own live institute record</p>
        </div>
        {editing ? (
          <div className="flex items-center gap-2">
            <button onClick={handleCancel} className="btn-secondary flex items-center gap-2 text-sm" disabled={saving}>
              <X className="h-4 w-4" />
              Cancel
            </button>
            <button onClick={handleSave} className="btn-primary flex items-center gap-2 text-sm" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              Save Changes
            </button>
          </div>
        ) : (
          <button onClick={() => setEditing(true)} className="btn-secondary flex items-center gap-2 text-sm">
            <Edit2 className="h-4 w-4" />
            Edit Profile
          </button>
        )}
      </div>

      {message ? (
        <div className="mb-4 rounded-2xl border border-green-100 bg-green-50 p-4 text-sm text-green-700">
          {message}
        </div>
      ) : null}

      {error && profile.name ? (
        <div className="mb-4 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <div className="max-w-2xl space-y-5">
        <div className="ia-card p-5">
          <div className="mb-5 flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-navy-800 text-xl font-bold text-white">
              {(display(profile.shortName) === '-'
                ? 'IN'
                : display(profile.shortName)
                    .split(' ')
                    .map((word) => word[0])
                    .join('')
                    .slice(0, 2))}
            </div>
            <div>
              <div className="text-lg font-bold text-navy-900">{display(profile.name)}</div>
              <div className="text-sm text-surface-500">
                {display(profile.shortName)} · Est. {display(profile.established)}
              </div>
              <div className="mt-1 flex items-center gap-2">
                <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">
                  NAAC {display(profile.naac)}
                </span>
                <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                  NIRF #{display(profile.nirf)}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Institute Name" field="name" />
            <Field label="Short Name / Abbreviation" field="shortName" />
            <Field label="Type" field="type" />
            <Field label="Established" field="established" />
            <Field label="NAAC Grade" field="naac" />
            <Field label="NIRF Rank" field="nirf" />
            <Field label="Affiliation" field="affiliation" fullWidth />
            <Field label="Total Students" field="totalStudents" />
            <Field label="No. of Departments" field="departments" />
          </div>
        </div>

        <div className="ia-card p-5">
          <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-navy-800">
            <MapPin className="h-4 w-4" />
            Location & Contact
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Address" field="address" fullWidth />
            <Field label="City" field="city" />
            <Field label="State" field="state" />
            <Field label="Phone" field="phone" />
            <Field label="Email" field="email" type="email" />
            <Field label="Website" field="website" fullWidth />
          </div>
        </div>

        <div className="ia-card p-5">
          <h3 className="mb-4 text-sm font-bold text-navy-800">TPO Details</h3>
          <div className="grid grid-cols-2 gap-4">
            <Field label="TPO Name" field="tpoName" fullWidth />
            <Field label="TPO Email" field="tpoEmail" type="email" />
            <Field label="TPO Phone" field="tpoPhone" />
          </div>
        </div>

        <div className="ia-card p-5">
          <h3 className="mb-3 text-sm font-bold text-navy-800">About</h3>
          {editing ? (
            <textarea
              rows={5}
              className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400"
              value={draft.about}
              onChange={(event) => setField('about', event.target.value)}
            />
          ) : (
            <p className="text-sm leading-relaxed text-surface-700">{display(profile.about)}</p>
          )}
        </div>
      </div>
    </>
  );
}
