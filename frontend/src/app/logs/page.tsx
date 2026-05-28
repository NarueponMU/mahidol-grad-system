'use client';

import { useState, useCallback } from 'react';
import {
  ScrollText, ChevronDown, ChevronRight, Shield, Search,
  Filter, User, Copy, Check, RefreshCw, Database,
  ArrowUpCircle, Edit3, Trash2, Upload,
} from 'lucide-react';
import { useLogs } from '../../hooks/useThesis';
import { useRole } from '../../lib/roleContext';
import { ActionBadge, TableSkeleton, Pagination, EmptyState } from '../../components/ui';
import { SystemLog } from '../../types';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';

// ── JSON diff viewer (terminal style) ────────────────────────────
function JsonDiffViewer({ payload }: { payload: SystemLog['payload'] }) {
  const [tab,     setTab]     = useState<'diff' | 'before' | 'after' | 'raw'>('diff');
  const [copied,  setCopied]  = useState(false);

  function copyJson() {
    navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function renderObj(
    obj: Record<string, unknown> | null,
    highlight?: 'before' | 'after',
    compareWith?: Record<string, unknown> | null
  ) {
    if (!obj) {
      return <span className="text-slate-500 italic text-xs">null</span>;
    }
    return (
      <div className="font-mono text-xs leading-loose">
        <span className="text-slate-500">{'{'}</span>
        {Object.entries(obj).map(([key, val]) => {
          const isDiff =
            compareWith !== undefined &&
            compareWith !== null &&
            JSON.stringify(compareWith[key]) !== JSON.stringify(val);
          return (
            <div
              key={key}
              className={`pl-4 flex gap-2 items-start rounded px-2 py-px
                ${isDiff
                  ? highlight === 'before'
                    ? 'bg-red-900/25 text-red-300'
                    : 'bg-emerald-900/25 text-emerald-300'
                  : ''
                }`}
            >
              {isDiff && (
                <span className="flex-shrink-0 text-[10px] font-bold mt-px">
                  {highlight === 'before' ? '−' : '+'}
                </span>
              )}
              <span className="text-slate-500 flex-shrink-0">"{key}":</span>
              <span className={
                isDiff
                  ? highlight === 'after' ? 'text-emerald-300 font-semibold' : 'text-red-300 line-through opacity-70'
                  : typeof val === 'string' ? 'text-amber-300' : 'text-violet-300'
              }>
                {JSON.stringify(val)}
              </span>
            </div>
          );
        })}
        <span className="text-slate-500">{'}'}</span>
      </div>
    );
  }

  const tabs = [
    { key: 'diff',   label: 'DIFF'   },
    { key: 'before', label: 'BEFORE' },
    { key: 'after',  label: 'AFTER'  },
    { key: 'raw',    label: 'RAW'    },
  ] as const;

  return (
    <div className="rounded-lg border border-slate-700 overflow-hidden bg-slate-900 text-xs shadow-inner">
      {/* Toolbar */}
      <div className="flex items-center border-b border-slate-700">
        {tabs.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest transition-colors
                        ${tab === key
                          ? 'bg-slate-700 text-white border-b-2 border-gold-500'
                          : 'text-slate-500 hover:text-slate-300'
                        }`}
          >
            {label}
          </button>
        ))}
        {payload.meta && (
          <span className="ml-3 text-[10px] text-slate-500 font-mono">
            meta: {JSON.stringify(payload.meta)}
          </span>
        )}
        <button
          onClick={copyJson}
          className="ml-auto mr-2 flex items-center gap-1 text-[10px] text-slate-500
                     hover:text-slate-200 transition-colors px-2 py-1 rounded"
        >
          {copied ? (
            <><Check className="w-3 h-3 text-emerald-400" /> Copied</>
          ) : (
            <><Copy className="w-3 h-3" /> Copy JSON</>
          )}
        </button>
      </div>

      {/* Content */}
      <div className="p-3 max-h-72 overflow-y-auto">
        {tab === 'diff' && (
          <div className="space-y-3">
            {payload.before ? (
              <div>
                <div className="flex items-center gap-1.5 text-[10px] text-red-400 font-bold mb-1 uppercase tracking-wider">
                  <span className="w-3 h-px bg-red-500 inline-block" /> Before
                </div>
                {renderObj(
                  payload.before as Record<string, unknown>,
                  'before',
                  payload.after as Record<string, unknown> | null
                )}
              </div>
            ) : (
              <div className="text-slate-600 text-[10px] italic">No "before" data (INSERT operation)</div>
            )}
            {payload.after ? (
              <div>
                <div className="flex items-center gap-1.5 text-[10px] text-emerald-400 font-bold mb-1 uppercase tracking-wider">
                  <span className="w-3 h-px bg-emerald-500 inline-block" /> After
                </div>
                {renderObj(
                  payload.after as Record<string, unknown>,
                  'after',
                  payload.before as Record<string, unknown> | null
                )}
              </div>
            ) : (
              <div className="text-slate-600 text-[10px] italic">No "after" data</div>
            )}
          </div>
        )}
        {tab === 'before' && renderObj(payload.before as Record<string, unknown>)}
        {tab === 'after'  && renderObj(payload.after  as Record<string, unknown>)}
        {tab === 'raw'    && (
          <pre className="text-slate-300 text-[11px] leading-relaxed whitespace-pre-wrap">
            {JSON.stringify(payload, null, 2)}
          </pre>
        )}
      </div>
    </div>
  );
}

// ── Single log row ────────────────────────────────────────────────
function LogRow({ log }: { log: SystemLog }) {
  const [expanded, setExpanded] = useState(false);

  const actionIconMap: Record<string, React.ElementType> = {
    INSERT: ArrowUpCircle,
    UPDATE: Edit3,
    DELETE: Trash2,
    UPLOAD: Upload,
  };
  const ActionIcon = actionIconMap[log.action_type] ?? Database;

  const ts = new Date(log.timestamp);
  const dateStr = ts.toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
  const timeStr = ts.toLocaleTimeString('en-GB', {
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });

  return (
    <div className="border-b border-slate-100 last:border-0">
      {/* Summary row */}
      <button
        onClick={() => setExpanded(!expanded)}
        className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors
                    ${expanded ? 'bg-slate-50' : 'hover:bg-slate-50/60'}`}
      >
        {/* Expand chevron */}
        {expanded
          ? <ChevronDown  className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
          : <ChevronRight className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
        }

        {/* Action icon + badge */}
        <div className="flex items-center gap-1.5 w-24 flex-shrink-0">
          <ActionIcon className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
          <ActionBadge action={log.action_type} />
        </div>

        {/* Target ID */}
        <span className="font-mono text-xs font-bold text-primary-700 w-20 flex-shrink-0 truncate">
          {log.target_id}
        </span>

        {/* Table */}
        <span className="text-xs text-slate-500 w-28 flex-shrink-0 font-mono">
          {log.target_table}
        </span>

        {/* User */}
        <div className="flex items-center gap-1.5 flex-shrink-0 min-w-0">
          <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0
                           ${log.role === 'admin' ? 'bg-primary-100' : 'bg-slate-100'}`}>
            {log.role === 'admin'
              ? <Shield className="w-2.5 h-2.5 text-primary-700" />
              : <User   className="w-2.5 h-2.5 text-slate-500"   />
            }
          </div>
          <span className="text-xs text-slate-600 font-medium truncate">{log.username}</span>
          <span className={`text-[10px] px-1.5 py-px rounded font-semibold flex-shrink-0
                            ${log.role === 'admin'
                              ? 'bg-primary-100 text-primary-700'
                              : 'bg-slate-100 text-slate-500'
                            }`}>
            {log.role}
          </span>
        </div>

        {/* Timestamp */}
        <div className="ml-auto text-right flex-shrink-0">
          <p className="text-[10px] font-mono text-slate-500">{dateStr}</p>
          <p className="text-[10px] font-mono text-slate-400">{timeStr}</p>
        </div>
      </button>

      {/* Expanded payload */}
      {expanded && (
        <div className="px-12 pb-4 pt-1 animate-slide-up">
          <JsonDiffViewer payload={log.payload} />
        </div>
      )}
    </div>
  );
}

// ── Stat pill ─────────────────────────────────────────────────────
function StatPill({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold ${color}`}>
      <span className="font-mono text-sm font-bold">{value}</span>
      <span className="font-normal opacity-80">{label}</span>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────
export default function LogsPage() {
  const { isAdmin } = useRole();
  const router      = useRouter();
  const qc          = useQueryClient();

  const [filters, setFilters] = useState({
    action_type: '', target_table: '', username: '',
    page: 1, pageSize: 30,
  });
  const [usernameInput, setUsernameInput] = useState('');

  const { data, isLoading, isFetching } = useLogs(filters);

  const applyUsername = useCallback(() => {
    setFilters((f) => ({ ...f, username: usernameInput.trim(), page: 1 }));
  }, [usernameInput]);

  function refresh() {
    qc.invalidateQueries({ queryKey: ['logs'] });
  }

  // Guard
  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4 animate-fade-in">
        <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center">
          <Shield className="w-8 h-8 text-slate-300" />
        </div>
        <div className="text-center">
          <p className="font-semibold text-slate-600">Access Denied</p>
          <p className="text-sm text-slate-400 mt-1">Admin access is required to view audit logs.</p>
        </div>
        <button className="btn-ghost" onClick={() => router.push('/')}>
          ← Back to Dashboard
        </button>
      </div>
    );
  }

  const actions = ['INSERT', 'UPDATE', 'DELETE', 'UPLOAD'];
  const tables  = ['students', 'theses', 'thesis_exams'];

  // Stats from current page data
  const actionCounts = (data?.data ?? []).reduce(
    (acc, log) => { acc[log.action_type] = (acc[log.action_type] || 0) + 1; return acc; },
    {} as Record<string, number>
  );

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary-800 flex items-center justify-center">
            <ScrollText className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-display font-bold text-slate-800 text-lg leading-tight">
              Audit Logs
            </h1>
            <p className="text-xs text-slate-400">
              {data ? `${data.total.toLocaleString()} total entries` : 'Loading…'}
            </p>
          </div>
        </div>

        <button
          onClick={refresh}
          className={`btn-ghost text-xs ${isFetching ? 'opacity-50 pointer-events-none' : ''}`}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Action stats (only when data loaded) */}
      {data && data.total > 0 && (
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-xs text-slate-400 font-medium">This page:</span>
          {Object.entries(actionCounts).map(([action, count]) => {
            const colorMap: Record<string, string> = {
              INSERT: 'bg-emerald-50 text-emerald-700',
              UPDATE: 'bg-blue-50 text-blue-700',
              DELETE: 'bg-red-50 text-red-700',
              UPLOAD: 'bg-amber-50 text-amber-700',
            };
            return (
              <StatPill
                key={action}
                label={action}
                value={count}
                color={colorMap[action] ?? 'bg-slate-100 text-slate-600'}
              />
            );
          })}
        </div>
      )}

      {/* Filters */}
      <div className="card p-3">
        <div className="flex flex-wrap gap-2 items-center">
          <Filter className="w-4 h-4 text-slate-400 flex-shrink-0" />

          <select
            className="form-input w-36"
            value={filters.action_type}
            onChange={(e) => setFilters((f) => ({ ...f, action_type: e.target.value, page: 1 }))}
          >
            <option value="">All actions</option>
            {actions.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>

          <select
            className="form-input w-40"
            value={filters.target_table}
            onChange={(e) => setFilters((f) => ({ ...f, target_table: e.target.value, page: 1 }))}
          >
            <option value="">All tables</option>
            {tables.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>

          <div className="flex gap-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                className="form-input pl-8 w-44"
                placeholder="Filter by username…"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && applyUsername()}
              />
            </div>
            <button className="btn-ghost text-xs" onClick={applyUsername}>Go</button>
          </div>

          <select
            className="form-input w-28 ml-auto"
            value={filters.pageSize}
            onChange={(e) => setFilters((f) => ({ ...f, pageSize: Number(e.target.value), page: 1 }))}
          >
            {[20, 30, 50, 100].map((n) => (
              <option key={n} value={n}>{n} / page</option>
            ))}
          </select>
        </div>
      </div>

      {/* Log table */}
      <div className="card overflow-hidden">
        {/* Column header bar (terminal aesthetic) */}
        <div className="flex items-center gap-3 px-4 py-2.5 bg-slate-800 text-[10px]
                        font-mono uppercase tracking-widest text-slate-400 select-none">
          <span className="w-3.5" />
          <span className="w-24">Action</span>
          <span className="w-20">Target ID</span>
          <span className="w-28">Table</span>
          <span className="flex-1">User</span>
          <span className="text-right">Timestamp</span>
        </div>

        {isLoading ? (
          <TableSkeleton rows={10} cols={5} />
        ) : !data?.data.length ? (
          <EmptyState
            message="No log entries match your filters"
            icon={<ScrollText className="w-10 h-10" />}
          />
        ) : (
          <>
            <div>
              {data.data.map((log: SystemLog) => (
                <LogRow key={log.id} log={log} />
              ))}
            </div>
            {data.totalPages > 1 && (
              <Pagination
                page={data.page}
                totalPages={data.totalPages}
                total={data.total}
                pageSize={data.pageSize}
                onPageChange={(p) => setFilters((f) => ({ ...f, page: p }))}
              />
            )}
          </>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-[11px] text-slate-400">
        <span className="font-semibold">Legend:</span>
        {[
          { action: 'INSERT', desc: 'New record created' },
          { action: 'UPDATE', desc: 'Record modified'    },
          { action: 'DELETE', desc: 'Record removed'     },
          { action: 'UPLOAD', desc: 'Bulk Excel import'  },
        ].map(({ action, desc }) => (
          <span key={action} className="flex items-center gap-1.5">
            <ActionBadge action={action} /> — {desc}
          </span>
        ))}
      </div>
    </div>
  );
}
