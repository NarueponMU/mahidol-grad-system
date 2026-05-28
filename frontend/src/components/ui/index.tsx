'use client';

import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { ReactNode } from 'react';

// ── Modal ────────────────────────────────────────────────────────
interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const sizeMap = {
  sm: 'max-w-md',
  md: 'max-w-2xl',
  lg: 'max-w-4xl',
  xl: 'max-w-6xl',
};

export function Modal({ open, onClose, title, subtitle, children, footer, size = 'md' }: ModalProps) {
  if (!open) return null;
  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal-panel ${sizeMap[size]} w-full`}>
        <div className="modal-header">
          <div>
            <h2 className="font-display font-semibold text-base text-white">{title}</h2>
            {subtitle && <p className="text-xs text-primary-200 mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-primary-700 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

// ── Status Badge ─────────────────────────────────────────────────
export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    Active:    'badge-green',
    Graduated: 'badge-blue',
    Inactive:  'badge-gray',
    Leave:     'badge-gold',
    Dropped:   'badge-red',
  };
  return <span className={map[status] || 'badge-gray'}>{status}</span>;
}

// ── Action Badge ─────────────────────────────────────────────────
export function ActionBadge({ action }: { action: string }) {
  const map: Record<string, string> = {
    INSERT: 'badge-green',
    UPDATE: 'badge-blue',
    DELETE: 'badge-red',
    UPLOAD: 'badge-gold',
  };
  return <span className={`${map[action] || 'badge-gray'} font-mono`}>{action}</span>;
}

// ── Skeleton loader ───────────────────────────────────────────────
export function TableSkeleton({ rows = 8, cols = 6 }: { rows?: number; cols?: number }) {
  return (
    <div className="space-y-2 p-4">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4">
          {Array.from({ length: cols }).map((_, j) => (
            <div key={j} className="skeleton h-5 flex-1" style={{ animationDelay: `${(i + j) * 50}ms` }} />
          ))}
        </div>
      ))}
    </div>
  );
}

// ── Pagination ────────────────────────────────────────────────────
interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ page, totalPages, total, pageSize, onPageChange }: PaginationProps) {
  const from = Math.min((page - 1) * pageSize + 1, total);
  const to   = Math.min(page * pageSize, total);

  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
      <p className="text-xs text-slate-500">
        Showing <span className="font-semibold text-slate-700">{from}–{to}</span> of{' '}
        <span className="font-semibold text-slate-700">{total}</span> records
      </p>
      <div className="flex items-center gap-1">
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200
                     text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed
                     transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
          let p: number;
          if (totalPages <= 5) {
            p = i + 1;
          } else if (page <= 3) {
            p = i + 1;
          } else if (page >= totalPages - 2) {
            p = totalPages - 4 + i;
          } else {
            p = page - 2 + i;
          }
          return (
            <button
              key={p}
              onClick={() => onPageChange(p)}
              className={`w-8 h-8 flex items-center justify-center rounded-lg text-sm font-medium
                          transition-colors ${
                            p === page
                              ? 'bg-primary-800 text-white'
                              : 'border border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
            >
              {p}
            </button>
          );
        })}

        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200
                     text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed
                     transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

// ── Empty State ───────────────────────────────────────────────────
export function EmptyState({ message, icon }: { message: string; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      {icon && <div className="mb-3 text-slate-300">{icon}</div>}
      <p className="text-sm text-slate-400 font-medium">{message}</p>
    </div>
  );
}

// ── Error Alert ───────────────────────────────────────────────────
export function ErrorAlert({ message }: { message: string }) {
  return (
    <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 flex gap-2">
      <span className="font-semibold">Error:</span>
      <span>{message}</span>
    </div>
  );
}

// ── Form Row helper ───────────────────────────────────────────────
export function FormField({
  label, required, children, error,
}: {
  label: string; required?: boolean; children: ReactNode; error?: string;
}) {
  return (
    <div>
      <label className="form-label">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
