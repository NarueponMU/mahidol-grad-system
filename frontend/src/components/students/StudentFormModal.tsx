'use client';

import { useState, useEffect } from 'react';
import { Modal, FormField, ErrorAlert } from '../ui';
import { useStudentRefs, useCreateStudent, useUpdateStudent } from '../../hooks/useStudents';
import { Student } from '../../types';

interface StudentFormModalProps {
  open:      boolean;
  onClose:   () => void;
  student?:  Student | null;  // null = create mode
}

const STATUSES = ['Active', 'Graduated', 'Inactive', 'Leave', 'Dropped'];

function emptyForm(): Partial<Student> {
  return {
    id: '', title: '', first_name_th: '', middle_name_th: '',
    last_name_th: '', first_name_en: '', middle_name_en: '', last_name_en: '',
    gender: '', curriculum_code: '', curriculum_type: '',
    mu_email: '', non_mu_email: '', student_status: 'Active',
    graduation_date: '', last_semester: '',
  };
}

export default function StudentFormModal({ open, onClose, student }: StudentFormModalProps) {
  const isEdit = !!student;
  const { data: refs } = useStudentRefs();
  const createMutation = useCreateStudent();
  const updateMutation = useUpdateStudent(student?.id || '');

  const [form, setForm]     = useState<Partial<Student>>(emptyForm());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState('');

  useEffect(() => {
    if (open) {
      setForm(student ? { ...student } : emptyForm());
      setErrors({});
      setApiError('');
    }
  }, [open, student]);

  const set = (field: keyof Student) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  function validate(): boolean {
    const errs: Record<string, string> = {};
    if (!isEdit && !/^\d{7}$/.test(form.id || ''))
      errs.id = 'ID must be exactly 7 numeric digits';
    if (!form.title)           errs.title          = 'Required';
    if (!form.first_name_th)   errs.first_name_th  = 'Required';
    if (!form.last_name_th)    errs.last_name_th   = 'Required';
    if (!form.first_name_en)   errs.first_name_en  = 'Required';
    if (!form.last_name_en)    errs.last_name_en   = 'Required';
    if (!form.gender)          errs.gender         = 'Required';
    if (!form.curriculum_code) errs.curriculum_code = 'Required';
    if (!form.curriculum_type) errs.curriculum_type = 'Required';
    if (form.mu_email && !form.mu_email.endsWith('@student.mahidol.ac.th'))
      errs.mu_email = 'Must end with @student.mahidol.ac.th';
    if (form.non_mu_email && form.non_mu_email.endsWith('@student.mahidol.ac.th'))
      errs.non_mu_email = 'Must NOT use @student.mahidol.ac.th domain';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit() {
    if (!validate()) return;
    setApiError('');
    try {
      if (isEdit) {
        await updateMutation.mutateAsync(form);
      } else {
        await createMutation.mutateAsync(form as Omit<Student, 'created_at' | 'updated_at'>);
      }
      onClose();
    } catch (err: any) {
      setApiError(err.message || 'Failed to save student');
    }
  }

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit Student — ${student?.id}` : 'Add New Student'}
      subtitle={isEdit ? `${student?.first_name_en} ${student?.last_name_en}` : 'Enter student details below'}
      size="lg"
      footer={
        <>
          <button className="btn-ghost" onClick={onClose} disabled={isPending}>Cancel</button>
          <button className="btn-primary" onClick={handleSubmit} disabled={isPending}>
            {isPending ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Student'}
          </button>
        </>
      }
    >
      <div className="space-y-5">
        {apiError && <ErrorAlert message={apiError} />}

        {/* Section: Identity */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
            <span className="w-4 h-px bg-gold-400 inline-block" /> Identity
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField label="Student ID" required error={errors.id}>
              <input
                className="form-input"
                value={form.id || ''}
                onChange={set('id')}
                disabled={isEdit}
                placeholder="7-digit number"
                maxLength={7}
              />
            </FormField>
            <FormField label="Title" required error={errors.title}>
              <select className="form-input" value={form.title || ''} onChange={set('title')}>
                <option value="">Select…</option>
                {refs?.titles.map((t) => (
                  <option key={t.title} value={t.title}>{t.title}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Gender" required error={errors.gender}>
              <select className="form-input" value={form.gender || ''} onChange={set('gender')}>
                <option value="">Select…</option>
                {refs?.genders.map((g) => (
                  <option key={g.code} value={g.code}>{g.code} — {g.label}</option>
                ))}
              </select>
            </FormField>
          </div>
        </div>

        {/* Section: Thai Name */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
            <span className="w-4 h-px bg-gold-400 inline-block" /> Thai Name
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField label="First Name (TH)" required error={errors.first_name_th}>
              <input className="form-input" value={form.first_name_th || ''} onChange={set('first_name_th')} placeholder="ชื่อ" />
            </FormField>
            <FormField label="Middle Name (TH)">
              <input className="form-input" value={form.middle_name_th || ''} onChange={set('middle_name_th')} placeholder="ชื่อกลาง" />
            </FormField>
            <FormField label="Last Name (TH)" required error={errors.last_name_th}>
              <input className="form-input" value={form.last_name_th || ''} onChange={set('last_name_th')} placeholder="นามสกุล" />
            </FormField>
          </div>
        </div>

        {/* Section: English Name */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
            <span className="w-4 h-px bg-gold-400 inline-block" /> English Name
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField label="First Name (EN)" required error={errors.first_name_en}>
              <input className="form-input" value={form.first_name_en || ''} onChange={set('first_name_en')} placeholder="First name" />
            </FormField>
            <FormField label="Middle Name (EN)">
              <input className="form-input" value={form.middle_name_en || ''} onChange={set('middle_name_en')} placeholder="Middle name" />
            </FormField>
            <FormField label="Last Name (EN)" required error={errors.last_name_en}>
              <input className="form-input" value={form.last_name_en || ''} onChange={set('last_name_en')} placeholder="Last name" />
            </FormField>
          </div>
        </div>

        {/* Section: Program */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
            <span className="w-4 h-px bg-gold-400 inline-block" /> Program
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField label="Curriculum Code" required error={errors.curriculum_code}>
              <select className="form-input" value={form.curriculum_code || ''} onChange={set('curriculum_code')}>
                <option value="">Select…</option>
                {refs?.curricula.map((c) => (
                  <option key={c.code} value={c.code}>{c.code}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Curriculum Type" required error={errors.curriculum_type}>
              <select className="form-input" value={form.curriculum_type || ''} onChange={set('curriculum_type')}>
                <option value="">Select…</option>
                {refs?.curriculumTypes.map((ct) => (
                  <option key={ct.type_name} value={ct.type_name}>{ct.type_name}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Student Status">
              <select className="form-input" value={form.student_status || 'Active'} onChange={set('student_status')}>
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </FormField>
          </div>
        </div>

        {/* Section: Contact */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
            <span className="w-4 h-px bg-gold-400 inline-block" /> Contact
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="MU Email" error={errors.mu_email}>
              <input
                className="form-input" type="email"
                value={form.mu_email || ''} onChange={set('mu_email')}
                placeholder="xxxx@student.mahidol.ac.th"
              />
            </FormField>
            <FormField label="Non-MU Email" error={errors.non_mu_email}>
              <input
                className="form-input" type="email"
                value={form.non_mu_email || ''} onChange={set('non_mu_email')}
                placeholder="personal@gmail.com"
              />
            </FormField>
          </div>
        </div>

        {/* Section: Academic */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
            <span className="w-4 h-px bg-gold-400 inline-block" /> Academic
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Graduation Date">
              <input className="form-input" type="date" value={form.graduation_date?.slice(0, 10) || ''} onChange={set('graduation_date')} />
            </FormField>
            <FormField label="Last Semester">
              <input className="form-input" value={form.last_semester || ''} onChange={set('last_semester')} placeholder="e.g. 2/2566" />
            </FormField>
          </div>
        </div>
      </div>
    </Modal>
  );
}
