'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Building2, Plus, MoreHorizontal, CheckCircle2, X, Pencil, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import api from '@/lib/api';
import { toast } from 'sonner';

type Department = {
  id: string;
  name: string;
  code: string | null;
  hodName: string | null;
  hodEmail: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

const EMPTY_FORM = {
  name: '',
  code: '',
  hodName: '',
  hodEmail: '',
  isActive: true,
};

function ActionMenu({
  onEdit,
  onDelete,
}: {
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
        className="p-1.5 rounded-lg hover:bg-surface-100 transition-colors"
      >
        <MoreHorizontal className="w-4 h-4 text-surface-400" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -4 }}
            transition={{ duration: 0.1 }}
            className="absolute right-0 top-full mt-1 z-20 w-44 bg-white border border-surface-200 rounded-xl shadow-lg py-1"
          >
            <button
              onClick={() => { onEdit(); setOpen(false); }}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-navy-700 hover:bg-surface-50 transition-colors"
            >
              <Pencil className="w-3.5 h-3.5" /> Edit Department
            </button>
            <button
              onClick={() => { onDelete(); setOpen(false); }}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" /> Remove
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const fetchDepartments = async () => {
    setLoading(true);
    try {
      const res = await api.get('/institutes/me/departments');
      setDepartments(Array.isArray((res as any)?.data) ? (res as any).data : Array.isArray(res) ? res as any : []);
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Failed to load departments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDepartments();
  }, []);

  const openAdd = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setShowForm(true);
  };

  const openEdit = (dept: Department) => {
    setForm({
      name: dept.name,
      code: dept.code || '',
      hodName: dept.hodName || '',
      hodEmail: dept.hodEmail || '',
      isActive: dept.isActive,
    });
    setEditingId(dept.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/institutes/me/departments/${id}`);
      toast.success('Department removed');
      fetchDepartments();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Failed to remove department');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Department name is required');
      return;
    }

    try {
      if (editingId) {
        await api.patch(`/institutes/me/departments/${editingId}`, form);
        toast.success('Department updated');
      } else {
        await api.post('/institutes/me/departments', form);
        toast.success('Department added');
      }
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      fetchDepartments();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Failed to save department');
    }
  };

  const activeCount = departments.filter((d) => d.isActive).length;

  return (
    <>
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
            onClick={() => setShowForm(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6"
            >
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-base font-bold text-navy-900">
                  {editingId ? 'Edit Department' : 'Add Department'}
                </h3>
                <button onClick={() => setShowForm(false)} className="p-1.5 rounded-lg hover:bg-surface-100">
                  <X className="w-4 h-4 text-surface-400" />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-surface-600 mb-1">Department Name *</label>
                    <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                      className="ia-input w-full" placeholder="e.g. Computer Science" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-surface-600 mb-1">Code</label>
                    <input value={form.code} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                      className="ia-input w-full" placeholder="e.g. CSE" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-surface-600 mb-1">HOD Name</label>
                    <input value={form.hodName} onChange={(e) => setForm((p) => ({ ...p, hodName: e.target.value }))}
                      className="ia-input w-full" placeholder="Dr. Name" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-surface-600 mb-1">HOD Email</label>
                    <input type="email" value={form.hodEmail} onChange={(e) => setForm((p) => ({ ...p, hodEmail: e.target.value }))}
                      className="ia-input w-full" placeholder="hod@example.edu" />
                  </div>
                </div>
                <label className="flex items-center gap-3 pt-1">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                    className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span className="text-sm text-surface-700">Active department</span>
                </label>
                <div className="flex justify-end gap-3 pt-2">
                  <button type="button" onClick={() => setShowForm(false)} className="btn-secondary text-sm">
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary text-sm">
                    {editingId ? 'Save Changes' : 'Add Department'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-navy-900">Departments</h1>
          <p className="text-sm text-surface-500 mt-0.5">{departments.length} departments · {activeCount} active</p>
        </div>
        <button onClick={openAdd} className="btn-primary text-sm flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Department
        </button>
      </div>

      <div className="ia-card divide-y divide-surface-100">
        {loading ? (
          <div className="p-8 text-center text-surface-400">Loading departments...</div>
        ) : departments.length === 0 ? (
          <div className="py-12 text-center">
            <Building2 className="w-10 h-10 text-surface-300 mx-auto mb-3" />
            <p className="text-sm font-medium text-navy-800">No departments yet</p>
            <p className="text-xs text-surface-500 mt-1">Add your first department to keep placements organized.</p>
          </div>
        ) : departments.map((dept) => (
          <motion.div
            key={dept.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-start gap-4 p-4 hover:bg-surface-50 transition-colors"
          >
            <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center shrink-0', dept.isActive ? 'bg-blue-50 text-blue-700' : 'bg-surface-100 text-surface-400')}>
              <Building2 className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-semibold text-navy-900">{dept.name}</h3>
                {dept.code && <span className="text-xs font-mono text-surface-400 bg-surface-100 px-2 py-0.5 rounded-full">{dept.code}</span>}
                <span className={cn('text-xs font-medium px-2 py-0.5 rounded-full', dept.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-surface-100 text-surface-500')}>
                  {dept.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <p className="text-xs text-surface-500 mt-1">
                {dept.hodName || 'No HOD assigned'} {dept.hodEmail ? `· ${dept.hodEmail}` : ''}
              </p>
            </div>
            <ActionMenu
              onEdit={() => openEdit(dept)}
              onDelete={() => handleDelete(dept.id)}
            />
          </motion.div>
        ))}
      </div>
    </>
  );
}
