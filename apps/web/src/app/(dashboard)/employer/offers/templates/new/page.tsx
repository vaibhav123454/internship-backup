'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence, Reorder } from 'framer-motion';
import {
  ChevronLeft, Eye, Save, Settings, GripVertical, ToggleLeft, ToggleRight,
  Type, Table2, FileText, AlignLeft, Pen, Hash, PlusCircle, Trash2,
  ChevronDown, ChevronUp, Loader2, Sparkles, Lock, Unlock, Copy, Bold, Italic
} from 'lucide-react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { normalizeOfferTemplateRecord, persistPendingOfferTemplate } from '../../template-cache';
import { OFFER_TEMPLATE_CATEGORIES, normalizeOfferTemplateCategory } from '../../template-categories';

// ── Types ──────────────────────────────────────────────────────────────────

type BlockType = 'header' | 'meta' | 'text' | 'details_table' | 'clause' | 'signature' | 'footer';

interface TableRow { label: string; value: string; }
interface Block {
  id: string;
  type: BlockType;
  visible: boolean;
  locked?: boolean;
  data: {
    title?: string;
    subtitle?: string;
    companyName?: string;
    logoUrl?: string;
    date?: string;
    refNumber?: string;
    recipientLabel?: string;
    content?: string;
    rows?: TableRow[];
    heading?: string;
    condition?: string;  // placeholder key that must be truthy
    signatories?: Array<{ label: string; name: string; designation: string }>;
    align?: 'left' | 'center' | 'right';
    italic?: boolean;
    bold?: boolean;
  };
}

const BLOCK_ICONS: Record<BlockType, any> = {
  header: Hash,
  meta: FileText,
  text: AlignLeft,
  details_table: Table2,
  clause: Lock,
  signature: Pen,
  footer: Type,
};

const BLOCK_LABELS: Record<BlockType, string> = {
  header: 'Header',
  meta: 'Offer Meta',
  text: 'Text / Greeting',
  details_table: 'Details Table',
  clause: 'Clause',
  signature: 'Signature Block',
  footer: 'Footer',
};

const DEFAULT_BLOCKS: Block[] = [
  {
    id: 'blk-header', type: 'header', visible: true, locked: true,
    data: {
      companyName: '{{company_name}}',
      subtitle: 'CONFIDENTIAL OFFER LETTER',
      align: 'center',
    },
  },
  {
    id: 'blk-meta', type: 'meta', visible: true,
    data: {
      date: '{{offer_date}}',
      refNumber: '{{reference_number}}',
      recipientLabel: 'To,',
    },
  },
  {
    id: 'blk-greeting', type: 'text', visible: true,
    data: {
      content: 'Dear {{candidate_name}},\n\nWe are delighted to offer you the position of <strong>{{designation}}</strong> at {{company_name}}. This letter sets out the terms of your employment with us, subject to the conditions detailed herein.',
    },
  },
  {
    id: 'blk-details', type: 'details_table', visible: true,
    data: {
      heading: 'Offer Details',
      rows: [
        { label: 'Designation', value: '{{designation}}' },
        { label: 'Department', value: '{{department}}' },
        { label: 'Date of Joining', value: '{{joining_date}}' },
        { label: 'Work Location', value: '{{location}}' },
        { label: 'Work Mode', value: '{{work_mode}}' },
        { label: 'Annual CTC', value: '{{ctc_formatted}}' },
        { label: 'Reporting To', value: '{{reporting_to}}' },
      ],
    },
  },
  {
    id: 'blk-probation', type: 'clause', visible: true,
    data: {
      heading: 'Probation Period',
      content: 'You will be on a probation period of <strong>{{probation_days}} days</strong> from the date of joining. Your employment may be terminated during this period with {{notice_period_days}} days\' notice.',
      condition: 'probation_days',
    },
  },
  {
    id: 'blk-remote', type: 'clause', visible: true,
    data: {
      heading: 'Remote Work Policy',
      content: 'This position is approved for <strong>{{work_mode}}</strong> work. Specific arrangements regarding remote work will be discussed with your manager during onboarding.',
      condition: 'is_remote',
    },
  },
  {
    id: 'blk-nextsteps', type: 'text', visible: true,
    data: {
      heading: 'Next Steps',
      content: 'Please sign and return this letter by <strong>{{expiry_date}}</strong> to confirm your acceptance. Should you have any questions, please reach out to our HR team.',
    },
  },
  {
    id: 'blk-signature', type: 'signature', visible: true, locked: true,
    data: {
      signatories: [
        { label: 'For & On behalf of', name: '{{hr_signatory_name}}', designation: 'HR Manager' },
        { label: 'Accepted by', name: '{{candidate_name}}', designation: 'Date: ___________' },
      ],
    },
  },
  {
    id: 'blk-footer', type: 'footer', visible: true, locked: true,
    data: {
      content: '{{company_name}} • {{company_address}} • This document is confidential.',
      align: 'center',
      italic: true,
    },
  },
];

