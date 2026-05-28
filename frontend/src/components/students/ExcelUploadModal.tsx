'use client';

import { useState, useRef, DragEvent } from 'react';
import { Upload, FileSpreadsheet, CheckCircle2, XCircle, AlertCircle, X, ChevronDown, ChevronRight } from 'lucide-react';
import { Modal } from '../ui';
import { useUploadStudents } from '../../hooks/useStudents';
import { UploadResult, ValidationError } from '../../types';

interface Props { open: boolean; onClose: () => void; }

export default function ExcelUploadModal({ open, onClose }: Props) {
  const [file, setFile]       = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [result, setResult]   = useState<UploadResult | null>(null);
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());
  const fileRef = useRef<HTMLInputElement>(null);
  const uploadMutation = useUploadStudents();

  function handleFile(f: File) {
    if (!f.name.match(/\.xlsx?$/i)) return;
    setFile(f);
    setResult(null);
  }

  function onDrop(e: DragEvent) {
    e.preventDefault(); setIsDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }

  async function handleUpload() {
    if (!file) return;
    try {
      const res = await uploadMutation.mutateAsync(file);
      setResult(res);
    } catch (err: any) {
      setResult({
        totalRows: 0, successCount: 0, errorCount: 1,
        inserted: [],
        errors: [{ row: 0, field: 'File', message: err.message }],
      });
    }
  }

  function toggleRow(row: number) {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      next.has(row) ? next.delete(row) : next.add(row);
      return next;
    });
  }

  // Group errors by row
  const errorsByRow = (result?.errors || []).reduce((acc, e) => {
    (acc[e.row] = acc[e.row] || []).push(e);
    return acc;
  }, {} as Record<number, ValidationError[]>);

  function handleClose() {
    setFile(null); setResult(null);
    setExpandedRows(new Set());
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Import Students from Excel"
      subtitle="Upload a GradStudent_Template.xlsx file"
      size="lg"
      footer={
        result ? (
          <button className="btn-primary" onClick={handleClose}>Done</button>
        ) : (
          <>
            <button className="btn-ghost" onClick={handleClose}>Cancel</button>
            <button
              className="btn-gold"
              onClick={handleUpload}
              disabled={!file || uploadMutation.isPending}
            >
              <Upload className="w-4 h-4" />
              {uploadMutation.isPending ? 'Processing…' : 'Upload & Validate'}
            </button>
          </>
        )
      }
    >
      <div className="space-y-5">
        {/* Drop zone */}
        {!result && (
          <div
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={onDrop}
            onClick={() => fileRef.current?.click()}
            className={`relative border-2 border-dashed rounded-xl p-10 text-center cursor-pointer
                        transition-all duration-200
                        ${isDragging
                          ? 'border-gold-500 bg-gold-50'
                          : file
                            ? 'border-primary-400 bg-primary-50'
                            : 'border-slate-300 hover:border-primary-400 hover:bg-slate-50'
                        }`}
          >
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
            />
            {file ? (
              <div className="flex flex-col items-center gap-2">
                <FileSpreadsheet className="w-10 h-10 text-primary-600" />
                <p className="font-semibold text-primary-800">{file.name}</p>
                <p className="text-xs text-slate-400">{(file.size / 1024).toFixed(1)} KB — Click to change</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <Upload className="w-10 h-10 text-slate-300" />
                <div>
                  <p className="font-semibold text-slate-600">Drop your Excel file here</p>
                  <p className="text-xs text-slate-400 mt-1">or click to browse · .xlsx / .xls supported</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Validation rules reminder */}
        {!result && (
          <div className="rounded-lg bg-amber-50 border border-amber-200 p-4">
            <p className="text-xs font-bold text-amber-700 mb-2 uppercase tracking-wider">Business Rules Applied</p>
            <ul className="space-y-1 text-xs text-amber-700">
              <li className="flex gap-2"><span className="font-mono bg-amber-200 px-1 rounded">VR-01</span> ID must be exactly 7 numeric digits</li>
              <li className="flex gap-2"><span className="font-mono bg-amber-200 px-1 rounded">VR-02</span> No duplicate IDs within the file</li>
              <li className="flex gap-2"><span className="font-mono bg-amber-200 px-1 rounded">VR-03</span> IDs must not exist in the database</li>
              <li className="flex gap-2"><span className="font-mono bg-amber-200 px-1 rounded">VR-11</span> MU email must end with @student.mahidol.ac.th</li>
              <li className="flex gap-2"><span className="font-mono bg-amber-200 px-1 rounded">VR-12</span> Non-MU email must NOT use Mahidol domain</li>
              <li className="flex gap-2"><span className="font-mono bg-amber-200 px-1 rounded">REF</span> Title, Gender, Curriculum Code/Type must match reference values</li>
            </ul>
          </div>
        )}

        {/* Results */}
        {result && (
          <div className="space-y-4 animate-fade-in">
            {/* Summary strip */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 text-center">
                <p className="text-2xl font-bold font-display text-slate-700">{result.totalRows}</p>
                <p className="text-xs text-slate-400 mt-0.5">Total Rows</p>
              </div>
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-4 text-center">
                <p className="text-2xl font-bold font-display text-emerald-700">{result.successCount}</p>
                <p className="text-xs text-emerald-600 mt-0.5">Imported</p>
              </div>
              <div className={`rounded-lg p-4 text-center border ${result.errorCount > 0 ? 'bg-red-50 border-red-200' : 'bg-slate-50 border-slate-200'}`}>
                <p className={`text-2xl font-bold font-display ${result.errorCount > 0 ? 'text-red-700' : 'text-slate-400'}`}>
                  {result.errorCount}
                </p>
                <p className={`text-xs mt-0.5 ${result.errorCount > 0 ? 'text-red-600' : 'text-slate-400'}`}>Errors</p>
              </div>
            </div>

            {/* Inserted IDs */}
            {result.inserted.length > 0 && (
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <p className="text-sm font-semibold text-emerald-700">Successfully Imported IDs</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {result.inserted.map((id) => (
                    <span key={id} className="font-mono text-xs bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">
                      {id}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Error log */}
            {result.errors.length > 0 && (
              <div className="rounded-lg border border-red-200 overflow-hidden">
                <div className="flex items-center gap-2 px-4 py-3 bg-red-50 border-b border-red-200">
                  <XCircle className="w-4 h-4 text-red-600" />
                  <p className="text-sm font-semibold text-red-700">Validation Errors ({result.errors.length})</p>
                </div>
                <div className="divide-y divide-red-100 max-h-64 overflow-y-auto">
                  {Object.entries(errorsByRow).map(([row, errs]) => (
                    <div key={row} className="bg-white">
                      <button
                        onClick={() => toggleRow(Number(row))}
                        className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-red-50 transition-colors text-left"
                      >
                        {expandedRows.has(Number(row))
                          ? <ChevronDown className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />
                          : <ChevronRight className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />
                        }
                        <AlertCircle className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />
                        <span className="text-xs font-semibold text-red-700">
                          {Number(row) === 0 ? 'File-level error' : `Row ${row}`}
                        </span>
                        <span className="ml-auto text-xs text-red-400">{errs.length} issue{errs.length > 1 ? 's' : ''}</span>
                      </button>
                      {expandedRows.has(Number(row)) && (
                        <div className="px-10 pb-3 space-y-1.5">
                          {errs.map((e, i) => (
                            <div key={i} className="flex gap-2 items-start">
                              <span className="font-mono text-[10px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded mt-0.5 flex-shrink-0">
                                {e.field}
                              </span>
                              <span className="text-xs text-red-600">{e.message}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
