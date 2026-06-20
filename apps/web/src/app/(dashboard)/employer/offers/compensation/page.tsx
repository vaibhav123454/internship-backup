'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CreditCard, Plus, Trash2, Edit3, Loader2, IndianRupee, ChevronDown, ChevronUp, PlusCircle } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, extractApiErrorMessage } from '@/lib/api';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useMyUserProfile } from '@/hooks/use-user-profile';
import {
  clearPendingCompensationStructure,
  mergeCompensationStructures,
  normalizeCompensationStructureRecord,
  persistPendingCompensationStructure,
  readPendingCompensationStructure,
} from '../compensation-cache';

interface CompComponent { name: string; type: 'FIXED' | 'VARIABLE' | 'BENEFIT'; annualAmount: number; taxable: boolean; }

const DEFAULT_COMPONENTS: CompComponent[] = [
  { name: 'Basic Salary', type: 'FIXED', annualAmount: 0, taxable: true },
  { name: 'HRA', type: 'FIXED', annualAmount: 0, taxable: false },
  { name: 'Special Allowance', type: 'FIXED', annualAmount: 0, taxable: true },
  { name: 'Performance Bonus', type: 'VARIABLE', annualAmount: 0, taxable: true },
];

const COMPONENT_TYPE_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  FIXED:    { label: 'Fixed',    color: 'text-blue-700',   bg: 'bg-blue-50' },
  VARIABLE: { label: 'Variable', color: 'text-amber-700',  bg: 'bg-amber-50' },
  BENEFIT:  { label: 'Benefit',  color: 'text-teal-700',   bg: 'bg-teal-50' },
};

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

function replaceListPayload(payload: any, nextList: any[]) {
  if (Array.isArray(payload)) return nextList;
  if (Array.isArray(payload?.data)) return { ...payload, data: nextList };
  if (Array.isArray(payload?.data?.data)) {
    return { ...payload, data: { ...payload.data, data: nextList } };
  }
  if (Array.isArray(payload?.items)) return { ...payload, items: nextList };
  if (Array.isArray(payload?.results)) return { ...payload, results: nextList };
  if (payload && typeof payload === 'object') return { ...payload, data: nextList };
  return nextList;
}

function normalizeComponents(value: unknown): CompComponent[] {
  const normalizeItem = (item: any): CompComponent | null => {
    if (!item || typeof item !== 'object') return null;
    return {
      name: typeof item.name === 'string' && item.name.trim() ? item.name : 'Component',
      type: item.type === 'VARIABLE' || item.type === 'BENEFIT' ? item.type : 'FIXED',
      annualAmount: Number(item.annualAmount ?? item.amount ?? 0) || 0,
      taxable: item.taxable !== false,
    };
  };

  if (Array.isArray(value)) {
    return value.map(normalizeItem).filter((item): item is CompComponent => item !== null);
  }

  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed)
        ? parsed.map(normalizeItem).filter((item): item is CompComponent => item !== null)
        : [];
    } catch {
      return [];
    }
  }

  return [];
}

function extractStructures(payload: any): any[] {
  return extractListPayload(payload);
}

