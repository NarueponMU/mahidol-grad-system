'use client';

import { useState, useCallback, useEffect } from 'react';
import {
  BookOpen, Search, Pencil, Plus, Calendar, Users,
  FileText, ChevronRight, Info, CheckCircle2, XCircle,
} from 'lucide-react';
import { useTheses, useThesis, useExam } from '../../hooks/useThesis';
import { useStudentRefs } from '../../hooks/useStudents';
import {
  TableSkeleton, Pagination, EmptyState, StatusBadge, Modal,
} from '../../components/ui';
import ThesisFormModal from '../../components/thesis/ThesisFormModal';
import { Thesis, ThesisExam } from '../../types';

// ── Inline detail field ───────────────────────────────────────────
function DetailField({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="py-2 border-b border-slate-100 last:border-0">
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">{label}</p>
      <p className="text-sm text-slate-700 font-medium">
        {value || <span className="text-slate-300 font-normal italic">Not set</span>}
      </p>
    </div>
  );
}

// ── Exam result pill ─────────────────────────────────────────────
function ExamResultBadge({ result }: { result?: string | null }) {
  if (!result) return <span className="badge badge-gray">Pending</span>;
  const map: Record<string, string> = {
    Pass:               'badge-green',
    Fail:               'badge-red',
    'Conditional Pass': 'badge-gold',
    Pending:            'badge-gray',
  };
  return <span className={`badge ${map[result] || 'badge-gray'}`}>{result}</span>;
}

