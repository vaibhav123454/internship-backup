'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, Plus, Star, ChevronRight, Search, X, CheckCircle2, Loader2, Pencil, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Pool {
  id: string;
  name: string;
  count: number;
  tags: string[];
  updated: string;
  color: string;
}

interface Candidate {
  id: string;
  name: string;
  college: string;
  score: number;
  skills: string[];
  avatar: string;
  starred: boolean;
}

const STORAGE_KEY = 'ia_pools';
const ACTIVE_POOL_KEY = 'ia_active_pool';

const INITIAL_POOLS: Pool[] = [
  { id: '1', name: 'SDE Intern Shortlist', count: 42, tags: ['React', 'Node.js'], updated: '2h ago', color: 'bg-blue-600' },
  { id: '2', name: 'Data Science Candidates', count: 28, tags: ['Python', 'ML'], updated: '1d ago', color: 'bg-purple-600' },
  { id: '3', name: 'Product Roles Pipeline', count: 15, tags: ['Product', 'MBA'], updated: '3d ago', color: 'bg-green-600' },
  { id: '4', name: 'Starred Profiles', count: 67, tags: ['Top talent'], updated: '5h ago', color: 'bg-amber-500' },
];

const INITIAL_CANDIDATES: Candidate[] = [
  { id: '1', name: 'Priya Sharma', college: 'IIT Bombay', score: 92, skills: ['React', 'Node.js'], avatar: 'PS', starred: false },
  { id: '2', name: 'Vikram Patel', college: 'BITS Pilani', score: 89, skills: ['Python', 'ML'], avatar: 'VP', starred: false },
  { id: '3', name: 'Anjali Singh', college: 'IIM Ahmedabad', score: 95, skills: ['Product', 'Analytics'], avatar: 'AS', starred: true },
  { id: '4', name: 'Kavya Menon', college: 'VIT Vellore', score: 85, skills: ['Figma', 'React'], avatar: 'KM', starred: false },
  { id: '5', name: 'Rahul Verma', college: 'NIT Trichy', score: 91, skills: ['Node.js', 'TypeScript'], avatar: 'RV', starred: false },
  { id: '6', name: 'Sneha Iyer', college: 'IISc Bengaluru', score: 94, skills: ['Python', 'Deep Learning'], avatar: 'SI', starred: true },
];

const POOL_COLORS = ['bg-blue-600', 'bg-purple-600', 'bg-green-600', 'bg-amber-500', 'bg-crimson-500', 'bg-indigo-600'];

function loadPools() {
  if (typeof window === 'undefined') return INITIAL_POOLS;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : INITIAL_POOLS;
  } catch {
    return INITIAL_POOLS;
  }
}

function loadActivePoolId(defaultId: string) {
  if (typeof window === 'undefined') return defaultId;
  return localStorage.getItem(ACTIVE_POOL_KEY) ?? defaultId;
}

function normaliseTags(value: string) {
  return value
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);
}

