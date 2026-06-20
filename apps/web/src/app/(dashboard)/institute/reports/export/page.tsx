'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Download, FileText, CheckCircle2, Loader2 } from 'lucide-react';
import Link from 'next/link';

const REPORT_TYPES = [
  { id: 'placement', label: 'Annual Placement Report', desc: 'Complete placement statistics with company-wise and department-wise breakdown', icon: '📊' },
  { id: 'drives', label: 'Campus Drives Summary', desc: 'All campus drives conducted, companies visited, and offers made', icon: '🏫' },
  { id: 'students', label: 'Student Placement Status', desc: 'Individual student placement status with offer details', icon: '👥' },
  { id: 'analytics', label: 'Trend Analysis Report', desc: 'Year-over-year placement trends, package trends, and sector analysis', icon: '📈' },
  { id: 'dept', label: 'Department-wise Report', desc: 'Placement statistics broken down by department', icon: '🏢' },
];

export default function ExportReportPage() {
  const [selected, setSelected] = useState<string[]>([]);
  const [format, setFormat] = useState<'PDF' | 'XLSX' | 'CSV'>('PDF');
  const [year, setYear] = useState('2025-26');
  const [generating, setGenerating] = useState(false);
  const [done, setDone] = useState(false);

  const toggle = (id: string) => setSelected((p) => p.includes(id) ? p.filter((x) => x !== id) : [...p, id]);

  const handleGenerate = () => {
    if (selected.length === 0) return;
    setGenerating(true);
    setTimeout(() => {
      const content = `Placement Report - ${year}\nFormat: ${format}\nSections: ${selected.join(', ')}\nGenerated: ${new Date().toLocaleString()}\n\nThis is a placeholder export for demonstration.`;
      const a = document.createElement('a');
      a.href = 'data:text/plain,' + encodeURIComponent(content);
      a.download = `placement_report_${year.replace('-', '_')}.${format.toLowerCase() === 'pdf' ? 'txt' : format.toLowerCase()}`;
      a.click();
      setGenerating(false);
      setDone(true);
    }, 1500);
  };

  if (done) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh]">
      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center">
        <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-8 h-8 text-green-600" />
        </div>
        <h2 className="text-xl font-bold text-navy-900 mb-2">Report Generated!</h2>
        <p className="text-sm text-surface-500 mb-6">Your placement report has been downloaded.</p>
        <div className="flex items-center gap-3 justify-center">
          <Link href="/institute/reports" className="btn-secondary text-sm">Back to Reports</Link>
          <button onClick={() => { setDone(false); setSelected([]); }} className="btn-primary text-sm">Generate Another</button>
        </div>
      </motion.div>
    </div>
  );

  return (
    <>
      <div className="flex items-center gap-3 mb-6">
        <Link href="/institute/reports" className="p-2 rounded-lg hover:bg-surface-100 transition-colors">
          <ArrowLeft className="w-4 h-4 text-surface-600" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-navy-900">Export Placement Report</h1>
          <p className="text-sm text-surface-500 mt-0.5">Select report sections and export format</p>
        </div>
      </div>

      <div className="max-w-2xl space-y-5">
        <div className="ia-card p-5">
          <h3 className="text-sm font-bold text-navy-800 mb-3">Report Configuration</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-surface-600 mb-1">Academic Year</label>
              <select className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-navy-400 transition-colors bg-white" value={year} onChange={(e) => setYear(e.target.value)}>
                <option>2025-26</option>
                <option>2024-25</option>
                <option>2023-24</option>
                <option>2022-23</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-surface-600 mb-1">Export Format</label>
              <div className="flex items-center gap-2">
                {(['PDF', 'XLSX', 'CSV'] as const).map((f) => (
                  <button key={f} onClick={() => setFormat(f)}
                    className={`flex-1 text-sm font-semibold py-2 rounded-lg border transition-colors ${format === f ? 'bg-navy-800 text-white border-navy-800' : 'border-surface-200 text-surface-600 hover:border-navy-300'}`}>
                    {f}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="ia-card p-5">
          <h3 className="text-sm font-bold text-navy-800 mb-3">Select Sections</h3>
          <div className="space-y-2">
            {REPORT_TYPES.map((rt) => (
              <button key={rt.id} onClick={() => toggle(rt.id)}
                className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-colors text-left ${selected.includes(rt.id) ? 'border-navy-400 bg-navy-50' : 'border-surface-200 hover:bg-surface-50'}`}>
                <span className="text-xl">{rt.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-navy-800">{rt.label}</div>
                  <div className="text-xs text-surface-500 mt-0.5">{rt.desc}</div>
                </div>
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${selected.includes(rt.id) ? 'border-navy-700 bg-navy-700' : 'border-surface-300'}`}>
                  {selected.includes(rt.id) && <CheckCircle2 className="w-3 h-3 text-white" />}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-sm text-surface-500">{selected.length} section{selected.length !== 1 ? 's' : ''} selected</span>
          <button onClick={handleGenerate} disabled={selected.length === 0 || generating}
            className="btn-primary text-sm flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {generating ? 'Generating...' : `Export as ${format}`}
          </button>
        </div>
      </div>
    </>
  );
}
