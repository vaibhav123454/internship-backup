'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';

type AdminPaginationProps = {
  page: number;
  totalPages: number;
  totalRecords: number;
  pageSize: number;
  currentCount: number;
  itemLabel: string;
  onPrevious: () => void;
  onNext: () => void;
};

export function AdminPagination({
  page,
  totalPages,
  totalRecords,
  pageSize,
  currentCount,
  itemLabel,
  onPrevious,
  onNext,
}: AdminPaginationProps) {
  const safeTotalPages = Math.max(1, totalPages || 1);
  const start = totalRecords === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = totalRecords === 0 ? 0 : start + currentCount - 1;
  const canPrevious = page > 1;
  const canNext = page < safeTotalPages;

  return (
    <div className="flex flex-col gap-3 border-t border-surface-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="text-xs text-surface-500">
        {totalRecords === 0
          ? `No ${itemLabel} found`
          : `Showing ${start}-${end} of ${totalRecords} ${itemLabel} | Page ${page} of ${safeTotalPages}`}
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={onPrevious}
          disabled={!canPrevious}
          className="inline-flex items-center gap-1 rounded-lg border border-surface-200 px-3 py-2 text-xs font-medium text-surface-600 transition-colors hover:bg-surface-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Previous
        </button>
        <button
          onClick={onNext}
          disabled={!canNext}
          className="inline-flex items-center gap-1 rounded-lg border border-surface-200 px-3 py-2 text-xs font-medium text-surface-600 transition-colors hover:bg-surface-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