export default function TalentPoolsPage() {
  const [pools, setPools] = useState<Pool[]>(() => loadPools());
  const [activePoolId, setActivePoolId] = useState(() => loadActivePoolId(INITIAL_POOLS[0].id));
  const [candidates, setCandidates] = useState<Candidate[]>(INITIAL_CANDIDATES);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingPool, setEditingPool] = useState<Pool | null>(null);
  const [deletePoolId, setDeletePoolId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState('');
  const [search, setSearch] = useState('');
  const [poolForm, setPoolForm] = useState({ name: '', tags: '' });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pools));
  }, [pools]);

  useEffect(() => {
    localStorage.setItem(ACTIVE_POOL_KEY, activePoolId);
  }, [activePoolId]);

  useEffect(() => {
    if (!pools.some((pool) => pool.id === activePoolId) && pools[0]) {
      setActivePoolId(pools[0].id);
    }
  }, [activePoolId, pools]);

  const activePool = pools.find((pool) => pool.id === activePoolId) ?? pools[0];

  const filteredCandidates = useMemo(() => {
    if (!activePool) return [];

    const searchTerm = search.trim().toLowerCase();
    const poolTags = activePool.tags.map((tag) => tag.toLowerCase());

    return candidates.filter((candidate) => {
      const searchable = [candidate.name, candidate.college, ...candidate.skills].join(' ').toLowerCase();
      const matchesSearch = !searchTerm || searchable.includes(searchTerm);

      if (activePool.name.toLowerCase().includes('starred')) {
        return matchesSearch && candidate.starred;
      }

      if (poolTags.includes('top talent')) {
        return matchesSearch && candidate.score >= 90;
      }

      if (!poolTags.length) return matchesSearch;

      const candidateSkills = candidate.skills.map((skill) => skill.toLowerCase());
      const matchesPool = poolTags.some((tag) => candidateSkills.some((skill) => skill.includes(tag) || tag.includes(skill)));
      return matchesSearch && matchesPool;
    });
  }, [activePool, candidates, search]);

  const poolsWithCounts = useMemo(
    () =>
      pools.map((pool) => {
        const poolTags = pool.tags.map((tag) => tag.toLowerCase());
        const count = candidates.filter((candidate) => {
          if (pool.name.toLowerCase().includes('starred')) return candidate.starred;
          if (poolTags.includes('top talent')) return candidate.score >= 90;
          if (!poolTags.length) return true;

          const candidateSkills = candidate.skills.map((skill) => skill.toLowerCase());
          return poolTags.some((tag) => candidateSkills.some((skill) => skill.includes(tag) || tag.includes(skill)));
        }).length;

        return { ...pool, count };
      }),
    [candidates, pools]
  );

  const activePoolView = poolsWithCounts.find((pool) => pool.id === activePoolId) ?? poolsWithCounts[0];

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(''), 2500);
  };

  const resetForm = () => setPoolForm({ name: '', tags: '' });

  const handleCreatePool = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!poolForm.name.trim()) return;

    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 500));

    const pool: Pool = {
      id: Date.now().toString(),
      name: poolForm.name.trim(),
      count: 0,
      tags: normaliseTags(poolForm.tags),
      updated: 'just now',
      color: POOL_COLORS[pools.length % POOL_COLORS.length],
    };

    setPools((prev) => [pool, ...prev]);
    setActivePoolId(pool.id);
    setLoading(false);
    setShowCreateModal(false);
    resetForm();
    showToast(`Pool "${pool.name}" created`);
  };

  const handleEditPool = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editingPool || !poolForm.name.trim()) return;

    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 400));

    setPools((prev) =>
      prev.map((pool) =>
        pool.id === editingPool.id
          ? {
              ...pool,
              name: poolForm.name.trim(),
              tags: normaliseTags(poolForm.tags),
              updated: 'just now',
            }
          : pool
      )
    );

    setLoading(false);
    setEditingPool(null);
    resetForm();
    showToast('Pool updated');
  };

  const handleDeletePool = async () => {
    if (!deletePoolId) return;

    const pool = pools.find((item) => item.id === deletePoolId);
    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 350));

    const nextPools = pools.filter((item) => item.id !== deletePoolId);
    setPools(nextPools);
    if (activePoolId === deletePoolId && nextPools[0]) {
      setActivePoolId(nextPools[0].id);
    }

    setLoading(false);
    setDeletePoolId(null);
    showToast(`Pool "${pool?.name ?? ''}" deleted`);
  };

  const toggleStar = (id: string) => {
    setCandidates((prev) => prev.map((candidate) => (candidate.id === id ? { ...candidate, starred: !candidate.starred } : candidate)));
  };

  const openEditModal = (pool: Pool) => {
    setEditingPool(pool);
    setPoolForm({ name: pool.name, tags: pool.tags.join(', ') });
  };

  const closeModals = () => {
    setShowCreateModal(false);
    setEditingPool(null);
    setDeletePoolId(null);
    resetForm();
  };

  return (
    <>
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-6 right-6 z-50 flex items-center gap-2 rounded-xl bg-green-600 px-4 py-3 text-sm font-semibold text-white shadow-lg"
          >
            <CheckCircle2 className="w-4 h-4" />
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {(showCreateModal || editingPool) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onClick={closeModals}
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mb-5 flex items-center justify-between">
                <h3 className="text-base font-bold text-navy-900">{editingPool ? 'Edit Pool' : 'Create New Pool'}</h3>
                <button onClick={closeModals} className="rounded-lg p-1.5 hover:bg-surface-100">
                  <X className="w-4 h-4 text-surface-400" />
                </button>
              </div>
              <form onSubmit={editingPool ? handleEditPool : handleCreatePool} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-surface-700">Pool Name *</label>
                  <input
                    value={poolForm.name}
                    onChange={(event) => setPoolForm((prev) => ({ ...prev, name: event.target.value }))}
                    required
                    placeholder="e.g. Frontend Engineers"
                    className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-surface-700">Technologies / Tags</label>
                  <input
                    value={poolForm.tags}
                    onChange={(event) => setPoolForm((prev) => ({ ...prev, tags: event.target.value }))}
                    placeholder="React, TypeScript, Node.js"
                    className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400"
                  />
                </div>
                <button type="submit" disabled={loading} className="btn-primary flex w-full items-center justify-center gap-2 text-sm">
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {editingPool ? 'Saving...' : 'Creating...'}
                    </>
                  ) : editingPool ? (
                    'Save Changes'
                  ) : (
                    'Create Pool'
                  )}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {deletePoolId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onClick={closeModals}
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl"
              onClick={(event) => event.stopPropagation()}
            >
              <h3 className="text-base font-bold text-navy-900">Delete Pool</h3>
              <p className="mt-2 text-sm text-surface-500">This will remove the selected talent pool from the page.</p>
              <div className="mt-6 flex items-center justify-end gap-3">
                <button type="button" onClick={closeModals} className="btn-secondary text-sm">
                  Cancel
                </button>
                <button type="button" onClick={handleDeletePool} disabled={loading} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60">
                  {loading ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-navy-900">Talent Pools</h1>
          <p className="mt-0.5 text-sm text-surface-500">Organize and track promising candidates</p>
        </div>
        <button onClick={() => setShowCreateModal(true)} className="btn-primary flex items-center gap-2 text-sm">
          <Plus className="w-4 h-4" /> New Pool
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="space-y-3">
          {poolsWithCounts.map((pool, index) => (
            <motion.div
              key={pool.id}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.06 }}
              className={cn('ia-card p-4 transition-shadow hover:shadow-md', activePoolView?.id === pool.id && 'ring-2 ring-navy-800')}
            >
              <button onClick={() => setActivePoolId(pool.id)} className="w-full text-left">
                <div className="flex items-center gap-3">
                  <div className={cn('flex h-9 w-9 items-center justify-center rounded-xl text-white', pool.color)}>
                    <Users className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-navy-800">{pool.name}</div>
                    <div className="text-xs text-surface-500">{pool.count} candidates · {pool.updated}</div>
                  </div>
                  <ChevronRight className="w-4 h-4 shrink-0 text-surface-300" />
                </div>
              </button>

              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {pool.tags.map((tag) => (
                  <span key={tag} className="rounded-full bg-surface-100 px-2 py-0.5 text-xs text-surface-500">
                    {tag}
                  </span>
                ))}
              </div>

              <div className="mt-3 flex items-center gap-2">
                <button type="button" onClick={() => openEditModal(pool)} className="inline-flex items-center gap-1.5 rounded-lg border border-surface-200 px-3 py-1.5 text-xs font-semibold text-surface-600 hover:bg-surface-50">
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button type="button" onClick={() => setDeletePoolId(pool.id)} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50">
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="ia-card xl:col-span-2">
          <div className="flex items-center justify-between border-b border-surface-100 p-4">
            <div>
              <h2 className="text-base font-bold text-navy-800">{activePoolView?.name}</h2>
              <p className="text-xs text-surface-500">
                {activePoolView?.count ?? 0} candidates
                {activePoolView?.tags?.length ? ` · Filtered by ${activePoolView.tags.join(', ')}` : ''}
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-surface-200 bg-surface-50 px-3 py-1.5">
              <Search className="w-3.5 h-3.5 text-surface-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="w-36 bg-transparent text-sm outline-none placeholder:text-surface-400"
                placeholder="Search pool..."
              />
            </div>
          </div>

          <div className="divide-y divide-surface-50">
            {filteredCandidates.length === 0 ? (
              <div className="p-8 text-center text-sm text-surface-400">
                No matching candidates found for this pool.
              </div>
            ) : (
              filteredCandidates.map((candidate, index) => (
                <motion.div
                  key={candidate.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: index * 0.05 }}
                  className="flex items-center gap-4 p-4 transition-colors hover:bg-surface-50"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy-700 text-xs font-bold text-white">
                    {candidate.avatar}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-navy-800">{candidate.name}</div>
                    <div className="text-xs text-surface-500">{candidate.college}</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {candidate.skills.map((skill) => (
                      <span key={skill} className="rounded-full bg-surface-100 px-2 py-0.5 text-xs text-surface-600">
                        {skill}
                      </span>
                    ))}
                  </div>
                  <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-bold text-green-700">{candidate.score}%</span>
                  <button onClick={() => toggleStar(candidate.id)} className="rounded-lg p-1.5 transition-colors hover:bg-amber-50">
                    <Star className={cn('w-4 h-4 transition-colors', candidate.starred ? 'fill-amber-400 text-amber-400' : 'text-surface-300 hover:text-amber-400')} />
                  </button>
                </motion.div>
              ))
            )}
          </div>
        </div>
      </div>
    </>
  );
}
