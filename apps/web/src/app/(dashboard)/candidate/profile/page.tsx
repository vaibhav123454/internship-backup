'use client';

import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { Save, Loader2, User, Briefcase, GraduationCap, Plus, Trash2 } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, extractApiErrorMessage, extractApiMessage } from '@/lib/api';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';
import { PhoneInput } from '@/components/shared/phone-input';

const DEGREE_OPTIONS = [
  'High School',
  'Diploma',
  'Bachelor of Technology (B.Tech)',
  'Bachelor of Engineering (B.E.)',
  'Bachelor of Science (B.Sc)',
  'Bachelor of Commerce (B.Com)',
  'Bachelor of Arts (B.A.)',
  'Master of Technology (M.Tech)',
  'Master of Science (M.Sc)',
  'Master of Business Administration (MBA)',
  'Master of Computer Applications (MCA)',
  'Other',
];

const FIELD_OF_STUDY_OPTIONS = [
  'Computer Science',
  'Information Technology',
  'Electronics and Communication',
  'Mechanical Engineering',
  'Civil Engineering',
  'Electrical Engineering',
  'Data Science',
  'Artificial Intelligence',
  'Business Administration',
  'Commerce',
  'Arts and Humanities',
  'Other',
];

const GRADE_TYPE_OPTIONS = ['CGPA', 'Percentage', 'GPA', 'Division'];

const EMPLOYMENT_TYPE_OPTIONS = [
  { value: 'FULL_TIME', label: 'Full Time' },
  { value: 'PART_TIME', label: 'Part Time' },
  { value: 'INTERNSHIP', label: 'Internship' },
  { value: 'CONTRACT', label: 'Contract' },
  { value: 'FREELANCE', label: 'Freelance' },
];

const WORK_MODE_OPTIONS = [
  { value: 'ONSITE', label: 'Onsite' },
  { value: 'REMOTE', label: 'Remote' },
  { value: 'HYBRID', label: 'Hybrid' },
];

const INDIA_STATE_CITY_MAP: Record<string, string[]> = {
  'Andhra Pradesh': ['Visakhapatnam', 'Vijayawada', 'Guntur', 'Nellore', 'Kurnool', 'Tirupati'],
  'Arunachal Pradesh': ['Itanagar', 'Naharlagun', 'Pasighat', 'Tawang'],
  Assam: ['Guwahati', 'Silchar', 'Dibrugarh', 'Jorhat', 'Tezpur'],
  Bihar: ['Patna', 'Gaya', 'Muzaffarpur', 'Bhagalpur', 'Darbhanga'],
  Chhattisgarh: ['Raipur', 'Bhilai', 'Bilaspur', 'Korba', 'Durg'],
  Goa: ['Panaji', 'Margao', 'Vasco da Gama', 'Mapusa'],
  Gujarat: ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Gandhinagar', 'Bhavnagar'],
  Haryana: ['Gurugram', 'Faridabad', 'Panipat', 'Ambala', 'Hisar', 'Karnal'],
  'Himachal Pradesh': ['Shimla', 'Dharamshala', 'Solan', 'Mandi', 'Kullu'],
  Jharkhand: ['Ranchi', 'Jamshedpur', 'Dhanbad', 'Bokaro', 'Deoghar'],
  Karnataka: ['Bengaluru', 'Mysuru', 'Mangaluru', 'Hubballi', 'Belagavi', 'Shivamogga'],
  Kerala: ['Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Thrissur', 'Kollam'],
  'Madhya Pradesh': ['Indore', 'Bhopal', 'Jabalpur', 'Gwalior', 'Ujjain'],
  Maharashtra: ['Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Thane', 'Aurangabad'],
  Manipur: ['Imphal', 'Thoubal', 'Bishnupur', 'Churachandpur'],
  Meghalaya: ['Shillong', 'Tura', 'Jowai'],
  Mizoram: ['Aizawl', 'Lunglei', 'Champhai'],
  Nagaland: ['Kohima', 'Dimapur', 'Mokokchung'],
  Odisha: ['Bhubaneswar', 'Cuttack', 'Rourkela', 'Sambalpur', 'Berhampur'],
  Punjab: ['Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala', 'Mohali'],
  Rajasthan: ['Jaipur', 'Jodhpur', 'Udaipur', 'Kota', 'Ajmer', 'Bikaner'],
  Sikkim: ['Gangtok', 'Namchi', 'Gyalshing'],
  'Tamil Nadu': ['Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli', 'Salem', 'Vellore'],
  Telangana: ['Hyderabad', 'Warangal', 'Nizamabad', 'Karimnagar', 'Khammam'],
  Tripura: ['Agartala', 'Udaipur', 'Dharmanagar'],
  'Uttar Pradesh': ['Lucknow', 'Noida', 'Greater Noida', 'Kanpur', 'Varanasi', 'Prayagraj', 'Agra', 'Ghaziabad'],
  Uttarakhand: ['Dehradun', 'Haridwar', 'Roorkee', 'Haldwani'],
  'West Bengal': ['Kolkata', 'Siliguri', 'Durgapur', 'Asansol', 'Howrah'],
  'Andaman and Nicobar Islands': ['Port Blair'],
  Chandigarh: ['Chandigarh'],
  'Dadra and Nagar Haveli and Daman and Diu': ['Daman', 'Diu', 'Silvassa'],
  Delhi: ['New Delhi', 'North Delhi', 'South Delhi', 'East Delhi', 'West Delhi', 'Dwarka'],
  'Jammu and Kashmir': ['Srinagar', 'Jammu', 'Anantnag', 'Baramulla'],
  Ladakh: ['Leh', 'Kargil'],
  Lakshadweep: ['Kavaratti'],
  Puducherry: ['Puducherry', 'Karaikal', 'Mahe', 'Yanam'],
};

