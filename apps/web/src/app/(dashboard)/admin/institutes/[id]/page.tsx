'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, Building2, Loader2, Mail, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import api from '@/lib/api';

const STATUS_COLORS: Record<string, string> = {
  PLACED: 'bg-green-50 text-green-700',
  SEEKING: 'bg-amber-50 text-amber-700',
  ACTIVE: 'bg-blue-50 text-blue-700',
};

export default function AdminInstituteDetailsPage({ params }: { params: { id: string } }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-institute-detail', params.id],
    queryFn: () => api.get(`/admin/institutes/${params.id}`),
  });

  const institute = (data as any)?.data ?? data ?? null;
  const students = Array.isArray(institute?.students) ? institute.students : [];
  const contactName = [institute?.instituteProfile?.user?.firstName, institute?.instituteProfile?.user?.lastName]
    .filter(Boolean)
    .join(' ')
    .trim();
  const contactEmail = institute?.instituteProfile?.user?.email ?? institute?.contactEmail ?? '-';

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-crimson-500" />
      </div>
    );
  }

  if (error || !institute) {
    return <div className="py-12 text-center text-sm text-red-500">Unable to load institute details.</div>;
  }

  return (
    <>
      <div className="mb-6 flex items-center gap-3">
        <Link href="/admin/institutes" className="rounded-lg p-2 transition-colors hover:bg-surface-100">
          <ArrowLeft className="h-4 w-4 text-surface-500" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-navy-900">{institute.name}</h1>
          <p className="mt-0.5 text-sm text-surface-500">
            {students.length.toLocaleString('en-IN')} students linked to this institute
          </p>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        {[
          { label: 'Students', value: students.length, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Departments', value: institute?._count?.departments ?? 0, icon: Building2, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Placement Rate', value: institute?.placementRate ? `${Number(institute.placementRate).toFixed(0)}%` : '-', icon: Users, color: 'text-green-600', bg: 'bg-green-50' },
        ].map((item, index) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className="ia-stat-card"
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="ia-stat-value">{item.value}</div>
                <div className="ia-stat-label mt-1">{item.label}</div>
              </div>
              <div className={cn('flex h-10 w-10 items-center justify-center rounded-xl', item.bg)}>
                <item.icon className={cn('h-5 w-5', item.color)} />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="ia-card mb-6 p-5">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-surface-500">Institute Type</div>
            <div className="mt-1 text-sm font-medium text-navy-800">{institute.instituteType ?? '-'}</div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-surface-500">Location</div>
            <div className="mt-1 text-sm font-medium text-navy-800">
              {[institute.city, institute.state].filter(Boolean).join(', ') || '-'}
            </div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-surface-500">Primary Contact</div>
            <div className="mt-1 text-sm font-medium text-navy-800">{contactName || 'Primary contact'}</div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-surface-500">Email</div>
            <div className="mt-1 inline-flex items-center gap-2 text-sm font-medium text-navy-800">
              <Mail className="h-4 w-4 text-surface-400" />
              {contactEmail}
            </div>
          </div>
        </div>
      </div>

      <div className="ia-card">
        <div className="border-b border-surface-100 px-4 py-4">
          <h2 className="text-sm font-bold text-navy-900">Student Records</h2>
          <p className="mt-0.5 text-xs text-surface-500">Actual students linked under this institute</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-surface-100">
                {['Student', 'Roll No', 'Department', 'Year', 'CGPA', 'Status', 'Company / Package'].map((heading) => (
                  <th key={heading} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-surface-500">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-50">
              {students.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-surface-400">
                    No student records found for this institute.
                  </td>
                </tr>
              ) : (
                students.map((student: any, index: number) => (
                  <motion.tr
                    key={student.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: index * 0.02 }}
                    className="transition-colors hover:bg-surface-50"
                  >
                    <td className="px-4 py-3">
                      <div className="text-sm font-semibold text-navy-800">{student.name}</div>
                      <div className="text-xs text-surface-400">{student.email}</div>
                    </td>
                    <td className="px-4 py-3 text-sm text-surface-600">{student.rollNo || '-'}</td>
                    <td className="px-4 py-3 text-sm text-surface-600">{student.dept || '-'}</td>
                    <td className="px-4 py-3 text-sm text-surface-600">{student.year || '-'}</td>
                    <td className="px-4 py-3 text-sm font-semibold text-navy-800">{student.cgpa || '-'}</td>
                    <td className="px-4 py-3">
                      <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-medium', STATUS_COLORS[student.status] ?? 'bg-surface-100 text-surface-600')}>
                        {student.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-surface-600">
                      {student.company && student.company !== '-'
                        ? <span className="font-semibold text-green-700">{student.company} - {student.package || '-'}</span>
                        : '-'}
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
