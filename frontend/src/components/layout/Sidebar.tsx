'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  ClipboardList,
  ScrollText,
  GraduationCap,
} from 'lucide-react';
import { useRole } from '../../lib/roleContext';

const navItems = [
  { href: '/',                   label: 'Dashboard',       icon: LayoutDashboard, adminOnly: false },
  { href: '/students',           label: 'Student Registry', icon: Users,           adminOnly: false },
  { href: '/thesis-management',  label: 'Thesis Records',   icon: BookOpen,        adminOnly: false },
  { href: '/exams',              label: 'Exam Schedules',   icon: ClipboardList,   adminOnly: false },
  { href: '/logs',               label: 'Audit Logs',       icon: ScrollText,      adminOnly: true  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { role }  = useRole();
  const isAdmin   = role === 'admin';

  const visible = navItems.filter((item) => !item.adminOnly || isAdmin);

  return (
    <aside className="w-64 flex-shrink-0 bg-primary-900 flex flex-col h-full shadow-xl">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-primary-700">
        <div className="w-9 h-9 rounded-lg bg-gold-500 flex items-center justify-center flex-shrink-0">
          <GraduationCap className="w-5 h-5 text-primary-900" />
        </div>
        <div>
          <p className="font-display font-bold text-white text-sm leading-tight">Mahidol</p>
          <p className="text-gold-400 text-[10px] font-medium uppercase tracking-wider">Grad System</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        <p className="px-3 pt-1 pb-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">
          Navigation
        </p>
        {visible.map((item) => {
          const active = pathname === item.href ||
            (item.href !== '/' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-item ${active ? 'nav-item-active' : ''}`}
            >
              <item.icon className="w-4 h-4 flex-shrink-0" />
              <span>{item.label}</span>
              {item.adminOnly && (
                <span className="ml-auto text-[9px] bg-gold-500/20 text-gold-400 px-1.5 py-0.5 rounded font-semibold">
                  ADMIN
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Role badge */}
      <div className="px-5 py-4 border-t border-primary-700">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-primary-600 flex items-center justify-center text-xs font-bold text-white uppercase">
            {role[0]}
          </div>
          <div>
            <p className="text-xs text-white font-medium capitalize">{role}</p>
            <p className="text-[10px] text-slate-400">
              {isAdmin ? 'Full Access' : 'Limited Access'}
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
