'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Users, Search, Upload, Download, CheckCircle2, Clock, Loader2, Plus, X } from 'lucide-react';
import { cn, matchesSearchText, sanitizeSearchInput } from '@/lib/utils';
import { apiClient } from '@/lib/api';
import Link from 'next/link';
import { useSidebarCounts } from '@/hooks/use-analytics';
import { markSidebarBucketsSeen } from '@/lib/sidebar-seen';

type StudentRow = {
  id: string;
  name: string;
  email: string;
  rollNo: string;
  dept: string;
  year: string;
  cgpa: string;
  status: 'PLACED' | 'SEEKING' | 'ACTIVE';
  company: string;
  package: string;
};

const STATUS_COLORS: Record<string, string> = {
  PLACED: 'bg-green-50 text-green-700',
  SEEKING: 'bg-amber-50 text-amber-600',
  ACTIVE: 'bg-blue-50 text-blue-700',
};

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [departmentOptions, setDepartmentOptions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    rollNo: '',
    department: '',
    year: '',
    cgpa: '',
  });
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const sidebarCounts = useSidebarCounts('institute');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const instituteRes: any = await apiClient.get('/institutes/me');
        const institute = instituteRes?.data ?? instituteRes;
        const [studentsRes, departmentsRes]: any = await Promise.all([
          apiClient.get(`/institutes/${institute.id}/students?limit=200`),
          apiClient.get('/institutes/me/departments'),
        ]);
        const rows = Array.isArray(studentsRes?.data) ? studentsRes.data : Array.isArray(studentsRes) ? studentsRes : [];
        const departmentRows = Array.isArray(departmentsRes?.data)
          ? departmentsRes.data
          : Array.isArray(departmentsRes)
            ? departmentsRes
            : [];
        setStudents(rows);
        setDepartmentOptions(
          departmentRows
            .filter((department: any) => department?.isActive !== false)
            .map((department: any) => String(department?.name ?? '').trim())
            .filter(Boolean)
        );
      } catch (err: any) {
        setStudents([]);
        setDepartmentOptions([]);
        setError(err?.response?.data?.message ?? 'Unable to load students right now.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const departments = useMemo(
    () => ['All', ...Array.from(new Set(students.map((student) => student.dept).filter(Boolean))).sort()],
    [students]
  );

  const filtered = useMemo(() => students.filter((student) => {
    const matchSearch = matchesSearchText(
      [student.name, student.rollNo, student.email, student.dept].join(' '),
      search
    );
    const matchDept = deptFilter === 'All' || student.dept === deptFilter;
    const matchStatus = statusFilter === 'All' || student.status === statusFilter;
    return matchSearch && matchDept && matchStatus;
  }), [students, search, deptFilter, statusFilter]);

  const placed = students.filter((student) => student.status === 'PLACED').length;
  const seeking = students.filter((student) => student.status === 'SEEKING').length;

  useEffect(() => {
    if (!sidebarCounts.readiness?.institute?.students) return;

    const bucketTotals = sidebarCounts.institute.studentStatusCounts ?? {};
    const activeBuckets = statusFilter === 'All' ? Object.keys(bucketTotals) : [statusFilter];
    markSidebarBucketsSeen('institute', '/institute/students', bucketTotals, activeBuckets);
  }, [sidebarCounts, statusFilter]);

  const exportCsv = () => {
    const csv = [
      'Name,Email,Roll No,Department,Year,CGPA,Status,Company,Package',
      ...filtered.map((student) =>
        [
          student.name,
          student.email,
          student.rollNo,
          student.dept,
          student.year,
          student.cgpa,
          student.status,
          student.company,
          student.package,
        ].join(',')
      ),
    ].join('\n');

    const anchor = document.createElement('a');
    anchor.href = `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`;
    anchor.download = 'institute-students.csv';
    anchor.click();
  };

  const resetForm = () => {
    setForm({
      name: '',
      email: '',
      rollNo: '',
      department: '',
      year: '',
      cgpa: '',
    });
    setResumeFile(null);
  };

  const closeAddModal = () => {
    setIsAddOpen(false);
    resetForm();
  };

  const handleCreateStudent = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('name', form.name);
      formData.append('email', form.email);
      formData.append('rollNo', form.rollNo);
      formData.append('department', form.department);
      formData.append('year', form.year);
      formData.append('cgpa', form.cgpa);
      if (resumeFile) {
        formData.append('resume', resumeFile);
      }

      const created: any = await apiClient.upload('/institutes/me/students', formData);
      const nextStudent = created?.data ?? created;
      setStudents((current) => [nextStudent, ...current]);
      closeAddModal();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Unable to create student right now.');
    } finally {
      setSubmitting(false);
    }
  };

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
          <h1 className="text-xl font-bold text-navy-900">Students</h1>
          <p className="text-sm text-surface-500 mt-0.5">{students.length} registered students</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setIsAddOpen(true)} className="btn-primary flex items-center gap-2 text-sm">
            <Plus className="w-4 h-4" /> Add Student
          </button>
          <Link href="/institute/students/upload" className="btn-secondary flex items-center gap-2 text-sm">
            <Upload className="w-4 h-4" /> Bulk Upload
          </Link>
          <button onClick={exportCsv} className="btn-secondary flex items-center gap-2 text-sm">
            <Download className="w-4 h-4" /> Export
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Total', href: '/institute/students', value: students.length, color: 'text-blue-600', bg: 'bg-blue-50', icon: Users },
          { label: 'Placed', href: '/institute/placements?status=PLACED', value: placed, color: 'text-green-600', bg: 'bg-green-50', icon: CheckCircle2 },
          { label: 'Seeking', href: '/institute/placements?status=SEEKING', value: seeking, color: 'text-amber-500', bg: 'bg-amber-50', icon: Clock },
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
        <div className="flex items-center gap-3 p-4 border-b border-surface-100 flex-wrap">
          <div className="flex items-center gap-2 flex-1 min-w-[200px] bg-surface-50 border border-surface-200 rounded-lg px-3 py-2">
            <Search className="w-4 h-4 text-surface-400" />
            <input
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-surface-400"
              placeholder="Search by name, roll no, email..."
              value={search}
              onChange={(event) => setSearch(sanitizeSearchInput(event.target.value))}
            />
          </div>
          <select className="text-sm border border-surface-200 rounded-lg px-3 py-2 bg-white outline-none" value={deptFilter} onChange={(event) => setDeptFilter(event.target.value)}>
            {departments.map((department) => <option key={department}>{department}</option>)}
          </select>
          <select className="text-sm border border-surface-200 rounded-lg px-3 py-2 bg-white outline-none" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            {['All', 'PLACED', 'SEEKING', 'ACTIVE'].map((status) => <option key={status}>{status}</option>)}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-surface-100">
                {['Student', 'Roll No', 'Department', 'Year', 'CGPA', 'Status', 'Company / Package'].map((heading) => (
                  <th key={heading} className="text-left text-xs font-semibold text-surface-500 uppercase tracking-wider px-4 py-3">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-50">
              {filtered.map((student, index) => (
                <motion.tr key={student.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: index * 0.03 }} className="hover:bg-surface-50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="text-sm font-semibold text-navy-800">{student.name}</div>
                    <div className="text-xs text-surface-400">{student.email}</div>
                  </td>
                  <td className="px-4 py-3 text-sm text-surface-600">{student.rollNo || '-'}</td>
                  <td className="px-4 py-3 text-sm text-surface-600">{student.dept || '-'}</td>
                  <td className="px-4 py-3 text-sm text-surface-600">{student.year || '-'}</td>
                  <td className="px-4 py-3 text-sm font-semibold text-navy-800">{student.cgpa || '-'}</td>
                  <td className="px-4 py-3">
                    <span className={cn('text-xs font-medium px-2.5 py-0.5 rounded-full', STATUS_COLORS[student.status] ?? 'bg-surface-100 text-surface-600')}>
                      {student.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-surface-600">
                    {student.company ? <span className="font-semibold text-green-700">{student.company} - {student.package || 'Offer received'}</span> : '-'}
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
          {error && <div className="py-10 text-center text-sm text-red-500">{error}</div>}
          {!error && filtered.length === 0 && <div className="py-16 text-center text-sm text-surface-400">No students match your filters.</div>}
        </div>
      </div>

      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/45 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-surface-100 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-navy-900">Add Student</h2>
                <p className="mt-1 text-sm text-surface-500">Create one student record directly from TPO dashboard</p>
              </div>
              <button onClick={closeAddModal} type="button" className="rounded-lg p-1 text-surface-400 hover:bg-surface-100 hover:text-surface-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateStudent} className="space-y-4 px-6 py-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-navy-800">Student Name</span>
                  <input
                    required
                    value={form.name}
                    onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                    className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-navy-400"
                    placeholder="Enter student name"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-navy-800">Email</span>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                    className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-navy-400"
                    placeholder="student@example.com"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-navy-800">Roll No</span>
                  <input
                    value={form.rollNo}
                    onChange={(event) => setForm((current) => ({ ...current, rollNo: event.target.value }))}
                    className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-navy-400"
                    placeholder="Optional"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-navy-800">Department</span>
                  <select
                    value={form.department}
                    onChange={(event) => setForm((current) => ({ ...current, department: event.target.value }))}
                    className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-navy-400"
                  >
                    <option value="">Select department</option>
                    {departmentOptions.map((department) => (
                      <option key={department} value={department}>
                        {department}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-navy-800">Year</span>
                  <select
                    value={form.year}
                    onChange={(event) => setForm((current) => ({ ...current, year: event.target.value }))}
                    className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-navy-400"
                  >
                    <option value="">Optional</option>
                    <option value="First">First</option>
                    <option value="Second">Second</option>
                    <option value="Third">Third</option>
                    <option value="Final">Final</option>
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-navy-800">CGPA</span>
                  <input
                    value={form.cgpa}
                    onChange={(event) => setForm((current) => ({ ...current, cgpa: event.target.value }))}
                    className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:border-navy-400"
                    placeholder="Optional"
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="mb-1.5 block text-sm font-medium text-navy-800">Resume</span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={(event) => setResumeFile(event.target.files?.[0] ?? null)}
                    className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none file:mr-3 file:rounded-md file:border-0 file:bg-surface-100 file:px-3 file:py-1.5 file:text-sm file:font-medium"
                  />
                  <span className="mt-1.5 block text-xs text-surface-400">
                    Optional. Student will receive login email with email ID and password.
                  </span>
                </label>
              </div>

              {error && (
                <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
                  {error}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button type="button" onClick={closeAddModal} className="btn-secondary text-sm">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn-primary text-sm disabled:opacity-60">
                  {submitting ? 'Saving...' : 'Add Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
