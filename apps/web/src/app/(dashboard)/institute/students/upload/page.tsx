'use client';

import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, ArrowLeft, CheckCircle2, Download, Upload } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

const TEMPLATE_CSV = `Name,Resume,Roll No,Department,Year,CGPA,Email,Phone
Arjun Sharma,arjun-resume.pdf,CS2021001,Computer Science,Final,8.7,arjun@college.edu,9876543210
Priya Patel,priya-resume.pdf,CS2021002,Computer Science,Final,9.1,priya@college.edu,9876543211`;

const REQUIRED_COLUMNS = ['Name', 'Resume'];
const OPTIONAL_COLUMNS = ['Roll No', 'Department', 'Year', 'CGPA', 'Email', 'Phone'];

export default function BulkUploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState<'idle' | 'parsing' | 'success' | 'error'>('idle');
  const [preview, setPreview] = useState<any[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const parseCSV = (text: string) => {
    const lines = text.trim().split('\n');

    if (lines.length < 2) {
      setErrors(['CSV must have a header row and at least one data row.']);
      setStatus('error');
      return;
    }

    const headers = lines[0].split(',').map((header) => header.trim());
    const missing = REQUIRED_COLUMNS.filter((column) => !headers.includes(column));

    if (missing.length > 0) {
      setErrors([`Missing required columns: ${missing.join(', ')}`]);
      setStatus('error');
      return;
    }

    const rows = lines
      .slice(1)
      .map((line) => {
        const values = line.split(',').map((value) => value.trim());
        const row: Record<string, string> = {};
        headers.forEach((header, index) => {
          row[header] = values[index] || '';
        });
        return row;
      })
      .filter((row) => row.Name && row.Resume);

    setPreview(rows.slice(0, 5));
    setStatus('success');
    setErrors([]);
  };

  const handleFile = (nextFile: File) => {
    if (!nextFile.name.endsWith('.csv')) {
      setErrors(['Please upload a .csv file.']);
      setStatus('error');
      return;
    }

    setFile(nextFile);
    setStatus('parsing');

    const reader = new FileReader();
    reader.onload = (event) => parseCSV(event.target?.result as string);
    reader.readAsText(nextFile);
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setDragging(false);
    const droppedFile = event.dataTransfer.files[0];
    if (droppedFile) handleFile(droppedFile);
  };

  const downloadTemplate = () => {
    const anchor = document.createElement('a');
    anchor.href = `data:text/csv,${encodeURIComponent(TEMPLATE_CSV)}`;
    anchor.download = 'student_upload_template.csv';
    anchor.click();
  };

  return (
    <>
      <div className="mb-6 flex items-center gap-3">
        <Link href="/institute/students" className="rounded-lg p-2 transition-colors hover:bg-surface-100">
          <ArrowLeft className="h-4 w-4 text-surface-600" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-navy-900">Bulk Upload Students</h1>
          <p className="mt-0.5 text-sm text-surface-500">Upload a CSV file to add multiple students at once</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-4">
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
            className={cn(
              'ia-card flex cursor-pointer flex-col items-center justify-center border-2 border-dashed p-10 transition-colors',
              dragging ? 'border-navy-400 bg-navy-50' : 'border-surface-200 hover:border-navy-300 hover:bg-surface-50',
            )}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(event) => {
                if (event.target.files?.[0]) handleFile(event.target.files[0]);
              }}
            />
            <Upload className={cn('mb-3 h-10 w-10', dragging ? 'text-navy-600' : 'text-surface-300')} />
            <p className="mb-1 text-sm font-semibold text-navy-800">
              {file ? file.name : 'Drop your CSV here or click to browse'}
            </p>
            <p className="text-xs text-surface-400">.csv files only - Max 5MB</p>
          </div>

          {status === 'error' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="ia-card border border-red-100 bg-red-50 p-4"
            >
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
                <div>
                  <p className="mb-1 text-sm font-semibold text-red-700">Upload Error</p>
                  {errors.map((error, index) => (
                    <p key={index} className="text-sm text-red-600">
                      {error}
                    </p>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {status === 'success' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
              <div className="ia-card flex items-center gap-3 border border-green-100 bg-green-50 p-4">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-green-600" />
                <p className="text-sm font-semibold text-green-700">
                  CSV parsed successfully - preview below (first 5 rows)
                </p>
              </div>

              <div className="ia-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-surface-100 bg-surface-50">
                        {Object.keys(preview[0] || {}).map((header) => (
                          <th
                            key={header}
                            className="px-4 py-3 text-left text-xs font-semibold uppercase text-surface-500"
                          >
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-50">
                      {preview.map((row, rowIndex) => (
                        <tr key={rowIndex}>
                          {Object.values(row).map((value: any, valueIndex) => (
                            <td key={valueIndex} className="px-4 py-2.5 text-sm text-surface-700">
                              {value}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <button
                  onClick={() => {
                    setFile(null);
                    setStatus('idle');
                    setPreview([]);
                    setErrors([]);
                  }}
                  className="btn-secondary text-sm"
                >
                  Cancel
                </button>
                <Link href="/institute/students" className="btn-primary text-sm">
                  Upload {preview.length}+ Students
                </Link>
              </div>
            </motion.div>
          )}
        </div>

        <div className="space-y-4">
          <div className="ia-card p-4">
            <h3 className="mb-3 text-sm font-bold text-navy-800">Required Columns</h3>
            <ul className="space-y-1.5">
              {REQUIRED_COLUMNS.map((column) => (
                <li key={column} className="flex items-center gap-2 text-sm text-surface-600">
                  <span className="h-1.5 w-1.5 rounded-full bg-navy-600" />
                  {column}
                </li>
              ))}
              {OPTIONAL_COLUMNS.map((column) => (
                <li key={column} className="flex items-center gap-2 text-sm text-surface-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-surface-300" />
                  {column} (optional)
                </li>
              ))}
            </ul>
          </div>

          <button
            onClick={downloadTemplate}
            className="btn-secondary flex w-full items-center justify-center gap-2 text-sm"
          >
            <Download className="h-4 w-4" />
            Download Template
          </button>

          <div className="ia-card border border-blue-100 bg-blue-50 p-4">
            <p className="mb-1 text-xs font-semibold text-blue-700">Tips</p>
            <ul className="space-y-1 text-xs text-blue-600">
              <li>- Save spreadsheet as CSV (UTF-8)</li>
              <li>- Only Name and Resume columns are mandatory</li>
              <li>- CGPA should be between 0.0 - 10.0</li>
              <li>- Year: First / Second / Third / Final</li>
              <li>- Duplicates by Roll No are skipped</li>
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