// ── Right-panel detail ────────────────────────────────────────────
function ThesisDetailPanel({
  studentId,
  studentName,
  onClose,
}: {
  studentId:   string;
  studentName: string;
  onClose:     () => void;
}) {
  const { data: thesis, isLoading: tLoading, error: tError } = useThesis(studentId);
  const { data: exam,   isLoading: eLoading }                = useExam(studentId);

  const [thesisModalOpen, setThesisModalOpen] = useState(false);
  const [examModalOpen,   setExamModalOpen]   = useState(false);

  const isLoading = tLoading || eLoading;

  if (isLoading) {
    return (
      <div className="card p-5 space-y-4">
        <TableSkeleton rows={5} cols={2} />
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Student header */}
      <div className="card p-4 border-l-4 border-primary-600">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">Selected Student</p>
            <p className="font-display font-semibold text-primary-800 text-base">{studentName}</p>
            <p className="font-mono text-xs text-slate-500 mt-0.5">{studentId}</p>
          </div>
          <button
            onClick={onClose}
            className="text-xs text-slate-400 hover:text-slate-600 flex items-center gap-1 flex-shrink-0 mt-1"
          >
            <ChevronRight className="w-3.5 h-3.5" /> Change
          </button>
        </div>
      </div>

      {/* Thesis card */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-100">
          <h3 className="font-display font-semibold text-slate-700 text-sm flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary-600" />
            Thesis Information
          </h3>
          <button
            onClick={() => setThesisModalOpen(true)}
            className="btn-ghost text-xs py-1 px-2"
          >
            {thesis ? (
              <><Pencil className="w-3 h-3" /> Edit</>
            ) : (
              <><Plus className="w-3 h-3" /> Add Thesis</>
            )}
          </button>
        </div>

        <div className="px-4 py-2">
          {tError ? (
            <div className="flex items-center gap-2 py-4 text-slate-400">
              <Info className="w-4 h-4 flex-shrink-0" />
              <p className="text-sm">No thesis record found for this student.</p>
            </div>
          ) : thesis ? (
            <>
              <div className="py-2 border-b border-slate-100">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Thesis Title</p>
                <p className="text-sm text-slate-800 font-medium leading-relaxed">
                  {thesis.thesis_title || <span className="text-slate-300 italic font-normal">Not set</span>}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-x-4">
                <DetailField label="Thesis Type"     value={thesis.thesis_type}      />
                <DetailField label="Order Number"    value={thesis.order_number}     />
                <DetailField label="Order Date"      value={thesis.order_date?.slice(0, 10) ?? null} />
                <DetailField label="Primary Advisor" value={thesis.primary_advisor}  />
                <DetailField label="Co-Advisor"      value={thesis.co_advisor}       />
              </div>
              <div className="flex items-center gap-1.5 pt-2 text-[10px] text-slate-400">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                Record linked · Last updated: {thesis.updated_at?.slice(0, 10) ?? '—'}
              </div>
            </>
          ) : (
            <div className="py-6 text-center">
              <BookOpen className="w-8 h-8 text-slate-200 mx-auto mb-2" />
              <p className="text-sm text-slate-400">No thesis record yet.</p>
              <button onClick={() => setThesisModalOpen(true)} className="btn-primary text-xs mt-3">
                <Plus className="w-3 h-3" /> Add Thesis Record
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Exam card */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-100">
          <h3 className="font-display font-semibold text-slate-700 text-sm flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary-600" />
            Defense Examination
          </h3>
          {thesis && (
            <button
              onClick={() => setExamModalOpen(true)}
              className="btn-ghost text-xs py-1 px-2"
            >
              {exam ? (
                <><Pencil className="w-3 h-3" /> Edit</>
              ) : (
                <><Plus className="w-3 h-3" /> Add Exam</>
              )}
            </button>
          )}
        </div>

        <div className="px-4 py-2">
          {!thesis ? (
            <div className="flex items-center gap-2 py-4 text-slate-400">
              <XCircle className="w-4 h-4 flex-shrink-0 text-slate-300" />
              <p className="text-sm">Add a thesis record first before adding exam details.</p>
            </div>
          ) : exam ? (
            <>
              <div className="grid grid-cols-2 gap-x-4">
                <DetailField label="Order Number"  value={exam.order_number}              />
                <DetailField label="Order Date"    value={exam.order_date?.slice(0, 10) ?? null}   />
                <DetailField label="Proposal Date" value={exam.proposal_date?.slice(0, 10) ?? null} />
                <DetailField label="Defense Date"  value={exam.defense_date?.slice(0, 10) ?? null}  />
              </div>
              <div className="py-2 border-b border-slate-100">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Exam Result</p>
                <ExamResultBadge result={exam.exam_result} />
              </div>
              {exam.committee_members && exam.committee_members.length > 0 && (
                <div className="py-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Committee Members ({exam.committee_members.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {exam.committee_members.map((m, i) => (
                      <span key={i} className="badge badge-gray flex items-center gap-1.5 py-1">
                        <Users className="w-2.5 h-2.5 text-slate-500" />
                        <span className="font-normal">{m}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="py-6 text-center">
              <Calendar className="w-8 h-8 text-slate-200 mx-auto mb-2" />
              <p className="text-sm text-slate-400">No exam record yet.</p>
              <button onClick={() => setExamModalOpen(true)} className="btn-primary text-xs mt-3">
                <Plus className="w-3 h-3" /> Add Exam Record
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <ThesisFormModal
        open={thesisModalOpen}
        onClose={() => setThesisModalOpen(false)}
        studentId={studentId}
        thesis={thesis ?? null}
        exam={null}
        mode="thesis"
      />
      <ThesisFormModal
        open={examModalOpen}
        onClose={() => setExamModalOpen(false)}
        studentId={studentId}
        thesis={null}
        exam={exam ?? null}
        mode="exam"
      />
    </div>
  );
}

// ── Student row in left list ──────────────────────────────────────
function ThesisListRow({
  t,
  selected,
  onClick,
}: {
  t: Thesis;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-4 py-3.5 transition-all duration-150 relative
                  ${selected
                    ? 'bg-primary-50 border-l-[3px] border-primary-600'
                    : 'hover:bg-slate-50 border-l-[3px] border-transparent'
                  }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          {/* ID + badges */}
          <div className="flex items-center gap-1.5 mb-1 flex-wrap">
            <span className="font-mono text-xs font-bold text-primary-700">{t.student_id}</span>
            {t.curriculum_code && (
              <span className="badge badge-blue text-[10px] py-0">{t.curriculum_code}</span>
            )}
            {t.student_status && <StatusBadge status={t.student_status} />}
          </div>
          {/* Name */}
          <p className="text-sm font-semibold text-slate-800 truncate">
            {t.title} {t.first_name_th} {t.last_name_th}
          </p>
          <p className="text-xs text-slate-400 truncate">
            {t.first_name_en} {t.last_name_en}
          </p>
          {/* Thesis title preview */}
          <p className="text-xs text-slate-500 truncate mt-1 leading-relaxed">
            {t.thesis_title ? (
              <span className="flex items-center gap-1">
                <FileText className="w-3 h-3 text-amber-400 flex-shrink-0" />
                {t.thesis_title}
              </span>
            ) : (
              <span className="italic text-slate-300">No thesis title yet</span>
            )}
          </p>
        </div>
        <ChevronRight className={`w-4 h-4 flex-shrink-0 mt-1 transition-colors
                                  ${selected ? 'text-primary-500' : 'text-slate-300'}`} />
      </div>
    </button>
  );
}

// ── Main page ─────────────────────────────────────────────────────
export default function ThesisManagementPage() {
  const [keyword,     setKeyword]    = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [curriculum,  setCurriculum]  = useState('');
  const [page,        setPage]        = useState(1);
  const [selected,    setSelected]    = useState<Thesis | null>(null);

  const { data: refs }          = useStudentRefs();
  const { data, isLoading }     = useTheses({
    keyword:         keyword || undefined,
    curriculum_code: curriculum || undefined,
    page,
    pageSize: 12,
  });

  // Trigger search on Enter or button click
  const applySearch = useCallback(() => {
    setKeyword(searchInput.trim());
    setPage(1);
  }, [searchInput]);

  // Reset selected when list changes
  useEffect(() => {
    setSelected(null);
  }, [keyword, curriculum, page]);

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Page header */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-primary-800 flex items-center justify-center">
          <BookOpen className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="font-display font-bold text-slate-800 text-lg leading-tight">
            Thesis Management
          </h1>
          <p className="text-xs text-slate-400">
            {data ? `${data.total} student${data.total !== 1 ? 's' : ''} with thesis records` : 'Loading…'}
          </p>
        </div>
      </div>

      {/* Search + filter bar */}
      <div className="card p-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              className="form-input pl-9"
              placeholder="Search by ID, name, thesis title, or advisor…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && applySearch()}
            />
          </div>
          <select
            className="form-input w-36"
            value={curriculum}
            onChange={(e) => { setCurriculum(e.target.value); setPage(1); setSelected(null); }}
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

      {/* Split-panel layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-5 items-start">

        {/* ── Left: student list ───────────────────────── */}
        <div className="card overflow-hidden">
          {isLoading ? (
            <TableSkeleton rows={6} cols={2} />
          ) : !data?.data.length ? (
            <EmptyState
              message="No thesis records match your search"
              icon={<BookOpen className="w-10 h-10" />}
            />
          ) : (
            <>
              <div className="divide-y divide-slate-100">
                {data.data.map((t: Thesis) => (
                  <ThesisListRow
                    key={t.student_id}
                    t={t}
                    selected={selected?.student_id === t.student_id}
                    onClick={() => setSelected(t)}
                  />
                ))}
              </div>
              {data.totalPages > 1 && (
                <Pagination
                  page={data.page}
                  totalPages={data.totalPages}
                  total={data.total}
                  pageSize={data.pageSize}
                  onPageChange={(p) => { setPage(p); setSelected(null); }}
                />
              )}
            </>
          )}
        </div>

        {/* ── Right: detail panel ──────────────────────── */}
        <div>
          {selected ? (
            <ThesisDetailPanel
              studentId={selected.student_id}
              studentName={`${selected.title ?? ''} ${selected.first_name_th ?? ''} ${selected.last_name_th ?? ''} (${selected.first_name_en ?? ''} ${selected.last_name_en ?? ''})`}
              onClose={() => setSelected(null)}
            />
          ) : (
            <div className="card border-dashed border-2 border-slate-200 flex flex-col items-center justify-center py-20 text-center">
              <BookOpen className="w-10 h-10 text-slate-200 mb-3" />
              <p className="text-sm font-medium text-slate-400">Select a student</p>
              <p className="text-xs text-slate-300 mt-1">
                Click any row on the left to view<br />thesis &amp; exam details
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