const PLACEHOLDER_HELP: Array<{ key: string; description: string }> = [
  { key: '{{candidate_name}}', description: 'Full name of candidate' },
  { key: '{{designation}}', description: 'Job title / role' },
  { key: '{{department}}', description: 'Department name' },
  { key: '{{joining_date}}', description: 'Date of joining (formatted)' },
  { key: '{{company_name}}', description: 'Employer company name' },
  { key: '{{location}}', description: 'Work location / office' },
  { key: '{{work_mode}}', description: 'Remote / Hybrid / On-site' },
  { key: '{{ctc_formatted}}', description: 'Annual CTC with ₹ symbol' },
  { key: '{{reporting_to}}', description: 'Manager / reporting person' },
  { key: '{{probation_days}}', description: 'Probation duration in days' },
  { key: '{{notice_period_days}}', description: 'Notice period in days' },
  { key: '{{expiry_date}}', description: 'Offer validity / expiry date' },
  { key: '{{reference_number}}', description: 'Auto-generated offer reference' },
  { key: '{{offer_date}}', description: 'Date offer letter is issued' },
  { key: '{{hr_signatory_name}}', description: 'Name of HR signatory' },
];

function normalizeLegacyBlock(block: any, index: number): Block {
  const type: BlockType = (
    block?.type === 'header' ||
    block?.type === 'meta' ||
    block?.type === 'text' ||
    block?.type === 'details_table' ||
    block?.type === 'clause' ||
    block?.type === 'signature' ||
    block?.type === 'footer'
  ) ? block.type : 'text';

  const legacyContent = block?.content;
  const data = block?.data && typeof block.data === 'object'
    ? block.data
    : {};

  if (type === 'text' || type === 'clause') {
    data.content = data.content ?? (typeof legacyContent === 'string' ? legacyContent : '');
    data.heading = data.heading ?? block?.title ?? block?.heading ?? '';
    if (type === 'clause') {
      data.condition = data.condition
        ?? (typeof block?.condition === 'string'
          ? block.condition
          : block?.condition?.field ?? '');
    }
  }

  if (type === 'details_table') {
    data.heading = data.heading ?? block?.title ?? block?.heading ?? '';
    data.rows = Array.isArray(data.rows)
      ? data.rows
      : Array.isArray(block?.rows)
        ? block.rows
        : [];
  }

  if (type === 'header' && legacyContent && typeof legacyContent === 'object') {
    data.companyName = data.companyName ?? '{{company_name}}';
    data.subtitle = data.subtitle ?? 'CONFIDENTIAL OFFER LETTER';
    data.align = data.align ?? 'center';
  }

  if (type === 'meta') {
    data.date = data.date ?? '{{offer_date}}';
    data.refNumber = data.refNumber ?? '{{reference_number}}';
    data.recipientLabel = data.recipientLabel ?? 'To,';
  }

  if (type === 'signature' && legacyContent && typeof legacyContent === 'object' && !Array.isArray(data.signatories)) {
    data.signatories = [
      { label: 'For & On behalf of', name: legacyContent.signerName ?? '{{hr_signatory_name}}', designation: legacyContent.signerTitle ?? 'HR Manager' },
      { label: 'Accepted by', name: '{{candidate_name}}', designation: legacyContent.showDate ? 'Date: ___________' : '' },
    ];
  }

  if (type === 'footer') {
    if (typeof legacyContent === 'string') {
      data.content = data.content ?? legacyContent;
    } else if (legacyContent && typeof legacyContent === 'object') {
      data.content = data.content ?? legacyContent.text ?? '';
    }
    data.align = data.align ?? 'center';
    data.italic = data.italic ?? true;
  }

  return {
    id: typeof block?.id === 'string' && block.id ? block.id : `blk-imported-${index}`,
    type,
    visible: block?.visible !== false,
    locked: !!block?.locked,
    data,
  };
}