const STATE_OPTIONS = Object.keys(INDIA_STATE_CITY_MAP);

function useMyProfile() {
  return useQuery({
    queryKey: ['profile', 'me'],
    queryFn: () => apiClient.get('/users/me'),
    staleTime: 5 * 60 * 1000,
  });
}

function useUpdateProfile() {
  const qc = useQueryClient();
  const setUser = useAuthStore((state) => state.setUser);
  return useMutation({
    mutationFn: (data: any) => apiClient.put('/users/me/profile', data),
    onSuccess: (response: any, variables: any) => {
      const payload = response?.data ?? response ?? {};
      const user = payload?.user ?? payload;

      qc.invalidateQueries({ queryKey: ['profile'] });
      qc.invalidateQueries({ queryKey: ['current-user'] });
      qc.invalidateQueries({ queryKey: ['candidate-assessment-recommendations'] });
      qc.invalidateQueries({ queryKey: ['candidate-learning-recommendations'] });

      setUser({
        firstName: String(user?.firstName ?? variables?.firstName ?? '').trim() || undefined,
        lastName: String(user?.lastName ?? variables?.lastName ?? '').trim() || undefined,
        phone: String(user?.phone ?? variables?.phone ?? '').trim() || undefined,
        email: String(user?.email ?? '').trim() || undefined,
        profileCompletePct: Number(user?.profileCompletePct ?? 0) || undefined,
      });

      toast.success(extractApiMessage(response) || 'Profile updated');
    },
    onError: (err: any) => toast.error(extractApiErrorMessage(err) || 'Update failed'),
  });
}

function useAddEducation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => apiClient.post('/users/me/education', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['profile'] });
      qc.invalidateQueries({ queryKey: ['candidate-assessment-recommendations'] });
      qc.invalidateQueries({ queryKey: ['candidate-learning-recommendations'] });
      toast.success('Education added');
    },
    onError: (err: any) => toast.error(extractApiErrorMessage(err) || 'Failed'),
  });
}

