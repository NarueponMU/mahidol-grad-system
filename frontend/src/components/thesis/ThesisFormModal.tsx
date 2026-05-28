'use client';

import { useState, useEffect } from 'react';
import { Modal, FormField, ErrorAlert } from '../ui';
import { useCreateThesis, useUpdateThesis, useCreateExam, useUpdateExam } from '../../hooks/useThesis';
import { Thesis, ThesisExam } from '../../types';
import { Plus, X } from 'lucide-react';

interface Props {
  open:       boolean;
  onClose:    () => void;
  studentId:  string;
  thesis?:    Thesis | null;
  exam?:      ThesisExam | null;
  mode:       'thesis' | 'exam';
}

export default function ThesisFormModal({ open, onClose, studentId, thesis, exam, mode }: Props) {
  const isEdit = mode === 'thesis' ? !!thesis : !!exam;

  const createThesis = useCreateThesis();
  const updateThesis = useUpdateThesis(studentId);
  const createExam   = useCreateExam(studentId);
  const updateExam   = useUpdateExam(studentId);

  const [thesisForm, setThesisForm] = useState<Partial<Thesis>>({});
  const [examForm,   setExamForm]   = useState<Partial<ThesisExam>>({});
  const [committee,  setCommittee]  = useState<string[]>(['']);
  const [apiError,   setApiError]   = useState('');

  useEffect(() => {
    if (!open) return;
    setApiError('');
    if (mode === 'thesis') {
      setThesisForm(thesis ? { ...thesis } : { student_id: studentId });
    } else {
      setExamForm(exam ? { ...exam } : { student_id: studentId });
      setCommittee(exam?.committee_members?.length ? exam.committee_members : ['']);
    }
  }, [open, thesis, exam, mode, studentId]);

  const setT = (field: keyof Thesis) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => setThesisForm((p) => ({ ...p, [field]: e.target.value }));

  const setE = (field: keyof ThesisExam) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => setExamForm((p) => ({ ...p, [field]: e.target.value }));

  function setMember(index: number, value: string) {
    setCommittee((prev) => prev.map((m, i) => (i === index ? value : m)));
  }
  function addMember()    { setCommittee((p) => [...p, '']); }
  function removeMember(i: number) { setCommittee((p) => p.filter((_, idx) => idx !== i)); }

  async function handleSubmit() {
    setApiError('');
    try {
      if (mode === 'thesis') {
        if (isEdit) await updateThesis.mutateAsync(thesisForm);
        else        await createThesis.mutateAsync({ ...thesisForm, student_id: studentId });
      } else {
        const payload = { ...examForm, committee_members: committee.filter(Boolean) };
        if (isEdit) await updateExam.mutateAsync(payload);
        else        await createExam.mutateAsync(payload);
      }
      onClose();
    } catch (err: any) {
      setApiError(err.message || 'Failed to save');
    }
  }

  const isPending = createThesis.isPending || updateThesis.isPending ||
                    createExam.isPending   || updateExam.isPending;

  const title = mode === 'thesis'
    ? (isEdit ? 'Edit Thesis Information' : 'Add Thesis Information')
    : (isEdit ? 'Edit Exam Record'        : 'Add Exam Record');

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      subtitle={`Student ID: ${studentId}`}
      size="lg"
      footer={
        <>
          <button className="btn-ghost" onClick={onClose} disabled={isPending}>Cancel</button>
          <button className="btn-primary" onClick={handleSubmit} disabled={isPending}>
            {isPending ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Record'}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {apiError && <ErrorAlert message={apiError} />}

        {mode === 'thesis' ? (
          <>
            <FormField label="Thesis Title">
              <textarea
                className="form-input min-h-[80px] resize-none"
                value={thesisForm.thesis_title || ''}
                onChange={(e) => setThesisForm((p) => ({ ...p, thesis_title: e.target.value }))}
                placeholder="Full thesis title…"
              />
            </FormField>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Thesis Type">
                <select className="form-input" value={thesisForm.thesis_type || ''} onChange={setT('thesis_type')}>
                  <option value="">Select…</option>
                  <option value="Thesis">Thesis</option>
                  <option value="Independent Study">Independent Study</option>
                  <option value="Dissertation">Dissertation</option>
                </select>
              </FormField>
              <FormField label="Order Number">
                <input className="form-input" value={thesisForm.order_number || ''} onChange={setT('order_number')} />
              </FormField>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Primary Advisor">
                <input className="form-input" value={thesisForm.primary_advisor || ''} onChange={setT('primary_advisor')} placeholder="Full name" />
              </FormField>
              <FormField label="Co-Advisor">
                <input className="form-input" value={thesisForm.co_advisor || ''} onChange={setT('co_advisor')} placeholder="Full name" />
              </FormField>
            </div>
            <FormField label="Order Date">
              <input className="form-input" type="date" value={thesisForm.order_date?.slice(0, 10) || ''} onChange={setT('order_date')} />
            </FormField>
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Order Number">
                <input className="form-input" value={examForm.order_number || ''} onChange={setE('order_number')} />
              </FormField>
              <FormField label="Order Date">
                <input className="form-input" type="date" value={examForm.order_date?.slice(0, 10) || ''} onChange={setE('order_date')} />
              </FormField>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Proposal Date">
                <input className="form-input" type="date" value={examForm.proposal_date?.slice(0, 10) || ''} onChange={setE('proposal_date')} />
              </FormField>
              <FormField label="Defense Date">
                <input className="form-input" type="date" value={examForm.defense_date?.slice(0, 10) || ''} onChange={setE('defense_date')} />
              </FormField>
            </div>
            <FormField label="Exam Result">
              <select className="form-input" value={examForm.exam_result || ''} onChange={setE('exam_result')}>
                <option value="">Select…</option>
                <option value="Pass">Pass</option>
                <option value="Fail">Fail</option>
                <option value="Conditional Pass">Conditional Pass</option>
                <option value="Pending">Pending</option>
              </select>
            </FormField>
            <FormField label="Committee Members">
              <div className="space-y-2">
                {committee.map((member, i) => (
                  <div key={i} className="flex gap-2">
                    <input
                      className="form-input flex-1"
                      value={member}
                      onChange={(e) => setMember(i, e.target.value)}
                      placeholder={`Member ${i + 1}`}
                    />
                    {committee.length > 1 && (
                      <button onClick={() => removeMember(i)} className="btn-ghost p-2 text-red-500 hover:text-red-700">
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
                <button onClick={addMember} className="btn-ghost text-xs">
                  <Plus className="w-3.5 h-3.5" /> Add Member
                </button>
              </div>
            </FormField>
          </>
        )}
      </div>
    </Modal>
  );
}
