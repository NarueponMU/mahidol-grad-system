'use client';

import { useState, useCallback } from 'react';
import {
  Search, Upload, UserPlus, ChevronUp, ChevronDown,
  Users, Filter, X,
} from 'lucide-react';
import { useStudents, useStudentRefs } from '../../hooks/useStudents';
import { useRole } from '../../lib/roleContext';
import { StatusBadge, TableSkeleton, Pagination, EmptyState } from '../../components/ui';
import StudentDetailModal from '../../components/students/StudentDetailModal';
import StudentFormModal from '../../components/students/StudentFormModal';
import ExcelUploadModal from '../../components/students/ExcelUploadModal';
import { Student, StudentFilters } from '../../types';

type SortField = 'id' | 'first_name_en' | 'last_name_en' | 'curriculum_code' | 'student_status';

export default function StudentsPage() {
  const { isAdmin } = useRole();
  const { data: refs } = useStudentRefs();

  const [filters, setFilters] = useState<StudentFilters>({
    page: 1, pageSize: 20, sortField: 'id', sortOrder: 'asc',
  });
  const [search, setSearch]           = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [detailOpen, setDetailOpen]           = useState(false);
  const [formOpen, setFormOpen]               = useState(false);
  const [uploadOpen, setUploadOpen]           = useState(false);

  const { data, isLoading, isError } = useStudents(filters);

  const applySearch = useCallback(() => {
    setFilters((f) => ({ ...f, keyword: search || undefined, page: 1 }));
  }, [search]);

  function setFilter(key: keyof StudentFilters, value: string) {
    setFilters((f) => ({ ...f, [key]: value || undefined, page: 1 }));
  }

  function clearFilters() {
    setSearch('');
    setFilters({ page: 1, pageSize: 20, sortField: 'id', sortOrder: 'asc' });
  }

  function toggleSort(field: SortField) {
    setFilters((f) => ({
      ...f,
      sortField: field,
      sortOrder: f.sortField === field && f.sortOrder === 'asc' ? 'desc' : 'asc',
    }));
  }

  function SortIcon({ field }: { field: SortField }) {
    if (filters.sortField !== field) return <span className="ml-1 opacity-30">↕</span>;
    return filters.sortOrder === 'asc'
      ? <ChevronUp   className="inline w-3 h-3 ml-1" />
      : <ChevronDown className="inline w-3 h-3 ml-1" />;
  }

  const activeFilterCount = [
    filters.curriculum_code, filters.curriculum_type,
    filters.student_status, filters.gender, filters.keyword,
  ].filter(Boolean).length;

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary-800 flex items-center justify-center">
            <Users className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-display font-bold text-slate-800 text-lg leading-tight">
              Student Registry
            </h1>
            <p className="text-xs text-slate-400">
              {data ? `${data.total} total students` : 'Loading…'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isAdmin && (
            <button className="btn-gold" onClick={() => setUploadOpen(true)}>
              <Upload className="w-4 h-4" /> Import Excel
            </button>
          )}
          <button className="btn-primary" onClick={() => { setSelectedStudent(null); setFormOpen(true); }}>
            <UserPlus className="w-4 h-4" /> Add Student
          </button>
        </div>
      </div>

      {/* Search + Filter bar */}
      <div className="card p-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              className="form-input pl-9 pr-4"
              placeholder="Search by ID, name, or email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && applySearch()}
            />
          </div>
          <button className="btn-primary" onClick={applySearch}>Search</button>
          <button
            className={`btn-ghost relative ${showFilters ? 'bg-slate-100' : ''}`}
            onClick={() => setShowFilters(!showFilters)}
          >
            <Filter className="w-4 h-4" /> Filters
            {activeFilterCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-gold-500 text-primary-900 text-[10px] font-bold flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>
          {activeFilterCount > 0 && (
            <button className="btn-ghost text-red-500" onClick={clearFilters}>
              <X className="w-4 h-4" /> Clear
            </button>
          )}
        </div>

        {showFilters && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3 pt-3 border-t border-slate-100 animate-slide-up">
            <div>
              <label className="form-label">Curriculum</label>
              <select
                className="form-input"
                value={filters.curriculum_code || ''}
                onChange={(e) => setFilter('curriculum_code', e.target.value)}
              >
                <option value="">All curricula</option>
                {refs?.curricula.map((c) => (
                  <option key={c.code} value={c.code}>{c.code}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="form-label">Type</label>
              <select
                className="form-input"
                value={filters.curriculum_type || ''}
                onChange={(e) => setFilter('curriculum_type', e.target.value)}
              >
                <option value="">All types</option>
                {refs?.curriculumTypes.map((ct) => (
                  <option key={ct.type_name} value={ct.type_name}>{ct.type_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="form-label">Status</label>
              <select
                className="form-input"
                value={filters.student_status || ''}
                onChange={(e) => setFilter('student_status', e.target.value)}
              >
                <option value="">All statuses</option>
                {['Active', 'Graduated', 'Inactive', 'Leave', 'Dropped'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="form-label">Gender</label>
              <select
                className="form-input"
                value={filters.gender || ''}
                onChange={(e) => setFilter('gender', e.target.value)}
              >
                <option value="">All genders</option>
                {refs?.genders.map((g) => (
                  <option key={g.code} value={g.code}>{g.code} — {g.label}</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {isLoading ? (
          <TableSkeleton rows={8} cols={7} />
        ) : isError ? (
          <div className="p-8 text-center text-sm text-red-500">Failed to load students. Check API connection.</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th onClick={() => toggleSort('id')} className="cursor-pointer select-none w-24">
                      ID <SortIcon field="id" />
                    </th>
                    <th>Title</th>
                    <th onClick={() => toggleSort('first_name_en')} className="cursor-pointer select-none">
                      Name (EN) <SortIcon field="first_name_en" />
                    </th>
                    <th>Name (TH)</th>
                    <th onClick={() => toggleSort('curriculum_code')} className="cursor-pointer select-none">
                      Curriculum <SortIcon field="curriculum_code" />
                    </th>
                    <th>Type</th>
                    <th onClick={() => toggleSort('student_status')} className="cursor-pointer select-none">
                      Status <SortIcon field="student_status" />
                    </th>
                    <th className="text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {!data?.data.length ? (
                    <tr>
                      <td colSpan={8}>
                        <EmptyState message="No students found matching your criteria" icon={<Users className="w-10 h-10" />} />
                      </td>
                    </tr>
                  ) : (
                    data.data.map((student) => (
                      <tr key={student.id}>
                        <td className="font-mono font-semibold text-primary-700">{student.id}</td>
                        <td className="text-slate-500">{student.title}</td>
                        <td className="font-medium">
                          {student.first_name_en} {student.last_name_en}
                        </td>
                        <td className="text-slate-600">
                          {student.first_name_th} {student.last_name_th}
                        </td>
                        <td>
                          <span className="badge badge-blue font-mono">{student.curriculum_code}</span>
                        </td>
                        <td className="text-slate-500 text-xs">{student.curriculum_type}</td>
                        <td><StatusBadge status={student.student_status} /></td>
                        <td className="text-center">
                          <button
                            onClick={() => { setSelectedStudent(student); setDetailOpen(true); }}
                            className="text-xs text-primary-600 font-semibold hover:text-primary-800 hover:underline transition-colors"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {data && data.totalPages > 1 && (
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

      {/* Modals */}
      <StudentDetailModal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        student={selectedStudent}
      />
      <StudentFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        student={null}
      />
      {isAdmin && (
        <ExcelUploadModal open={uploadOpen} onClose={() => setUploadOpen(false)} />
      )}
    </div>
  );
}
