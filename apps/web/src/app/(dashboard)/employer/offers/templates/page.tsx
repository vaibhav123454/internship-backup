'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FileText, Plus, Copy, Trash2, Edit3, ChevronRight, Star, Loader2, MoreVertical, Tag, Clock, Archive } from 'lucide-react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { clearPendingOfferTemplate, mergeOfferTemplates, readPendingOfferTemplate } from '../template-cache';
import {
  OFFER_TEMPLATE_CATEGORIES,
  OFFER_TEMPLATE_CATEGORY_CONFIG,
  normalizeOfferTemplateCategory,
} from '../template-categories';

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

function useTemplates() {
  return useQuery({
    queryKey: ['offer-templates'],
    queryFn: () => apiClient.get('/offers/templates'),
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });
}

function extractTemplates(payload: any): any[] {
  return extractListPayload(payload).map((template) => ({
    ...template,
    category: normalizeOfferTemplateCategory(template?.category),
  }));
}

function formatTemplateDate(value: unknown) {
  if (!value) return 'Recently updated';
  const parsed = new Date(String(value));
  if (Number.isNaN(parsed.getTime())) return 'Recently updated';
  return parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function TemplateCard({ template, onClone, onDelete }: { template: any; onClone: () => void; onDelete: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const cat = OFFER_TEMPLATE_CATEGORY_CONFIG[normalizeOfferTemplateCategory(template?.category)] ?? OFFER_TEMPLATE_CATEGORY_CONFIG.STANDARD;
  const usageCount = Number(template?._count?.offerLetters ?? 0);
  const templateName = String(template?.name ?? 'Untitled Template');
  const version = Number.isFinite(Number(template?.currentVersion)) ? Number(template.currentVersion) : 1;

  return (
    <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
      className="ia-card p-5 flex flex-col gap-4 hover:shadow-md transition-shadow relative group">
      <div className="relative z-10 flex items-start justify-between gap-2">
        <div className="w-10 h-10 rounded-xl bg-navy-50 flex items-center justify-center shrink-0">
          <FileText className="w-5 h-5 text-navy-600" />
        </div>
        <div className="relative">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="p-1.5 rounded-lg hover:bg-surface-100 text-surface-400 transition-colors">
            <MoreVertical className="w-4 h-4" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-8 z-20 bg-white rounded-xl shadow-xl border border-surface-200 py-1 w-44">
              <Link href={`/employer/offers/templates/new?edit=${template.id}`}
                className="flex items-center gap-2 px-3 py-2 text-sm text-navy-700 hover:bg-surface-50 transition-colors">
                <Edit3 className="w-3.5 h-3.5" /> Edit Template
              </Link>
              <button onClick={() => { onClone(); setMenuOpen(false); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-navy-700 hover:bg-surface-50 transition-colors">
                <Copy className="w-3.5 h-3.5" /> Clone
              </button>
              <div className="border-t border-surface-100 my-1" />
              <button onClick={() => { onDelete(); setMenuOpen(false); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors">
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="relative z-10 flex-1">
        <div className="flex items-center gap-2 mb-1">
          <h3 className="text-sm font-bold text-navy-800 line-clamp-1">{templateName}</h3>
          {template.isDefault && <Star className="w-3.5 h-3.5 text-amber-500 fill-current shrink-0" />}
        </div>
        {template.description && (
          <p className="text-xs text-surface-500 line-clamp-2 mb-2">{template.description}</p>
        )}
        <div className="flex items-center gap-2 flex-wrap">
          <span className={cn('text-xs font-medium px-2 py-0.5 rounded-full', cat.bg, cat.color)}>
            {cat.label}
          </span>
          {!template.isActive && (
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-surface-100 text-surface-500 flex items-center gap-1">
              <Archive className="w-3 h-3" /> Inactive
            </span>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="relative z-10 flex items-center justify-between pt-3 border-t border-surface-100">
        <div className="flex items-center gap-3 text-xs text-surface-500">
          <span className="flex items-center gap-1">
            <Tag className="w-3 h-3" /> v{version}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {formatTemplateDate(template?.updatedAt)}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-surface-500">{usageCount} offer{usageCount !== 1 ? 's' : ''}</span>
          <button
            onClick={onDelete}
            className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-700 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete
          </button>
          <Link
            href={`/employer/offers/templates/new?edit=${template.id}`}
            className="text-xs font-semibold text-navy-700 hover:text-crimson-600 transition-colors"
          >
            Open
          </Link>
        </div>
      </div>
    </motion.div>
  );
}

export default function TemplateLibraryPage() {
  const { data, isLoading, isError } = useTemplates();
  const queryClient = useQueryClient();
  const [pendingTemplate, setPendingTemplate] = useState<any>(null);
  const fetchedTemplates = extractTemplates(data);
  const templates = mergeOfferTemplates(fetchedTemplates, pendingTemplate);
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  useEffect(() => {
    setPendingTemplate(readPendingOfferTemplate());
  }, []);

  useEffect(() => {
    if (!pendingTemplate?.id) return;

    const isPersistedInList = fetchedTemplates.some((template) => template?.id === pendingTemplate.id);
    if (!isPersistedInList) return;

    clearPendingOfferTemplate(pendingTemplate.id);
    setPendingTemplate(null);
  }, [fetchedTemplates, pendingTemplate]);

  const cloneMutation = useMutation({
    mutationFn: (id: string) => apiClient.post(`/offers/templates/${id}/clone`, {}),
    onSuccess: () => { toast.success('Template cloned successfully'); queryClient.invalidateQueries({ queryKey: ['offer-templates'] }); },
    onError: () => toast.error('Failed to clone template'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/offers/templates/${id}`),
    onSuccess: (_response, deletedId) => {
      toast.success('Template deleted');
      clearPendingOfferTemplate(deletedId);
      queryClient.setQueryData(['offer-templates'], (current: any) => {
        const currentList = extractTemplates(current);
        const nextList = currentList.filter((template) => template?.id !== deletedId);

        if (Array.isArray(current)) return nextList;
        if (Array.isArray(current?.data)) return { ...current, data: nextList };
        if (Array.isArray(current?.items)) return { ...current, items: nextList };
        if (Array.isArray(current?.results)) return { ...current, results: nextList };
        return nextList;
      });
      queryClient.invalidateQueries({ queryKey: ['offer-templates'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Cannot delete template in use'),
  });

  const filtered = categoryFilter === 'ALL'
    ? templates
    : templates.filter((t) => normalizeOfferTemplateCategory(t?.category) === categoryFilter);

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-navy-900">Template Library</h1>
          <p className="text-sm text-surface-500 mt-0.5">Manage and reuse offer letter templates</p>
        </div>
        <Link href="/employer/offers/templates/new" className="btn-primary flex items-center gap-2 text-sm px-4 py-2">
          <Plus className="w-4 h-4" /> New Template
        </Link>
      </div>

      {/* Category filter */}
      <div className="flex items-center gap-2 mb-5 overflow-x-auto pb-1">
        {['ALL', ...OFFER_TEMPLATE_CATEGORIES].map(cat => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={cn('px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors',
              categoryFilter === cat
                ? 'bg-navy-800 text-white'
                : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
            )}>
            {cat === 'ALL' ? 'All Categories' : OFFER_TEMPLATE_CATEGORY_CONFIG[cat as keyof typeof OFFER_TEMPLATE_CATEGORY_CONFIG]?.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="w-5 h-5 animate-spin text-surface-400" />
        </div>
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(template => (
            <TemplateCard
              key={template.id}
              template={template}
              onClone={() => cloneMutation.mutate(template.id)}
              onDelete={() => {
                if (confirm(`Delete "${template.name}"?`)) deleteMutation.mutate(template.id);
              }}
            />
          ))}
        </div>
      ) : isError ? (
        <div className="ia-card flex flex-col items-center justify-center p-12 text-center">
          <FileText className="w-10 h-10 text-surface-300 mb-3" />
          <p className="text-sm font-medium text-navy-800">Failed to load templates</p>
          <p className="text-xs text-surface-500 mt-1">Please refresh and try again.</p>
        </div>
      ) : (
        <div className="ia-card flex flex-col items-center justify-center p-12 text-center">
          <FileText className="w-10 h-10 text-surface-300 mb-3" />
          <p className="text-sm font-medium text-navy-800">No templates yet</p>
          <p className="text-xs text-surface-500 mt-1">Create a reusable offer letter template</p>
          <Link href="/employer/offers/templates/new" className="btn-primary mt-4 text-sm px-4 py-2 inline-flex items-center gap-2">
            <Plus className="w-4 h-4" /> Create Template
          </Link>
        </div>
      )}
    </>
  );
}
