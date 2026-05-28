'use client';

import React, { useState, useCallback } from 'react';
import {
  Calendar, Search, Plus, Pencil, ChevronDown, ChevronUp,
  Users, FileText, Clock, CheckCircle2, XCircle, Info,
} from 'lucide-react';
import { useTheses } from '../../hooks/useThesis';
import { useStudentRefs } from '../../hooks/useStudents';
import {
  TableSkeleton, EmptyState, Pagination, StatusBadge,
} from '../../components/ui';
import ThesisFormModal from '../../components/thesis/ThesisFormModal';
import { Thesis } from '../../types';

// ── Exam result badge ─────────────────────────────────────────────
function ExamResultBadge({ result }: { result?: string | null }) {
  if (!result) {
    return (
      <span className="inline-flex items-center gap-1 badge badge-gray">
        <Clock className="w-2.5 h-2.5" /> Pending
      </span>
    );
  }
  const cfg: Record<string, { cls: string; icon: React.ElementType }> = {
    Pass:               { cls: 'badge-green', icon: CheckCircle2 },
    Fail:               { cls: 'badge-red',   icon: XCircle      },
    'Conditional Pass': { cls: 'badge-gold',  icon: Info         },
    Pending:            { cls: 'badge-gray',  icon: Clock        },
  };
  const { cls, icon: Icon } = cfg[result] ?? { cls: 'badge-gray', icon: Info };
  return (
    <span className={`inline-flex items-center gap-1 badge ${cls}`}>
      <Icon className="w-2.5 h-2.5" /> {result}
    </span>
  );
}

// ── Expanded exam row ─────────────────────────────────────────────
type SortField = 'student_id' | 'first_name_en' | 'defense_date' | 'exam_result';