function useDeleteEducation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`/users/me/education/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['profile'] });
      qc.invalidateQueries({ queryKey: ['candidate-assessment-recommendations'] });
      qc.invalidateQueries({ queryKey: ['candidate-learning-recommendations'] });
      toast.success('Education removed');
    },
    onError: (err: any) => toast.error(extractApiErrorMessage(err) || 'Failed'),
  });
}

function useAddExperience() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => apiClient.post('/users/me/experience', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['profile'] });
      qc.invalidateQueries({ queryKey: ['candidate-assessment-recommendations'] });
      qc.invalidateQueries({ queryKey: ['candidate-learning-recommendations'] });
      toast.success('Experience added');
    },
    onError: (err: any) => toast.error(extractApiErrorMessage(err) || 'Failed'),
  });
}

function useDeleteExperience() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`/users/me/experience/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['profile'] });
      qc.invalidateQueries({ queryKey: ['candidate-assessment-recommendations'] });
      qc.invalidateQueries({ queryKey: ['candidate-learning-recommendations'] });
      toast.success('Experience removed');
    },
    onError: (err: any) => toast.error(extractApiErrorMessage(err) || 'Failed'),
  });
}

const TABS = ['About', 'Education', 'Experience'] as const;

export default function ProfilePage() {
  const [tab, setTab] = useState<typeof TABS[number]>('About');
  const [showEduForm, setShowEduForm] = useState(false);
  const [showExpForm, setShowExpForm] = useState(false);

  const { data: profileData, isLoading } = useMyProfile();
  const updateProfile = useUpdateProfile();
  const addEducation = useAddEducation();
  const deleteEducation = useDeleteEducation();
  const addExperience = useAddExperience();
  const deleteExperience = useDeleteExperience();

  const userData = (profileData as any)?.data ?? profileData ?? {};
  const profile = userData?.candidateProfile ?? {};
  const education: any[] = profile?.education ?? [];
  const experience: any[] = (profile?.experience ?? []).map((item: any) => ({
    ...item,
    company: item?.companyName ?? item?.company ?? '',
  }));
  const storedLocation = String(profile?.currentLocation ?? '');
  const locationParts = storedLocation.split(',').map((part) => part.trim()).filter(Boolean);
  const cityValue = locationParts[0] ?? '';
  const stateValue = locationParts.slice(1).join(', ') || String(profile?.additionalInfo?.state ?? '');

  const { register: regAbout, control: aboutControl, handleSubmit: handleAbout, reset: resetAbout, watch: watchAbout, setValue: setAboutValue } = useForm({
    values: {
      firstName: userData?.firstName ?? '',
      lastName: userData?.lastName ?? '',
      headline: profile?.headline ?? '',
      bio: profile?.bio ?? '',
      phone: userData?.phone ?? '',
      city: profile?.city ?? '',
      state: profile?.state ?? '',
      linkedinUrl: profile?.linkedinUrl ?? '',
      githubUrl: profile?.githubUrl ?? '',
      portfolioUrl: profile?.portfolioUrl ?? '',
    },
  });

  const { register: regEdu, handleSubmit: handleEdu, reset: resetEdu, watch: watchEdu } = useForm();
  const { register: regExp, handleSubmit: handleExp, reset: resetExp, watch: watchExp } = useForm();
  const selectedState = String(watchAbout('state') ?? '');
  const selectedCity = String(watchAbout('city') ?? '');
  const watchedPhone = String(watchAbout('phone') ?? '');
  const cityOptions = INDIA_STATE_CITY_MAP[selectedState] ?? [];
  const eduIsCurrent = !!watchEdu('isCurrent');
  const expIsCurrent = !!watchExp('isCurrent');

  useEffect(() => {
    resetAbout({
      firstName: userData?.firstName ?? '',
      lastName: userData?.lastName ?? '',
      headline: profile?.headline ?? '',
      bio: profile?.bio ?? '',
      phone: userData?.phone ?? '',
      city: cityValue,
      state: stateValue,
      linkedinUrl: profile?.linkedinUrl ?? '',
      githubUrl: profile?.githubUrl ?? '',
      portfolioUrl: profile?.portfolioUrl ?? '',
    });
  }, [
    cityValue,
    profile?.bio,
    profile?.githubUrl,
    profile?.headline,
    profile?.linkedinUrl,
    profile?.portfolioUrl,
    resetAbout,
    stateValue,
    userData?.firstName,
    userData?.lastName,
    userData?.phone,
  ]);

  useEffect(() => {
    if (!selectedState) return;
    if (selectedCity && !cityOptions.includes(selectedCity)) {
      setAboutValue('city', '');
    }
  }, [cityOptions, selectedCity, selectedState, setAboutValue]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-crimson-500" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-navy-800">My Profile</h1>
        <p className="text-surface-500 mt-1">Manage your personal details, education, and experience</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-surface-100 rounded-xl p-1 mb-6 w-fit">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              'px-4 py-2 rounded-lg text-sm font-medium transition-all',
              tab === t ? 'bg-white text-navy-800 shadow-sm' : 'text-surface-500 hover:text-surface-700'
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {/* About */}
      {tab === 'About' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="ia-card p-6">
          <form
            onSubmit={handleAbout((data) => {
              const city = String(data.city ?? '').trim();
              const state = String(data.state ?? '').trim();
              const currentLocation = [city, state].filter(Boolean).join(', ');

              updateProfile.mutate({
                firstName: String(data.firstName ?? '').trim(),
                lastName: String(data.lastName ?? '').trim(),
                phone: String(data.phone ?? '').trim() || null,
                headline: String(data.headline ?? '').trim() || null,
                bio: String(data.bio ?? '').trim() || null,
                linkedinUrl: String(data.linkedinUrl ?? '').trim() || null,
                githubUrl: String(data.githubUrl ?? '').trim() || null,
                portfolioUrl: String(data.portfolioUrl ?? '').trim() || null,
                currentLocation: currentLocation || null,
                additionalInfo: {
                  ...(profile?.additionalInfo ?? {}),
                  city,
                  state,
                },
              });
            })}
            className="space-y-4"
          >
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-surface-600 mb-1">First Name</label>
                <input {...regAbout('firstName')} className="ia-input w-full" placeholder="First name" />
              </div>
              <div>
                <label className="block text-xs font-medium text-surface-600 mb-1">Last Name</label>
                <input {...regAbout('lastName')} className="ia-input w-full" placeholder="Last name" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-surface-600 mb-1">Professional Headline</label>
              <input {...regAbout('headline')} className="ia-input w-full" placeholder="e.g. Final Year CS Student | Aspiring SDE" />
            </div>
            <div>
              <label className="block text-xs font-medium text-surface-600 mb-1">Bio</label>
              <textarea {...regAbout('bio')} rows={4} className="ia-input w-full resize-none" placeholder="Tell employers about yourself..." />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-surface-600 mb-1">Phone</label>
                <Controller
                  control={aboutControl}
                  name="phone"
                  render={({ field }) => (
                    <PhoneInput
                      value={field.value}
                      onChange={field.onChange}
                      wrapperClassName="w-full"
                      selectClassName="bg-white"
                      inputClassName="ia-input w-full"
                      placeholder="98765 43210"
                    />
                  )}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-surface-600 mb-1">City</label>
                <select {...regAbout('city')} disabled={!selectedState} className="ia-input w-full disabled:opacity-60">
                  <option value="">{selectedState ? 'Select city' : 'Select state first'}</option>
                  {cityOptions.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-surface-600 mb-1">State</label>
                <select {...regAbout('state')} className="ia-input w-full">
                  <option value="">Select state</option>
                  {STATE_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-surface-600 mb-1">LinkedIn URL</label>
              <input {...regAbout('linkedinUrl')} className="ia-input w-full" placeholder="https://linkedin.com/in/..." />
            </div>
            <div>
              <label className="block text-xs font-medium text-surface-600 mb-1">GitHub URL</label>
              <input {...regAbout('githubUrl')} className="ia-input w-full" placeholder="https://github.com/..." />
            </div>
            <div>
              <label className="block text-xs font-medium text-surface-600 mb-1">Portfolio URL</label>
              <input {...regAbout('portfolioUrl')} className="ia-input w-full" placeholder="https://yourportfolio.com" />
            </div>
            <button type="submit" disabled={updateProfile.isPending} className="btn-primary flex items-center gap-2 px-6 py-2.5">
              {updateProfile.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Changes
            </button>
          </form>
        </motion.div>
      )}

      {/* Education */}
      {tab === 'Education' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          {education.map((edu: any) => (
            <div key={edu.id} className="ia-card p-4 flex items-start justify-between gap-4">
              <div className="flex gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
                  <GraduationCap className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-navy-800">{edu.degree} {edu.fieldOfStudy && `in ${edu.fieldOfStudy}`}</div>
                  <div className="text-xs text-surface-500">{edu.instituteName ?? edu.institution}</div>
                  <div className="text-xs text-surface-400 mt-0.5">
                    {edu.startDate ? new Date(edu.startDate).getFullYear() : ''} &ndash; {(edu.isCurrent || !edu.endDate) ? 'Present' : new Date(edu.endDate).getFullYear()}
                    {edu.grade && <span className="ml-2">&middot; {edu.grade}</span>}
                  </div>
                </div>
              </div>
              <button onClick={() => deleteEducation.mutate(edu.id)} className="text-surface-300 hover:text-red-500 transition-colors">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}

          {!showEduForm ? (
            <button onClick={() => setShowEduForm(true)} className="ia-card p-4 w-full flex items-center justify-center gap-2 text-sm font-medium text-crimson-500 hover:bg-surface-50 transition-colors border-2 border-dashed border-surface-200">
              <Plus className="w-4 h-4" /> Add Education
            </button>
          ) : (
            <div className="ia-card p-5">
              <h3 className="text-sm font-semibold text-navy-800 mb-4">Add Education</h3>
              <form onSubmit={handleEdu((data) => {
                addEducation.mutate({
                  instituteName: String(data.instituteName ?? '').trim(),
                  degree: String(data.degree ?? '').trim(),
                  fieldOfStudy: String(data.fieldOfStudy ?? '').trim(),
                  grade: String(data.grade ?? '').trim() || null,
                  gradeType: String(data.gradeType ?? '').trim() || null,
                  startDate: data.startDate,
                  endDate: data.isCurrent ? null : (data.endDate || null),
                  isCurrent: !!data.isCurrent,
                  description: String(data.description ?? '').trim() || null,
                  activities: String(data.activities ?? '').trim() || null,
                  mediaUrls: [],
                }, { onSuccess: () => { resetEdu(); setShowEduForm(false); } });
              })} className="space-y-3">
                <input {...regEdu('instituteName', { required: true })} className="ia-input w-full" placeholder="Institution name *" />
                <div className="grid grid-cols-2 gap-3">
                  <select {...regEdu('degree', { required: true })} className="ia-input w-full">
                    <option value="">Select degree *</option>
                    {DEGREE_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
                  </select>
                  <select {...regEdu('fieldOfStudy', { required: true })} className="ia-input w-full">
                    <option value="">Select field of study *</option>
                    {FIELD_OF_STUDY_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input {...regEdu('startDate', { required: true })} type="date" className="ia-input w-full" />
                  <input {...regEdu('endDate')} type="date" disabled={eduIsCurrent} className="ia-input w-full disabled:opacity-60" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input {...regEdu('grade')} className="ia-input w-full" placeholder="Grade / CGPA" />
                  <select {...regEdu('gradeType')} className="ia-input w-full">
                    <option value="">Select grade type</option>
                    {GRADE_TYPE_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
                  </select>
                </div>
                <label className="flex items-center gap-2 text-sm text-surface-600">
                  <input type="checkbox" {...regEdu('isCurrent')} />
                  Currently studying here
                </label>
                <textarea {...regEdu('activities')} rows={2} className="ia-input w-full resize-none" placeholder="Activities / achievements (optional)" />
                <textarea {...regEdu('description')} rows={2} className="ia-input w-full resize-none" placeholder="Additional details (optional)" />
                <div className="flex gap-2">
                  <button type="submit" disabled={addEducation.isPending} className="btn-primary px-4 py-2 text-sm">
                    {addEducation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Add'}
                  </button>
                  <button type="button" onClick={() => setShowEduForm(false)} className="px-4 py-2 text-sm text-surface-500 hover:text-surface-700">Cancel</button>
                </div>
              </form>
            </div>
          )}
        </motion.div>
      )}

      {/* Experience */}
      {tab === 'Experience' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          {experience.map((exp: any) => (
            <div key={exp.id} className="ia-card p-4 flex items-start justify-between gap-4">
              <div className="flex gap-3">
                <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center shrink-0">
                  <Briefcase className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-navy-800">{exp.title}</div>
                  <div className="text-xs text-surface-500">{exp.company} {exp.location && `· ${exp.location}`}</div>
                  <div className="text-xs text-surface-400 mt-0.5">
                    {exp.startDate ? new Date(exp.startDate).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : ''} &ndash;{' '}
                    {exp.isCurrent ? 'Present' : exp.endDate ? new Date(exp.endDate).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : ''}
                  </div>
                  {exp.description && <p className="text-xs text-surface-500 mt-1 line-clamp-2">{exp.description}</p>}
                </div>
              </div>
              <button onClick={() => deleteExperience.mutate(exp.id)} className="text-surface-300 hover:text-red-500 transition-colors">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}

          {!showExpForm ? (
            <button onClick={() => setShowExpForm(true)} className="ia-card p-4 w-full flex items-center justify-center gap-2 text-sm font-medium text-crimson-500 hover:bg-surface-50 transition-colors border-2 border-dashed border-surface-200">
              <Plus className="w-4 h-4" /> Add Experience
            </button>
          ) : (
            <div className="ia-card p-5">
              <h3 className="text-sm font-semibold text-navy-800 mb-4">Add Experience</h3>
              <form onSubmit={handleExp((data) => {
                addExperience.mutate({
                  title: String(data.title ?? '').trim(),
                  companyName: String(data.companyName ?? '').trim(),
                  employmentType: String(data.employmentType ?? '').trim(),
                  workMode: String(data.workMode ?? '').trim() || null,
                  location: String(data.location ?? '').trim() || null,
                  startDate: data.startDate,
                  endDate: data.isCurrent ? null : (data.endDate || null),
                  isCurrent: !!data.isCurrent,
                  description: String(data.description ?? '').trim() || null,
                  skills: [],
                  mediaUrls: [],
                }, { onSuccess: () => { resetExp(); setShowExpForm(false); } });
              })} className="space-y-3">
                <input {...regExp('title', { required: true })} className="ia-input w-full" placeholder="Job title *" />
                <input {...regExp('companyName', { required: true })} className="ia-input w-full" placeholder="Company name *" />
                <div className="grid grid-cols-2 gap-3">
                  <select {...regExp('employmentType', { required: true })} className="ia-input w-full">
                    <option value="">Select employment type *</option>
                    {EMPLOYMENT_TYPE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                  <select {...regExp('workMode')} className="ia-input w-full">
                    <option value="">Select work mode</option>
                    {WORK_MODE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                </div>
                <input {...regExp('location')} className="ia-input w-full" placeholder="Location" />
                <div className="grid grid-cols-2 gap-3">
                  <input {...regExp('startDate', { required: true })} type="date" className="ia-input w-full" />
                  <input {...regExp('endDate')} type="date" disabled={expIsCurrent} className="ia-input w-full disabled:opacity-60" />
                </div>
                <label className="flex items-center gap-2 text-sm text-surface-600">
                  <input type="checkbox" {...regExp('isCurrent')} />
                  I currently work here
                </label>
                <textarea {...regExp('description')} rows={3} className="ia-input w-full resize-none" placeholder="Description (optional)" />
                <div className="flex gap-2">
                  <button type="submit" disabled={addExperience.isPending} className="btn-primary px-4 py-2 text-sm">
                    {addExperience.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Add'}
                  </button>
                  <button type="button" onClick={() => setShowExpForm(false)} className="px-4 py-2 text-sm text-surface-500 hover:text-surface-700">Cancel</button>
                </div>
              </form>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