function normalizeTemplateBlocks(value: unknown): Block[] {
  if (!Array.isArray(value)) return DEFAULT_BLOCKS;
  const normalized = value.map(normalizeLegacyBlock).filter(Boolean);
  return normalized.length > 0 ? normalized : DEFAULT_BLOCKS;
}

// ── Block Renderer ─────────────────────────────────────────────────────────

function renderContent(str: string = '') {
  return str.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}

function BlockPreview({ block }: { block: Block }) {
  if (!block.visible) return null;
  const { data } = block;

  switch (block.type) {
    case 'header':
      return (
        <div className={cn('py-6 px-8', data.align === 'center' && 'text-center')}>
          <div className="text-xl font-bold text-navy-900 tracking-wide">
            {data.companyName || 'Company Name'}
          </div>
          {data.subtitle && (
            <div className="text-xs font-semibold text-surface-500 tracking-widest mt-1 uppercase">
              {data.subtitle}
            </div>
          )}
          <div className="border-b-2 border-navy-800 mt-4" />
        </div>
      );

    case 'meta':
      return (
        <div className="px-8 py-3 flex justify-between text-xs text-surface-600">
          <div>
            <div><span className="font-semibold">Date:</span> {data.date || '{{offer_date}}'}</div>
            <div><span className="font-semibold">Ref:</span> {data.refNumber || '{{reference_number}}'}</div>
          </div>
          <div className="text-right text-surface-400 italic">{data.recipientLabel || 'To,'}</div>
        </div>
      );

    case 'text':
      return (
        <div className="px-8 py-3">
          {data.heading && <div className="text-sm font-bold text-navy-800 mb-2">{data.heading}</div>}
          <div
            className="text-sm text-navy-700 leading-relaxed whitespace-pre-line"
            dangerouslySetInnerHTML={{ __html: data.content ? renderContent(data.content) : '' }}
          />
        </div>
      );

    case 'details_table':
      return (
        <div className="px-8 py-3">
          {data.heading && <div className="text-sm font-bold text-navy-800 mb-3">{data.heading}</div>}
          <table className="w-full text-sm border-collapse">
            <tbody>
              {(data.rows ?? []).map((row, i) => (
                <tr key={i} className={i % 2 === 0 ? 'bg-surface-50' : 'bg-white'}>
                  <td className="py-2 px-3 font-semibold text-navy-700 w-1/3 border border-surface-200">{row.label}</td>
                  <td className="py-2 px-3 text-navy-600 border border-surface-200">{row.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );

    case 'clause':
      return (
        <div className="px-8 py-3">
          {data.condition && (
            <div className="text-xs text-amber-600 font-medium mb-1 flex items-center gap-1">
              <Lock className="w-3 h-3" /> Conditional: shows when <code className="bg-amber-50 px-1 rounded">{data.condition}</code> is set
            </div>
          )}
          {data.heading && <div className="text-sm font-bold text-navy-800 mb-1">{data.heading}</div>}
          <div
            className="text-sm text-navy-700 leading-relaxed border-l-2 border-navy-300 pl-3"
            dangerouslySetInnerHTML={{ __html: data.content ? renderContent(data.content) : '' }}
          />
        </div>
      );

    case 'signature':
      return (
        <div className="px-8 py-6">
          <div className="flex gap-16">
            {(data.signatories ?? []).map((sig, i) => (
              <div key={i} className="flex-1">
                <div className="text-xs text-surface-500 mb-8">{sig.label}</div>
                <div className="border-t border-navy-400 pt-2">
                  <div className="text-sm font-semibold text-navy-800">{sig.name}</div>
                  <div className="text-xs text-surface-500">{sig.designation}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case 'footer':
      return (
        <div className={cn('px-8 py-3 border-t border-surface-200', data.align === 'center' && 'text-center')}>
          <div className={cn('text-xs text-surface-400', data.italic && 'italic')}>
            {data.content || ''}
          </div>
        </div>
      );

    default:
      return null;
  }
}

// ── Properties Panels ──────────────────────────────────────────────────────

function TextBlockProps({ block, onChange }: { block: Block; onChange: (d: Partial<Block['data']>) => void }) {
  return (
    <div className="space-y-3">
      <div>
        <label className="text-xs font-semibold text-surface-600 mb-1 block">Section Heading (optional)</label>
        <input
          className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-navy-400"
          value={block.data.heading ?? ''}
          onChange={e => onChange({ heading: e.target.value })}
          placeholder="e.g. Next Steps"
        />
      </div>
      <div>
        <label className="text-xs font-semibold text-surface-600 mb-1 block">Content</label>
        <textarea
          rows={6}
          className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-navy-400 resize-none font-mono"
          value={block.data.content ?? ''}
          onChange={e => onChange({ content: e.target.value })}
          placeholder="Use {{placeholder}} for dynamic fields, **bold** for bold text"
        />
      </div>
    </div>
  );
}

function ClauseBlockProps({ block, onChange }: { block: Block; onChange: (d: Partial<Block['data']>) => void }) {
  return (
    <div className="space-y-3">
      <div>
        <label className="text-xs font-semibold text-surface-600 mb-1 block">Clause Heading</label>
        <input
          className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-navy-400"
          value={block.data.heading ?? ''}
          onChange={e => onChange({ heading: e.target.value })}
        />
      </div>
      <div>
        <label className="text-xs font-semibold text-surface-600 mb-1 block">Content</label>
        <textarea
          rows={5}
          className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-navy-400 resize-none font-mono"
          value={block.data.content ?? ''}
          onChange={e => onChange({ content: e.target.value })}
        />
      </div>
      <div>
        <label className="text-xs font-semibold text-surface-600 mb-1 block">Condition (placeholder key)</label>
        <input
          className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-navy-400 font-mono"
          value={block.data.condition ?? ''}
          onChange={e => onChange({ condition: e.target.value })}
          placeholder="e.g. probation_days (leave empty = always show)"
        />
        <p className="text-xs text-surface-400 mt-1">This block only renders when this placeholder has a value</p>
      </div>
    </div>
  );
}

function DetailsTableProps({ block, onChange }: { block: Block; onChange: (d: Partial<Block['data']>) => void }) {
  const rows = block.data.rows ?? [];
  const updateRow = (i: number, field: 'label' | 'value', val: string) => {
    const updated = rows.map((r, idx) => idx === i ? { ...r, [field]: val } : r);
    onChange({ rows: updated });
  };
  const addRow = () => onChange({ rows: [...rows, { label: 'Label', value: '{{placeholder}}' }] });
  const removeRow = (i: number) => onChange({ rows: rows.filter((_, idx) => idx !== i) });

  return (
    <div className="space-y-3">
      <div>
        <label className="text-xs font-semibold text-surface-600 mb-1 block">Table Heading</label>
        <input
          className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-navy-400"
          value={block.data.heading ?? ''}
          onChange={e => onChange({ heading: e.target.value })}
        />
      </div>
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-semibold text-surface-600">Rows</label>
          <button onClick={addRow} className="text-xs text-navy-600 flex items-center gap-1 hover:text-navy-800">
            <PlusCircle className="w-3 h-3" /> Add Row
          </button>
        </div>
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {rows.map((row, i) => (
            <div key={i} className="flex gap-1.5 items-center">
              <input
                className="flex-1 text-xs border border-surface-200 rounded px-2 py-1.5 outline-none focus:ring-1 focus:ring-navy-400"
                value={row.label}
                onChange={e => updateRow(i, 'label', e.target.value)}
                placeholder="Label"
              />
              <input
                className="flex-1 text-xs border border-surface-200 rounded px-2 py-1.5 outline-none focus:ring-1 focus:ring-navy-400 font-mono"
                value={row.value}
                onChange={e => updateRow(i, 'value', e.target.value)}
                placeholder="{{value}}"
              />
              <button onClick={() => removeRow(i)} className="text-red-400 hover:text-red-600 p-1">
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function HeaderBlockProps({ block, onChange }: { block: Block; onChange: (d: Partial<Block['data']>) => void }) {
  return (
    <div className="space-y-3">
      <div>
        <label className="text-xs font-semibold text-surface-600 mb-1 block">Company Name / Placeholder</label>
        <input
          className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-navy-400"
          value={block.data.companyName ?? ''}
          onChange={e => onChange({ companyName: e.target.value })}
        />
      </div>
      <div>
        <label className="text-xs font-semibold text-surface-600 mb-1 block">Subtitle</label>
        <input
          className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-navy-400"
          value={block.data.subtitle ?? ''}
          onChange={e => onChange({ subtitle: e.target.value })}
        />
      </div>
      <div>
        <label className="text-xs font-semibold text-surface-600 mb-1 block">Alignment</label>
        <div className="flex gap-2">
          {(['left', 'center', 'right'] as const).map(a => (
            <button
              key={a}
              onClick={() => onChange({ align: a })}
              className={cn('flex-1 text-xs py-1.5 rounded-lg border transition-colors capitalize',
                block.data.align === a ? 'bg-navy-800 text-white border-navy-800' : 'border-surface-200 text-surface-600 hover:bg-surface-50'
              )}
            >{a}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

function SignatureBlockProps({ block, onChange }: { block: Block; onChange: (d: Partial<Block['data']>) => void }) {
  const sigs = block.data.signatories ?? [];
  const updateSig = (i: number, field: keyof typeof sigs[0], val: string) => {
    const updated = sigs.map((s, idx) => idx === i ? { ...s, [field]: val } : s);
    onChange({ signatories: updated });
  };
  return (
    <div className="space-y-3">
      {sigs.map((sig, i) => (
        <div key={i} className="border border-surface-100 rounded-lg p-3 space-y-2">
          <div className="text-xs font-semibold text-surface-500 mb-1">Signatory {i + 1}</div>
          <input className="w-full text-xs border border-surface-200 rounded px-2 py-1.5 outline-none" value={sig.label} onChange={e => updateSig(i, 'label', e.target.value)} placeholder="Label (e.g. For & On behalf of)" />
          <input className="w-full text-xs border border-surface-200 rounded px-2 py-1.5 outline-none font-mono" value={sig.name} onChange={e => updateSig(i, 'name', e.target.value)} placeholder="Name / placeholder" />
          <input className="w-full text-xs border border-surface-200 rounded px-2 py-1.5 outline-none" value={sig.designation} onChange={e => updateSig(i, 'designation', e.target.value)} placeholder="Designation" />
        </div>
      ))}
    </div>
  );
}

function FooterBlockProps({ block, onChange }: { block: Block; onChange: (d: Partial<Block['data']>) => void }) {
  return (
    <div className="space-y-3">
      <div>
        <label className="text-xs font-semibold text-surface-600 mb-1 block">Footer Text</label>
        <textarea rows={3} className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-navy-400 resize-none" value={block.data.content ?? ''} onChange={e => onChange({ content: e.target.value })} />
      </div>
      <div className="flex items-center gap-4">
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={!!block.data.italic} onChange={e => onChange({ italic: e.target.checked })} className="rounded" />
          <span className="text-xs text-surface-600">Italic</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={block.data.align === 'center'} onChange={e => onChange({ align: e.target.checked ? 'center' : 'left' })} className="rounded" />
          <span className="text-xs text-surface-600">Center</span>
        </label>
      </div>
    </div>
  );
}

function BlockProperties({ block, onChange }: { block: Block | null; onChange: (id: string, data: Partial<Block['data']>) => void }) {
  if (!block) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-6">
        <Settings className="w-8 h-8 text-surface-300 mb-2" />
        <p className="text-xs text-surface-400">Select a block to edit its properties</p>
      </div>
    );
  }

  const update = (data: Partial<Block['data']>) => onChange(block.id, data);
  const Icon = BLOCK_ICONS[block.type];

  return (
    <div className="p-4">
      <div className="flex items-center gap-2 mb-4">
        <Icon className="w-4 h-4 text-navy-600" />
        <span className="text-sm font-bold text-navy-800">{BLOCK_LABELS[block.type]}</span>
        {block.locked && <Lock className="w-3 h-3 text-surface-400" />}
      </div>
      {block.type === 'header' && <HeaderBlockProps block={block} onChange={update} />}
      {block.type === 'text' && <TextBlockProps block={block} onChange={update} />}
      {block.type === 'clause' && <ClauseBlockProps block={block} onChange={update} />}
      {block.type === 'details_table' && <DetailsTableProps block={block} onChange={update} />}
      {block.type === 'signature' && <SignatureBlockProps block={block} onChange={update} />}
      {block.type === 'footer' && <FooterBlockProps block={block} onChange={update} />}
      {block.type === 'meta' && (
        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-surface-600 mb-1 block">Date Field</label>
            <input className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 outline-none font-mono" value={block.data.date ?? ''} onChange={e => update({ date: e.target.value })} />
          </div>
          <div>
            <label className="text-xs font-semibold text-surface-600 mb-1 block">Reference Field</label>
            <input className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 outline-none font-mono" value={block.data.refNumber ?? ''} onChange={e => update({ refNumber: e.target.value })} />
          </div>
        </div>
      )}

      <div className="mt-4 pt-4 border-t border-surface-100">
        <div className="text-xs font-semibold text-surface-500 mb-2">PLACEHOLDERS</div>
        <div className="space-y-1 max-h-40 overflow-y-auto">
          {PLACEHOLDER_HELP.map(p => (
            <div key={p.key} className="flex items-center gap-2">
              <code className="text-xs bg-navy-50 text-navy-700 px-1.5 py-0.5 rounded font-mono">{p.key}</code>
              <span className="text-xs text-surface-400 truncate">{p.description}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────

export default function TemplateEditorPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get('edit');
  const queryClient = useQueryClient();

  const [blocks, setBlocks] = useState<Block[]>(DEFAULT_BLOCKS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [showPlaceholders, setShowPlaceholders] = useState(false);

  const [meta, setMeta] = useState({
    name: '',
    description: '',
    category: 'STANDARD',
    isDefault: false,
  });

  const { data: existingTemplate, isLoading: loadingExisting } = useQuery({
    queryKey: ['offer-template', editId],
    queryFn: () => apiClient.get(`/offers/templates/${editId}`),
    enabled: !!editId,
  });

  useEffect(() => {
    if (existingTemplate) {
      const t = (existingTemplate as any)?.data ?? existingTemplate as any;
      setMeta({
        name: t.name ?? '',
        description: t.description ?? '',
        category: normalizeOfferTemplateCategory(t.category),
        isDefault: !!t.isDefault,
      });
      if (t.content?.blocks?.length) {
        setBlocks(normalizeTemplateBlocks(t.content.blocks));
      }
    }
  }, [existingTemplate]);

  const saveMutation = useMutation({
    mutationFn: (payload: any) =>
      editId
        ? apiClient.put(`/offers/templates/${editId}`, payload)
        : apiClient.post('/offers/templates', payload),
    onSuccess: async (response: any) => {
      const savedTemplate = normalizeOfferTemplateRecord(response?.data ?? response ?? null);
      persistPendingOfferTemplate(savedTemplate);

      queryClient.setQueryData(['offer-templates'], (current: any) => {
        const currentRaw = current?.data ?? current ?? [];
        const currentList = Array.isArray(currentRaw) ? currentRaw : [];
        if (!savedTemplate?.id) {
          return current;
        }

        const nextList = editId
          ? currentList.map((item: any) => (item?.id === savedTemplate.id ? { ...item, ...savedTemplate } : item))
          : [savedTemplate, ...currentList.filter((item: any) => item?.id !== savedTemplate.id)];

        return current?.data ? { ...current, data: nextList } : nextList;
      });
      toast.success(editId ? 'Template updated' : 'Template created');
      await queryClient.invalidateQueries({ queryKey: ['offer-templates'], refetchType: 'all' });
      router.replace(`/employer/offers/templates?refresh=${Date.now()}`);
    },
    onError: () => toast.error('Failed to save template'),
  });

  const handleSave = () => {
    if (!meta.name.trim()) { toast.error('Template name is required'); return; }
    saveMutation.mutate({
      ...meta,
      content: { blocks },
      styles: {},
    });
  };

  const selectedBlock = blocks.find(b => b.id === selectedId) ?? null;

  const toggleBlock = (id: string) => {
    setBlocks(prev => prev.map(b => b.id === id && !b.locked ? { ...b, visible: !b.visible } : b));
  };

  const updateBlockData = (id: string, data: Partial<Block['data']>) => {
    setBlocks(prev => prev.map(b => b.id === id ? { ...b, data: { ...b.data, ...data } } : b));
  };

  const addBlock = (type: BlockType) => {
    const newBlock: Block = {
      id: `blk-${Date.now()}`,
      type,
      visible: true,
      data: type === 'text' ? { content: 'New text block...' }
        : type === 'clause' ? { heading: 'New Clause', content: 'Clause content...' }
        : type === 'details_table' ? { heading: 'Details', rows: [{ label: 'Field', value: '{{value}}' }] }
        : {},
    };
    setBlocks(prev => [...prev, newBlock]);
    setSelectedId(newBlock.id);
  };

  const removeBlock = (id: string) => {
    setBlocks(prev => prev.filter(b => b.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  if (loadingExisting) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-5 h-5 animate-spin text-surface-400" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-64px)]">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-surface-100 bg-white shrink-0">
        <div className="flex items-center gap-3">
          <Link href="/employer/offers/templates" className="p-1.5 rounded-lg hover:bg-surface-100 text-surface-500 transition-colors">
            <ChevronLeft className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-2">
            <input
              className="text-sm font-bold text-navy-900 border-0 outline-none bg-transparent min-w-0 placeholder:text-surface-300 focus:bg-surface-50 focus:px-2 focus:rounded-lg transition-all"
              value={meta.name}
              onChange={e => setMeta(m => ({ ...m, name: e.target.value }))}
              placeholder="Template name..."
            />
            <select
              className="text-xs border border-surface-200 rounded-lg px-2 py-1 outline-none text-surface-600 bg-white"
              value={meta.category}
              onChange={e => setMeta(m => ({ ...m, category: e.target.value }))}
            >
              {OFFER_TEMPLATE_CATEGORIES.map(c => <option key={c} value={c}>{c.charAt(0) + c.slice(1).toLowerCase()}</option>)}
            </select>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPreviewMode(!previewMode)}
            className={cn('flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
              previewMode ? 'bg-navy-800 text-white' : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
            )}
          >
            <Eye className="w-3.5 h-3.5" />
            {previewMode ? 'Editing' : 'Preview'}
          </button>
          <button
            onClick={handleSave}
            disabled={saveMutation.isPending}
            className="btn-primary flex items-center gap-1.5 text-xs px-4 py-1.5"
          >
            {saveMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            Save Template
          </button>
        </div>
      </div>

      {/* 3-Panel Layout */}
      <div className="flex flex-1 overflow-hidden">

        {/* Left: Block List */}
        <div className="w-56 border-r border-surface-100 bg-surface-50 flex flex-col overflow-hidden shrink-0">
          <div className="px-3 py-2.5 border-b border-surface-100">
            <div className="text-xs font-bold text-surface-500 uppercase tracking-wide">Sections</div>
          </div>
          <div className="flex-1 overflow-y-auto py-2">
            <Reorder.Group axis="y" values={blocks} onReorder={setBlocks} className="space-y-0.5 px-2">
              {blocks.map(block => {
                const Icon = BLOCK_ICONS[block.type];
                return (
                  <Reorder.Item key={block.id} value={block}>
                    <div
                      onClick={() => setSelectedId(block.id)}
                      className={cn(
                        'flex items-center gap-2 px-2 py-2 rounded-lg cursor-pointer transition-colors group',
                        selectedId === block.id ? 'bg-navy-800 text-white' : 'hover:bg-surface-100 text-surface-600',
                        !block.visible && 'opacity-40'
                      )}
                    >
                      <GripVertical className={cn('w-3 h-3 shrink-0', selectedId === block.id ? 'text-navy-300' : 'text-surface-300')} />
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="text-xs font-medium flex-1 truncate">{BLOCK_LABELS[block.type]}</span>
                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={e => { e.stopPropagation(); toggleBlock(block.id); }}
                          className={cn('p-0.5 rounded', selectedId === block.id ? 'hover:bg-navy-700' : 'hover:bg-surface-200')}
                          title={block.visible ? 'Hide' : 'Show'}
                        >
                          {block.visible
                            ? <ToggleRight className="w-3.5 h-3.5" />
                            : <ToggleLeft className="w-3.5 h-3.5" />
                          }
                        </button>
                        {!block.locked && (
                          <button
                            onClick={e => { e.stopPropagation(); removeBlock(block.id); }}
                            className={cn('p-0.5 rounded text-red-400', selectedId === block.id ? 'hover:bg-navy-700' : 'hover:bg-red-50')}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </Reorder.Item>
                );
              })}
            </Reorder.Group>
          </div>

          {/* Add Block */}
          <div className="border-t border-surface-100 p-2">
            <div className="text-xs font-semibold text-surface-400 mb-2 px-1">Add Block</div>
            <div className="grid grid-cols-2 gap-1">
              {(['text', 'clause', 'details_table', 'signature'] as BlockType[]).map(type => {
                const Icon = BLOCK_ICONS[type];
                return (
                  <button
                    key={type}
                    onClick={() => addBlock(type)}
                    className="flex flex-col items-center gap-1 p-2 rounded-lg hover:bg-surface-100 transition-colors text-surface-500 hover:text-navy-700"
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="text-xs">{BLOCK_LABELS[type].split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Center: Document Canvas */}
        <div className="flex-1 overflow-y-auto bg-surface-100 p-6">
          <div className="max-w-2xl mx-auto">
            {/* Template meta inputs (above document) */}
            {!previewMode && (
              <div className="bg-white rounded-xl border border-surface-200 p-4 mb-4 flex gap-3">
                <div className="flex-1">
                  <label className="text-xs font-semibold text-surface-500 mb-1 block">Description</label>
                  <input
                    className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-navy-400"
                    value={meta.description}
                    onChange={e => setMeta(m => ({ ...m, description: e.target.value }))}
                    placeholder="Optional description of this template..."
                  />
                </div>
                <label className="flex items-center gap-2 cursor-pointer pt-5">
                  <input
                    type="checkbox"
                    checked={meta.isDefault}
                    onChange={e => setMeta(m => ({ ...m, isDefault: e.target.checked }))}
                    className="rounded"
                  />
                  <span className="text-xs text-surface-600 whitespace-nowrap">Set as default</span>
                </label>
              </div>
            )}

            {/* Document */}
            <div className="bg-white rounded-xl border border-surface-200 shadow-sm overflow-hidden">
              {blocks.map(block => (
                <div
                  key={block.id}
                  onClick={() => !previewMode && setSelectedId(block.id)}
                  className={cn(
                    'relative transition-all',
                    !previewMode && 'cursor-pointer',
                    !previewMode && selectedId === block.id && 'ring-2 ring-navy-500 ring-inset',
                    !previewMode && selectedId !== block.id && 'hover:bg-navy-50/30',
                    !block.visible && !previewMode && 'opacity-30'
                  )}
                >
                  <BlockPreview block={block} />
                  {!previewMode && selectedId === block.id && (
                    <div className="absolute top-1 right-2 bg-navy-800 text-white text-xs px-2 py-0.5 rounded-full font-medium">
                      {BLOCK_LABELS[block.type]}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Properties Panel */}
        {!previewMode && (
          <div className="w-72 border-l border-surface-100 bg-white flex flex-col overflow-hidden shrink-0">
            <div className="px-4 py-2.5 border-b border-surface-100">
              <div className="text-xs font-bold text-surface-500 uppercase tracking-wide">Properties</div>
            </div>
            <div className="flex-1 overflow-y-auto">
              <BlockProperties block={selectedBlock} onChange={updateBlockData} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
