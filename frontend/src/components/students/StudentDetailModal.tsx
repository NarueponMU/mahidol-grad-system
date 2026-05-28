'use client';

import { useState } from 'react';
import { Pencil, Mail, BookOpen, User } from 'lucide-react';
import { Modal, StatusBadge } from '../ui';
import StudentFormModal from './StudentFormModal';
import { Student } from '../../types';

interface Props { open: boolean; onClose: () => void; student: Student | null; }

function Row({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex items-start gap-3 py-2.5 border-b border-slate-100 last:border-0">
      <span className="w-36 flex-shrink-0 text-xs font-semibold text-slate-400 uppercase tracking-wide pt-0.5">
        {label}
      </span>
      <span className="text-sm text-slate-700 font-medium">{value || <span className="text-slate-300 font-normal">—</span>}</span>
    </div>
  );
}

export default function StudentDetailModal({ open, onClose, student }: Props) {
  const [editOpen, setEditOpen] = useState(false);

  if (!student) return null;

  return (
    <>
      <Modal
        open={open && !editOpen}
        onClose={onClose}
        title={`Student Profile — ${student.id}`}
        subtitle={`${student.first_name_en} ${student.last_name_en}`}
        size="lg"
        footer={
          <button className="btn-primary" onClick={() => setEditOpen(true)}>
            <Pencil className="w-4 h-4" /> Edit Student
          </button>
        }
      >
        <div className="space-y-5">
          {/* Status Banner */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-primary-50 border border-primary-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary-800 flex items-center justify-center">
                <User className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="font-display font-semibold text-primary-900 text-base">
                  {student.title} {student.first_name_th} {student.middle_name_th || ''} {student.last_name_th}
                </p>
                <p className="text-xs text-primary-600 font-medium">
                  {student.first_name_en} {student.middle_name_en || ''} {student.last_name_en}
                </p>
              </div>
            </div>
            <StatusBadge status={student.student_status} />
          </div>

          {/* Sections */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="card p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
                <User className="w-3.5 h-3.5" /> Personal
              </h4>
              <Row label="Student ID" value={student.id} />
              <Row label="Title"      value={student.title} />
              <Row label="Gender"     value={student.gender} />
            </div>

            <div className="card p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
                <BookOpen className="w-3.5 h-3.5" /> Program
              </h4>
              <Row label="Curriculum"  value={student.curriculum_code} />
              <Row label="Type"        value={student.curriculum_type} />
              <Row label="Last Sem."   value={student.last_semester} />
              <Row label="Grad. Date"  value={student.graduation_date?.slice(0, 10) ?? undefined} />
            </div>

            <div className="card p-4 md:col-span-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
                <Mail className="w-3.5 h-3.5" /> Contact
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2">
                <Row label="MU Email"     value={student.mu_email ?? undefined} />
                <Row label="Non-MU Email" value={student.non_mu_email ?? undefined} />
              </div>
            </div>
          </div>

          <div className="text-[10px] text-slate-300 text-right">
            Created: {student.created_at?.slice(0, 10)} · Updated: {student.updated_at?.slice(0, 10)}
          </div>
        </div>
      </Modal>

      <StudentFormModal
        open={editOpen}
        onClose={() => { setEditOpen(false); onClose(); }}
        student={student}
      />
    </>
  );
}