function StructureCard({ structure, onEdit, onDelete, isDeleting }: { structure: any; onEdit: () => void; onDelete: () => void; isDeleting: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const components = normalizeComponents(structure?.components);
  const total = components.reduce((s, c) => s + (c.annualAmount ?? 0), 0);

  return (
    <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="ia-card p-5">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="text-sm font-bold text-navy-800">{structure.name}</h3>
          {structure.grade && <div className="text-xs text-surface-400 mt-0.5">Grade: {structure.grade}</div>}
        </div>
        <div className="flex items-center gap-1">
          <button onClick={onDelete} disabled={isDeleting} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 disabled:opacity-50 disabled:cursor-not-allowed">
            {isDeleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
          </button>
          <button onClick={onEdit} className="p-1.5 rounded-lg hover:bg-surface-100 text-surface-400">
            <Edit3 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="text-xs text-surface-400">CTC Range</div>
          <div className="text-sm font-semibold text-navy-700">
            ₹ {Number(structure.minCtc).toLocaleString('en-IN')} – ₹ {Number(structure.maxCtc).toLocaleString('en-IN')}
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs text-surface-400">Total components</div>
          <div className="text-sm font-semibold text-navy-700">₹ {total.toLocaleString('en-IN')}</div>
        </div>
      </div>
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between text-xs font-medium text-surface-500 hover:text-navy-700 transition-colors"
      >
        <span>{components.length} components</span>
        {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
      </button>
      <AnimatePresence>
        {expanded && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
            className="mt-3 space-y-1.5 overflow-hidden">
            {components.map((c, i) => {
              const tcfg = COMPONENT_TYPE_CONFIG[c.type] ?? COMPONENT_TYPE_CONFIG.FIXED;
              return (
                <div key={i} className="flex items-center justify-between text-xs p-2 bg-surface-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <span className={cn('px-1.5 py-0.5 rounded font-medium', tcfg.bg, tcfg.color)}>{tcfg.label}</span>
                    <span className="font-medium text-navy-700">{c.name}</span>
                    {!c.taxable && <span className="text-green-600 bg-green-50 px-1.5 py-0.5 rounded">Tax-free</span>}
                  </div>
                  <span className="font-semibold text-navy-800">₹ {Number(c.annualAmount).toLocaleString('en-IN')}</span>
                </div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function CreateStructureModal({
  onClose,
  initialData,
  companyId,
  compensationQueryKey,
}: {
  onClose: () => void;
  initialData?: any;
  companyId?: string;
  compensationQueryKey: (string | undefined)[];
}) {
  const queryClient = useQueryClient();
  const initialComponents = normalizeComponents(initialData?.components);
  const [form, setForm] = useState({
    name: initialData?.name ?? '',
    grade: initialData?.grade ?? '',
    minCtc: initialData?.minCtc?.toString?.() ?? '',
    maxCtc: initialData?.maxCtc?.toString?.() ?? '',
  });
  const [components, setComponents] = useState<CompComponent[]>(
    initialComponents.length ? initialComponents : DEFAULT_COMPONENTS,
  );

  const updateComp = (i: number, field: keyof CompComponent, value: any) => {
    setComponents(prev => prev.map((c, idx) => idx === i ? { ...c, [field]: value } : c));
  };
  const addComp = () => setComponents(prev => [...prev, { name: 'New Component', type: 'FIXED', annualAmount: 0, taxable: true }]);
  const removeComp = (i: number) => setComponents(prev => prev.filter((_, idx) => idx !== i));

  const totalCtc = components.reduce((s, c) => s + (Number(c.annualAmount) || 0), 0);

  const saveMutation = useMutation({
    mutationFn: (payload: any) => (
      initialData?.id
        ? apiClient.put(`/offers/compensation/${initialData.id}${companyId ? `?companyId=${encodeURIComponent(companyId)}` : ''}`, payload)
        : apiClient.post(`/offers/compensation${companyId ? `?companyId=${encodeURIComponent(companyId)}` : ''}`, payload)
    ),
    onSuccess: async (response: any) => {
      const savedStructure = normalizeCompensationStructureRecord(response?.data ?? response ?? null);
      persistPendingCompensationStructure(savedStructure);

      queryClient.setQueryData(compensationQueryKey, (current: any) => {
        const currentList = extractStructures(current);
        if (!savedStructure?.id) return current;

        const nextList = initialData?.id
          ? currentList.map((item: any) => (item?.id === savedStructure.id ? { ...item, ...savedStructure } : item))
          : [savedStructure, ...currentList.filter((item: any) => item?.id !== savedStructure.id)];

        return replaceListPayload(current, nextList);
      });
      toast.success(initialData?.id ? 'Compensation structure updated' : 'Compensation structure created');
      await queryClient.invalidateQueries({ queryKey: compensationQueryKey, refetchType: 'all' });
      onClose();
    },
    onError: () => toast.error(initialData?.id ? 'Failed to update structure' : 'Failed to create structure'),
  });

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl p-6 my-8">
        <h3 className="text-base font-bold text-navy-900 mb-4">
          {initialData?.id ? 'Edit Compensation Structure' : 'New Compensation Structure'}
        </h3>

        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label className="text-xs font-semibold text-surface-600 mb-1 block">Structure Name *</label>
            <input className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-navy-400" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Mid-level Engineer" />
          </div>
          <div>
            <label className="text-xs font-semibold text-surface-600 mb-1 block">Grade / Band</label>
            <input className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-navy-400" value={form.grade} onChange={e => setForm(f => ({ ...f, grade: e.target.value }))} placeholder="e.g. L3" />
          </div>
          <div>
            <label className="text-xs font-semibold text-surface-600 mb-1 block">Min CTC (₹)</label>
            <input type="number" className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-navy-400" value={form.minCtc} onChange={e => setForm(f => ({ ...f, minCtc: e.target.value }))} placeholder="400000" />
          </div>
          <div>
            <label className="text-xs font-semibold text-surface-600 mb-1 block">Max CTC (₹)</label>
            <input type="number" className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-navy-400" value={form.maxCtc} onChange={e => setForm(f => ({ ...f, maxCtc: e.target.value }))} placeholder="800000" />
          </div>
        </div>

        {/* Components */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-bold text-surface-600">Salary Components</label>
            <div className="flex items-center gap-2 text-xs text-navy-700 font-semibold">
              Total: ₹ {totalCtc.toLocaleString('en-IN')}
            </div>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {components.map((comp, i) => (
              <div key={i} className="flex items-center gap-2 p-2 bg-surface-50 rounded-lg">
                <input className="flex-1 text-xs border border-surface-200 rounded px-2 py-1.5 outline-none min-w-0" value={comp.name} onChange={e => updateComp(i, 'name', e.target.value)} placeholder="Component name" />
                <select className="text-xs border border-surface-200 rounded px-1.5 py-1.5 outline-none" value={comp.type} onChange={e => updateComp(i, 'type', e.target.value)}>
                  <option value="FIXED">Fixed</option>
                  <option value="VARIABLE">Variable</option>
                  <option value="BENEFIT">Benefit</option>
                </select>
                <input type="number" className="w-28 text-xs border border-surface-200 rounded px-2 py-1.5 outline-none" value={comp.annualAmount || ''} onChange={e => updateComp(i, 'annualAmount', Number(e.target.value))} placeholder="Annual ₹" />
                <label className="flex items-center gap-1 cursor-pointer text-xs text-surface-500 whitespace-nowrap">
                  <input type="checkbox" checked={comp.taxable} onChange={e => updateComp(i, 'taxable', e.target.checked)} className="rounded" />
                  Taxable
                </label>
                <button onClick={() => removeComp(i)} className="text-red-400 hover:text-red-600 p-0.5 shrink-0"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
          <button onClick={addComp} className="mt-2 flex items-center gap-1.5 text-xs text-navy-600 hover:text-navy-800 font-medium">
            <PlusCircle className="w-3.5 h-3.5" /> Add Component
          </button>
        </div>

        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-2 text-sm border border-surface-200 rounded-xl hover:bg-surface-50">Cancel</button>
          <button
            onClick={() => saveMutation.mutate({ ...form, minCtc: Number(form.minCtc), maxCtc: Number(form.maxCtc), components })}
            disabled={!form.name || saveMutation.isPending}
            className="flex-1 py-2 text-sm btn-primary flex items-center justify-center gap-2 disabled:opacity-40"
          >
            {saveMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            {initialData?.id ? 'Save Changes' : 'Create Structure'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

export default function CompensationPage() {
  const [showCreate, setShowCreate] = useState(false);
  const [editingStructure, setEditingStructure] = useState<any>(null);
  const [pendingStructure, setPendingStructure] = useState<any>(null);
  const { data: profileResponse, isLoading: profileLoading } = useMyUserProfile();
  const userData = (profileResponse as any)?.data ?? profileResponse ?? {};
  const companyId =
    userData?.employerProfile?.companyId ??
    userData?.recruiterProfile?.companyId ??
    undefined;
  const compensationQueryKey: (string | undefined)[] = ['compensation-structures', companyId ?? 'auto'];

  const { data, isLoading, isError } = useQuery({
    queryKey: compensationQueryKey,
    queryFn: () => apiClient.get(`/offers/compensation${companyId ? `?companyId=${encodeURIComponent(companyId)}` : ''}`),
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    enabled: !profileLoading,
  });

  const fetchedStructures = extractStructures(data);
  const structures = mergeCompensationStructures(fetchedStructures, pendingStructure);
  const queryClient = useQueryClient();

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiClient.delete(`/offers/compensation/${id}${companyId ? `?companyId=${encodeURIComponent(companyId)}` : ''}`),
    onSuccess: async (_response, deletedId) => {
      clearPendingCompensationStructure(deletedId);
      setPendingStructure((current: any) => (current?.id === deletedId ? null : current));
      queryClient.setQueryData(compensationQueryKey, (current: any) => {
        const currentList = extractStructures(current);
        const nextList = currentList.filter((structure) => structure?.id !== deletedId);
        return replaceListPayload(current, nextList);
      });
      toast.success('Compensation structure deleted');
      await queryClient.invalidateQueries({ queryKey: compensationQueryKey, refetchType: 'all' });
    },
    onError: (error: any) => toast.error(extractApiErrorMessage(error) || 'Failed to delete compensation structure'),
  });

  useEffect(() => {
    setPendingStructure(readPendingCompensationStructure());
  }, []);

  useEffect(() => {
    if (!pendingStructure?.id) return;

    const isPersistedInList = fetchedStructures.some((structure) => structure?.id === pendingStructure.id);
    if (!isPersistedInList) return;

    clearPendingCompensationStructure(pendingStructure.id);
    setPendingStructure(null);
  }, [fetchedStructures, pendingStructure]);

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-navy-900">Compensation Structures</h1>
          <p className="text-sm text-surface-500 mt-0.5">Define salary bands and component breakdowns</p>
        </div>
        <button onClick={() => { setEditingStructure(null); setShowCreate(true); }} className="btn-primary flex items-center gap-2 text-sm px-4 py-2">
          <Plus className="w-4 h-4" /> New Structure
        </button>
      </div>

      {isLoading || profileLoading ? (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="w-5 h-5 animate-spin text-surface-400" />
        </div>
      ) : structures.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {structures.map(s => (
            <StructureCard
              key={s.id}
              structure={s}
              isDeleting={deleteMutation.isPending && deleteMutation.variables === s.id}
              onEdit={() => { setEditingStructure(s); setShowCreate(true); }}
              onDelete={() => {
                if (!window.confirm(`Delete "${s.name}"?`)) return;
                deleteMutation.mutate(s.id);
              }}
            />
          ))}
        </div>
      ) : isError ? (
        <div className="ia-card flex flex-col items-center justify-center p-12 text-center">
          <CreditCard className="w-10 h-10 text-surface-300 mb-3" />
          <p className="text-sm font-medium text-navy-800">Failed to load compensation structures</p>
          <p className="text-xs text-surface-500 mt-1">Please refresh and try again.</p>
        </div>
      ) : (
        <div className="ia-card flex flex-col items-center justify-center p-12 text-center">
          <CreditCard className="w-10 h-10 text-surface-300 mb-3" />
          <p className="text-sm font-medium text-navy-800">No compensation structures</p>
          <p className="text-xs text-surface-500 mt-1">Create salary bands with component breakdowns for your offer letters</p>
          <button onClick={() => { setEditingStructure(null); setShowCreate(true); }} className="btn-primary mt-4 text-sm px-4 py-2 inline-flex items-center gap-2">
            <Plus className="w-4 h-4" /> Create Structure
          </button>
        </div>
      )}

      {showCreate && (
        <CreateStructureModal
          companyId={companyId}
          compensationQueryKey={compensationQueryKey}
          initialData={editingStructure}
          onClose={() => {
            setShowCreate(false);
            setEditingStructure(null);
          }}
        />
      )}
    </>
  );
}
