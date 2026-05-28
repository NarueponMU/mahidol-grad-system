'use client';

import { useQuery } from '@tanstack/react-query';
import {
  Users, BookOpen, Calendar, Activity, ArrowRight,
  TrendingUp, GraduationCap, ClipboardCheck, Upload,
  AlertCircle,
} from 'lucide-react';
import Link from 'next/link';
import apiClient from '../lib/apiClient';
import { useRole } from '../lib/roleContext';
import { PaginatedResponse, Student, Thesis } from '../types';
import { StatusBadge } from '../components/ui';

// ── Stat card ────────────────────────────────────────────────────
interface StatCardProps {
  label:    string;
  value:    string | number;
  sub?:     string;
  icon:     React.ElementType;
  iconBg:   string;
  iconColor:string;
  href:     string;
  trend?:   string;
}
function StatCard({ label, value, sub, icon: Icon, iconBg, iconColor, href, trend }: StatCardProps) {
  return (
    <Link
      href={href}
      className="card group p-5 flex items-start gap-4 hover:shadow-card-md transition-all duration-200
                 hover:border-primary-200 hover:-translate-y-0.5"
    >
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${iconBg}`}>
        <Icon className={`w-5 h-5 ${iconColor}`} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</p>
        <p className="font-display text-2xl font-bold text-slate-800 mt-0.5">{value}</p>
        {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
      </div>
      <div className="flex flex-col items-end gap-1 flex-shrink-0">
        <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-primary-500 transition-colors" />
        {trend && (
          <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
            {trend}
          </span>
        )}
      </div>
    </Link>
  );
}

// ── Mini progress bar ─────────────────────────────────────────────
function MiniBar({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-slate-500">{label}</span>
        <span className="font-semibold text-slate-700">{value} <span className="text-slate-400 font-normal">({pct}%)</span></span>
      </div>
      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { role, isAdmin } = useRole();

  // Students - recent 6 + total
  const { data: studentsData, isLoading: sLoading } = useQuery({
    queryKey: ['dashboard-students'],
    queryFn: () =>
      apiClient
        .get<PaginatedResponse<Student>>('/api/students', {
          params: { pageSize: 6, sortField: 'created_at', sortOrder: 'desc' },
        })
        .then((r) => r.data),
  });

  // Students by status breakdown
  const { data: activeData }    = useQuery({
    queryKey: ['dashboard-active'],
    queryFn:  () => apiClient.get<PaginatedResponse<Student>>('/api/students', { params: { student_status: 'Active',    pageSize: 1 } }).then(r => r.data),
  });
  const { data: graduatedData } = useQuery({
    queryKey: ['dashboard-graduated'],
    queryFn:  () => apiClient.get<PaginatedResponse<Student>>('/api/students', { params: { student_status: 'Graduated', pageSize: 1 } }).then(r => r.data),
  });

  // Thesis total
  const { data: thesesData } = useQuery({
    queryKey: ['dashboard-theses'],
    queryFn:  () => apiClient.get<PaginatedResponse<Thesis>>('/api/theses', { params: { pageSize: 1 } }).then(r => r.data),
  });

  const totalStudents  = studentsData?.total  ?? 0;
  const totalTheses    = thesesData?.total    ?? 0;
  const totalActive    = activeData?.total    ?? 0;
  const totalGraduated = graduatedData?.total ?? 0;
  const recentStudents = studentsData?.data   ?? [];

  const today = new Date().toLocaleDateString('th-TH', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  return (
    <div className="space-y-6 animate-fade-in">

      {/* ── Hero banner ────────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl bg-primary-900 p-6 text-white shadow-lg">
        {/* Gold gradient orb */}
        <div
          className="absolute -right-16 -top-16 w-64 h-64 rounded-full opacity-[0.07]"
          style={{ background: 'radial-gradient(circle, #D4AF37 0%, transparent 70%)' }}
        />
        <div
          className="absolute right-1/4 bottom-0 w-32 h-32 rounded-full opacity-[0.05]"
          style={{ background: 'radial-gradient(circle, #D4AF37 0%, transparent 70%)' }}
        />
        <div className="relative flex items-start justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-7 h-7 rounded-md bg-gold-500 flex items-center justify-center">
                <GraduationCap className="w-4 h-4 text-primary-900" />
              </div>
              <span className="text-gold-400 text-xs font-bold uppercase tracking-widest">
                Mahidol University · Faculty of ICT
              </span>
            </div>
            <h1 className="font-display text-2xl font-bold leading-tight">
              Graduate Management System
            </h1>
            <p className="text-primary-300 text-sm mt-1">
              {today} ·{' '}
              <span className="capitalize text-gold-300 font-semibold">{role}</span> session
            </p>
          </div>
          <div className="flex flex-col gap-2 text-right">
            <div className="text-xs text-primary-300 uppercase tracking-wider">System Status</div>
            <div className="flex items-center gap-2 justify-end">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-sm font-semibold text-emerald-300">All Systems Online</span>
            </div>
            {isAdmin && (
              <Link href="/students" className="btn-gold text-xs mt-1 self-end">
                <Upload className="w-3 h-3" /> Import Students
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* ── Stat cards ─────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Students"
          value={sLoading ? '…' : totalStudents}
          sub={`${totalActive} currently active`}
          icon={Users}
          iconBg="bg-blue-50"
          iconColor="text-blue-700"
          href="/students"
        />
        <StatCard
          label="Graduated"
          value={sLoading ? '…' : totalGraduated}
          sub="Students completed"
          icon={GraduationCap}
          iconBg="bg-emerald-50"
          iconColor="text-emerald-700"
          href="/students"
        />
        <StatCard
          label="Thesis Records"
          value={totalTheses}
          sub="Linked to students"
          icon={BookOpen}
          iconBg="bg-amber-50"
          iconColor="text-amber-700"
          href="/thesis-management"
        />
        <StatCard
          label="Exam Schedules"
          value={totalTheses}
          sub="Track defense dates"
          icon={Calendar}
          iconBg="bg-violet-50"
          iconColor="text-violet-700"
          href="/exams"
        />
      </div>

      {/* ── Middle row: breakdown + quick actions ──────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Status breakdown */}
        <div className="card p-5">
          <h2 className="font-display font-semibold text-slate-800 text-sm mb-4 flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-primary-600" /> Student Status Breakdown
          </h2>
          {totalStudents === 0 ? (
            <div className="flex flex-col items-center justify-center py-6 text-slate-300">
              <AlertCircle className="w-8 h-8 mb-2" />
              <p className="text-xs">No data yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              <MiniBar label="Active"    value={totalActive}                            total={totalStudents} color="bg-emerald-400" />
              <MiniBar label="Graduated" value={totalGraduated}                         total={totalStudents} color="bg-blue-400"    />
              <MiniBar label="Other"     value={totalStudents - totalActive - totalGraduated} total={totalStudents} color="bg-slate-300" />
              <div className="pt-2 border-t border-slate-100 flex justify-between text-xs text-slate-400">
                <span>Thesis coverage</span>
                <span className="font-semibold text-slate-600">
                  {totalStudents > 0 ? Math.round((totalTheses / totalStudents) * 100) : 0}%
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Quick actions */}
        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 content-start">
          {[
            {
              label: 'Student Registry',
              desc:  'Search, view and manage all student profiles with advanced filters',
              href:  '/students',
              icon:  Users,
              bg:    'bg-blue-600',
              adminOnly: false,
            },
            {
              label: 'Thesis Records',
              desc:  'Link thesis information and advisor assignments per student',
              href:  '/thesis-management',
              icon:  BookOpen,
              bg:    'bg-amber-600',
              adminOnly: false,
            },
            {
              label: 'Exam Schedules',
              desc:  'Track proposal and defense dates, committee, and results',
              href:  '/exams',
              icon:  Calendar,
              bg:    'bg-violet-600',
              adminOnly: false,
            },
            {
              label: 'Audit Logs',
              desc:  'Review all INSERT / UPDATE actions with JSON diff viewer',
              href:  '/logs',
              icon:  Activity,
              bg:    'bg-slate-700',
              adminOnly: true,
            },
          ]
            .filter((item) => !item.adminOnly || isAdmin)
            .map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="card p-4 flex items-start gap-3 group hover:shadow-card-md
                           hover:border-primary-200 transition-all duration-200 hover:-translate-y-0.5"
              >
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${item.bg}`}>
                  <item.icon className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-800 group-hover:text-primary-700 transition-colors">
                    {item.label}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{item.desc}</p>
                </div>
              </Link>
            ))}
        </div>
      </div>

      {/* ── Recent students table ───────────────────────────────── */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h2 className="font-display font-semibold text-slate-800 text-sm flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary-600" />
            Recently Added Students
          </h2>
          <Link
            href="/students"
            className="text-xs text-primary-600 font-semibold hover:text-primary-800 flex items-center gap-1 transition-colors"
          >
            View all registry <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {sLoading ? (
          <div className="p-6 space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex gap-4">
                {[...Array(5)].map((_, j) => (
                  <div key={j} className="skeleton h-4 flex-1 rounded" />
                ))}
              </div>
            ))}
          </div>
        ) : recentStudents.length === 0 ? (
          <div className="py-16 flex flex-col items-center gap-3 text-slate-300">
            <Users className="w-12 h-12" />
            <p className="text-sm font-medium text-slate-400">No students yet</p>
            {isAdmin && (
              <Link href="/students" className="btn-gold text-xs">
                <Upload className="w-3 h-3" /> Import Excel to get started
              </Link>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student ID</th>
                  <th>Full Name (EN)</th>
                  <th>Full Name (TH)</th>
                  <th>Curriculum</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Added On</th>
                </tr>
              </thead>
              <tbody>
                {recentStudents.map((s) => (
                  <tr key={s.id}>
                    <td className="font-mono font-semibold text-primary-700">{s.id}</td>
                    <td className="font-medium text-slate-800">
                      {s.first_name_en} {s.middle_name_en ? s.middle_name_en + ' ' : ''}{s.last_name_en}
                    </td>
                    <td className="text-slate-600">
                      {s.title} {s.first_name_th} {s.last_name_th}
                    </td>
                    <td>
                      <span className="badge badge-blue font-mono">{s.curriculum_code}</span>
                    </td>
                    <td className="text-xs text-slate-500">{s.curriculum_type}</td>
                    <td><StatusBadge status={s.student_status} /></td>
                    <td className="text-xs text-slate-400 font-mono">
                      {s.created_at ? new Date(s.created_at).toLocaleDateString('en-GB') : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
