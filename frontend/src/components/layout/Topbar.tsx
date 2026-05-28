'use client';

import { usePathname } from 'next/navigation';
import { Shield, User, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { useRole } from '../../lib/roleContext';
import { UserRole } from '../../types';

const pageLabels: Record<string, string> = {
  '/':                  'Dashboard',
  '/students':          'Student Registry',
  '/thesis-management': 'Thesis Records',
  '/exams':             'Exam Schedules',
  '/logs':              'Audit Logs',
};

export default function Topbar() {
  const pathname = usePathname();
  const { role, setRole, isAdmin } = useRole();
  const [open, setOpen] = useState(false);

  const label = Object.entries(pageLabels).find(([key]) =>
    key === '/' ? pathname === '/' : pathname.startsWith(key)
  )?.[1] ?? 'Page';

  const roles: { value: UserRole; label: string; desc: string }[] = [
    { value: 'admin', label: 'Admin',  desc: 'Full system access'         },
    { value: 'staff', label: 'Staff',  desc: 'Read & update access'       },
  ];

  return (
    <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-6 flex-shrink-0">
      <div className="flex items-center gap-2">
        <h1 className="font-display font-semibold text-slate-800 text-base">{label}</h1>
        <span className="text-slate-300">·</span>
        <span className="text-xs text-slate-400">Mahidol University Information Technology</span>
      </div>

      {/* Role Switcher */}
      <div className="relative">
        <button
          onClick={() => setOpen(!open)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200
                     hover:border-primary-300 hover:bg-slate-50 transition-all duration-150"
        >
          {isAdmin
            ? <Shield className="w-4 h-4 text-gold-500" />
            : <User   className="w-4 h-4 text-slate-500" />
          }
          <span className="text-sm font-semibold text-slate-700 capitalize">{role}</span>
          <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>

        {open && (
          <div className="absolute right-0 top-full mt-1.5 w-52 bg-white rounded-xl shadow-card-md
                          border border-slate-200 z-50 overflow-hidden animate-fade-in">
            <div className="px-3 py-2 border-b border-slate-100">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Switch Role</p>
            </div>
            {roles.map((r) => (
              <button
                key={r.value}
                onClick={() => { setRole(r.value); setOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-slate-50
                            transition-colors duration-100 ${role === r.value ? 'bg-primary-50' : ''}`}
              >
                {r.value === 'admin'
                  ? <Shield className={`w-4 h-4 ${role === r.value ? 'text-gold-500' : 'text-slate-400'}`} />
                  : <User   className={`w-4 h-4 ${role === r.value ? 'text-primary-600' : 'text-slate-400'}`} />
                }
                <div>
                  <p className={`text-sm font-semibold ${role === r.value ? 'text-primary-800' : 'text-slate-700'}`}>
                    {r.label}
                  </p>
                  <p className="text-[10px] text-slate-400">{r.desc}</p>
                </div>
                {role === r.value && (
                  <span className="ml-auto w-1.5 h-1.5 rounded-full bg-gold-500" />
                )}
              </button>
            ))}
            <div className="px-3 py-2 border-t border-slate-100 bg-amber-50">
              <p className="text-[10px] text-amber-600 font-medium">
                ⚠ Testing mode — roles are simulated
              </p>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