export default function ExamsPage() {
  const [searchInput,  setSearchInput]  = useState('');
  const [keyword,      setKeyword]      = useState('');
  const [curriculum,   setCurriculum]   = useState('');
  const [page,         setPage]         = useState(1);
  const [sortField,    setSortField]    = useState<SortField>('student_id');
  const [sortOrder,    setSortOrder]    = useState<'asc' | 'desc'>('asc');
  const [expandedRow,  setExpandedRow]  = useState<string | null>(null);
  const [modalStudent, setModalStudent] = useState<Thesis | null>(null);
  const [modalMode,    setModalMode]    = useState<'thesis' | 'exam'>('exam');

  const { data: refs }      = useStudentRefs();
  const { data, isLoading } = useTheses({
    keyword:         keyword || undefined,
    curriculum_code: curriculum || undefined,
    page,
    pageSize: 20,
  });

  const applySearch = useCallback(() => {
    setKeyword(searchInput.trim());
    setPage(1);
  }, [searchInput]);

  function toggleSort(field: SortField) {
    if (sortField === field) {
      setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  }

  function SortIcon({ field }: { field: SortField }) {
    if (sortField !== field) return <span className="opacity-20 ml-1">↕</span>;
    return sortOrder === 'asc'
      ? <ChevronUp   className="inline w-3 h-3 ml-1" />
      : <ChevronDown className="inline w-3 h-3 ml-1" />;
  }

  function openModal(t: Thesis, mode: 'thesis' | 'exam') {
    setModalStudent(t);
    setModalMode(mode);
  }

  // Client-side sort (server doesn't support these fields)
  const sorted = [...(data?.data ?? [])].sort((a, b) => {
    let va: string = '', vb: string = '';
    if (sortField === 'student_id')   { va = a.student_id;  vb = b.student_id; }
    if (sortField === 'first_name_en') { va = a.first_name_en ?? ''; vb = b.first_name_en ?? ''; }
    const cmp = va.localeCompare(vb);
    return sortOrder === 'asc' ? cmp : -cmp;
  });

  // Summary counts from loaded page
  const passCount    = sorted.filter((t) => (t as any).exam_result === 'Pass').length;
  const pendingCount = sorted.filter((t) => !(t as any).exam_result).length;

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary-800 flex items-center justify-center">
            <Calendar className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-display font-bold text-slate-800 text-lg leading-tight">
              Exam Schedules
            </h1>
            <p className="text-xs text-slate-400">
              {data ? `${data.total} records` : 'Loading…'}
            </p>
          </div>
        </div>
      </div>

      {/* Search + filter */}
      <div className="card p-3">
        <div className="flex gap-2 flex-wrap">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              className="form-input pl-9"
              placeholder="Search student ID, name, or thesis…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && applySearch()}
            />
          </div>
          <select
            className="form-input w-36"
            value={curriculum}
            onChange={(e) => { setCurriculum(e.target.value); setPage(1); }}
          >
            <option value="">All curricula</option>
            {refs?.curricula.map((c) => (
              <option key={c.code} value={c.code}>{c.code}</option>
            ))}
          </select>
          <button className="btn-primary" onClick={applySearch}>
            <Search className="w-4 h-4" /> Search
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {isLoading ? (
          <TableSkeleton rows={8} cols={7} />
        ) : !sorted.length ? (
          <EmptyState
            message="No exam records found — add thesis records first"
            icon={<Calendar className="w-10 h-10" />}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th
                      className="cursor-pointer select-none"
                      onClick={() => toggleSort('student_id')}
                    >
                      Student ID <SortIcon field="student_id" />
                    </th>
                    <th
                      className="cursor-pointer select-none"
                      onClick={() => toggleSort('first_name_en')}
                    >
                      Student Name <SortIcon field="first_name_en" />
                    </th>
                    <th>Curriculum</th>
                    <th>Thesis Title</th>
                    <th>Proposal Date</th>
                    <th>Defense Date</th>
                    <th>Result</th>
                    <th className="text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((t: Thesis) => {
                    const exam = (t as any) as {
                      exam_result?: string;
                      proposal_date?: string;
                      defense_date?: string;
                      order_number?: string;
                      committee_members?: string[];
                    };
                    const isExpanded = expandedRow === t.student_id;

                    return (
                      <React.Fragment key={t.student_id}>
                        <tr
                          className={isExpanded ? 'bg-primary-50' : ''}
                        >
                          <td>
                            <button
                              onClick={() => setExpandedRow(isExpanded ? null : t.student_id)}
                              className="flex items-center gap-1 font-mono font-bold text-primary-700 hover:text-primary-900"
                            >
                              {isExpanded
                                ? <ChevronDown  className="w-3.5 h-3.5" />
                                : <ChevronRight className="w-3.5 h-3.5" />
                              }
                              {t.student_id}
                            </button>
                          </td>
                          <td>
                            <p className="font-medium text-slate-800">
                              {t.first_name_en} {t.last_name_en}
                            </p>
                            <p className="text-xs text-slate-400">
                              {t.title} {t.first_name_th} {t.last_name_th}
                            </p>
                          </td>
                          <td>
                            <div className="flex flex-col gap-1">
                              <span className="badge badge-blue font-mono">{t.curriculum_code}</span>
                              <StatusBadge status={t.student_status ?? 'Active'} />
                            </div>
                          </td>
                          <td className="max-w-xs">
                            <p className="text-xs text-slate-600 truncate leading-relaxed">
                              {t.thesis_title || (
                                <span className="italic text-slate-300">No thesis title</span>
                              )}
                            </p>
                            {t.thesis_type && (
                              <span className="text-[10px] text-slate-400">{t.thesis_type}</span>
                            )}
                          </td>
                          <td className="text-sm text-slate-600 font-mono">
                            {exam.proposal_date?.slice(0, 10) || (
                              <span className="text-slate-300">—</span>
                            )}
                          </td>
                          <td className="text-sm text-slate-600 font-mono">
                            {exam.defense_date?.slice(0, 10) || (
                              <span className="text-slate-300">—</span>
                            )}
                          </td>
                          <td>
                            <ExamResultBadge result={exam.exam_result} />
                          </td>
                          <td>
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => openModal(t, 'thesis')}
                                className="text-xs text-primary-600 font-semibold hover:text-primary-800 hover:underline flex items-center gap-0.5 transition-colors"
                                title="Edit thesis info"
                              >
                                <FileText className="w-3 h-3" />
                              </button>
                              <button
                                onClick={() => openModal(t, 'exam')}
                                className="text-xs text-amber-600 font-semibold hover:text-amber-800 hover:underline flex items-center gap-0.5 transition-colors"
                                title={exam.exam_result ? 'Edit exam' : 'Add exam'}
                              >
                                {exam.exam_result ? (
                                  <Pencil className="w-3 h-3" />
                                ) : (
                                  <Plus className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>

                        {/* Expanded row: committee + extra info */}
                        {isExpanded && (
                          <tr key={`${t.student_id}-expanded`} className="bg-primary-50/60">
                            <td colSpan={8} className="px-6 py-4">
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                                <div>
                                  <p className="font-bold uppercase tracking-wider text-slate-400 mb-1">
                                    Primary Advisor
                                  </p>
                                  <p className="text-slate-700">{t.primary_advisor || '—'}</p>
                                </div>
                                <div>
                                  <p className="font-bold uppercase tracking-wider text-slate-400 mb-1">
                                    Co-Advisor
                                  </p>
                                  <p className="text-slate-700">{t.co_advisor || '—'}</p>
                                </div>
                                <div>
                                  <p className="font-bold uppercase tracking-wider text-slate-400 mb-1">
                                    Order Number
                                  </p>
                                  <p className="font-mono text-slate-700">{exam.order_number || '—'}</p>
                                </div>
                              </div>
                              {exam.committee_members && exam.committee_members.length > 0 && (
                                <div className="mt-3">
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1">
                                    <Users className="w-3 h-3" />
                                    Committee Members ({exam.committee_members.length})
                                  </p>
                                  <div className="flex flex-wrap gap-1.5">
                                    {exam.committee_members.map((m, i) => (
                                      <span key={i} className="badge badge-gray text-xs py-1 font-normal">
                                        {m}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {data && data.totalPages > 1 && (
              <Pagination
                page={data.page}
                totalPages={data.totalPages}
                total={data.total}
                pageSize={data.pageSize}
                onPageChange={(p) => { setPage(p); setExpandedRow(null); }}
              />
            )}
          </>
        )}
      </div>

      {/* Edit modal */}
      {modalStudent && (
        <ThesisFormModal
          open={!!modalStudent}
          onClose={() => setModalStudent(null)}
          studentId={modalStudent.student_id}
          thesis={modalMode === 'thesis' ? modalStudent : null}
          exam={null}
          mode={modalMode}
        />
      )}
    </div>
  );
}
