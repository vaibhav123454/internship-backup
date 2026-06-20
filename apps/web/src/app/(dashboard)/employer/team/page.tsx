'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, Plus, MoreHorizontal, Mail, X, Loader2, Trash2, Shield } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, extractApiErrorMessage, extractApiMessage } from '@/lib/api';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface TeamMember {
  id: string;
  memberId: string;
  name: string;
  email: string;
  role: string;
  status: string;
  added: string;
  isAdmin?: boolean;
}

const ROLE_COLORS: Record<string, string> = {
  RECRUITER: 'bg-blue-50 text-blue-700',
  EMPLOYER_ADMIN: 'bg-purple-50 text-purple-700',
};

function useTeamMembers() {
  return useQuery({
    queryKey: ['company-team-members'],
    queryFn: async () => {
      const response = await apiClient.get('/companies/me/members');
      return (response as any)?.data ?? response ?? [];
    },
    staleTime: 30000,
  });
}

export default function TeamPage() {
  const queryClient = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', role: 'RECRUITER' });
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const { data, isLoading } = useTeamMembers();
  const team: TeamMember[] = Array.isArray(data) ? data : [];

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpenMenuId(null);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const inviteMutation = useMutation({
    mutationFn: (payload: { name: string; email: string; role: string }) => apiClient.post('/companies/me/members', payload),
    onSuccess: (response: any) => {
      queryClient.invalidateQueries({ queryKey: ['company-team-members'] });
      toast.success(extractApiMessage(response) || 'Recruiter invite sent');
      setShowModal(false);
      setForm({ name: '', email: '', role: 'RECRUITER' });
    },
    onError: (error: any) => {
      toast.error(extractApiErrorMessage(error) || 'Failed to send recruiter invite');
    },
  });

  const removeMutation = useMutation({
    mutationFn: (memberId: string) => apiClient.delete(`/companies/me/members/${memberId}`),
    onSuccess: (response: any) => {
      queryClient.invalidateQueries({ queryKey: ['company-team-members'] });
      toast.success(extractApiMessage(response) || 'Team member removed');
      setOpenMenuId(null);
    },
    onError: (error: any) => {
      toast.error(extractApiErrorMessage(error) || 'Failed to remove member');
    },
  });

  return (
    <>
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
            onClick={() => setShowModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-base font-bold text-navy-900">Invite Recruiter</h3>
                <button onClick={() => setShowModal(false)} className="p-1.5 rounded-lg hover:bg-surface-100">
                  <X className="w-4 h-4 text-surface-400" />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  inviteMutation.mutate({
                    name: form.name.trim(),
                    email: form.email.trim(),
                    role: 'RECRUITER',
                  });
                }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-sm font-medium text-surface-700 mb-1.5">Full Name *</label>
                  <input
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    required
                    placeholder="e.g. Ravi Verma"
                    className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-navy-400 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-surface-700 mb-1.5">Work Email *</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    required
                    placeholder="ravi@techcorp.com"
                    className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-navy-400 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-surface-700 mb-1.5">Role</label>
                  <input
                    value="Recruiter"
                    disabled
                    className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm bg-surface-50 text-surface-500"
                  />
                </div>
                <button type="submit" disabled={inviteMutation.isPending} className="w-full btn-primary text-sm flex items-center justify-center gap-2">
                  {inviteMutation.isPending
                    ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending...</>
                    : <><Mail className="w-3.5 h-3.5" /> Send Invite</>}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-navy-900">Team</h1>
          <p className="text-sm text-surface-500 mt-0.5">{team.length} team members</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2 text-sm">
          <Plus className="w-4 h-4" /> Invite Member
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Total Members', value: team.length.toString(), icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Recruiters', value: team.filter((t) => t.role === 'RECRUITER').length.toString(), icon: Shield, color: 'text-indigo-600', bg: 'bg-indigo-50' },
          { label: 'Pending Invites', value: team.filter((t) => t.status === 'INVITED').length.toString(), icon: Mail, color: 'text-amber-500', bg: 'bg-amber-50' },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="ia-stat-card">
            <div className="flex items-start justify-between">
              <div><div className="ia-stat-value">{s.value}</div><div className="ia-stat-label mt-1">{s.label}</div></div>
              <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', s.bg)}><s.icon className={cn('w-5 h-5', s.color)} /></div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="ia-card">
        <div className="p-4 border-b border-surface-100">
          <h2 className="section-title text-base">Team Members</h2>
        </div>
        <div className="divide-y divide-surface-50">
          {isLoading ? (
            <div className="p-10 flex items-center justify-center text-surface-400">
              <Loader2 className="w-5 h-5 animate-spin" />
            </div>
          ) : team.length === 0 ? (
            <div className="p-10 text-center text-sm text-surface-400">
              No team members added yet.
            </div>
          ) : team.map((member, i) => (
            <motion.div key={member.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }} className="flex items-center gap-4 p-4 hover:bg-surface-50 transition-colors">
              <div className="w-10 h-10 rounded-full bg-navy-700 text-white text-sm font-bold flex items-center justify-center shrink-0">
                {member.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-navy-800">{member.name}</div>
                <div className="text-xs text-surface-500">{member.email}</div>
              </div>
              <span className={cn('text-xs font-medium px-2.5 py-0.5 rounded-full', ROLE_COLORS[member.role] || 'bg-surface-100 text-surface-600')}>
                {member.role}
              </span>
              <span className={cn('text-xs font-medium px-2.5 py-0.5 rounded-full', member.status === 'ACTIVE' ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-600')}>
                {member.status}
              </span>
              <span className="text-xs text-surface-400">
                Since {new Date(member.added).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </span>
              <div className="relative" ref={openMenuId === member.id ? menuRef : null}>
                <button
                  onClick={() => setOpenMenuId(openMenuId === member.id ? null : member.id)}
                  className="p-1.5 rounded-lg hover:bg-surface-100 transition-colors"
                >
                  <MoreHorizontal className="w-4 h-4 text-surface-400" />
                </button>
                {openMenuId === member.id && (
                  <div className="absolute right-0 top-8 z-20 bg-white rounded-xl shadow-card-md border border-surface-100 py-1 w-36">
                    <button
                      onClick={() => removeMutation.mutate(member.memberId)}
                      disabled={removeMutation.isPending}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </>
  );
}
