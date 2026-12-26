import React, { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2, CalendarCheck, CalendarDays, ClipboardList, FileText, History, Home,
  KeyRound, LogOut, Megaphone, Menu, RefreshCw, Settings, UserCog, Users, X,
} from 'lucide-react';
import StaffAttendanceTools from './StaffAttendanceTools';

const sections = {
  students: { label: 'Students', icon: Users },
  applications: { label: 'Fee Applications', icon: FileText },
  attendance: { label: "Today's Attendance", icon: CalendarDays },
  incharges: { label: 'Manage Incharges', icon: UserCog },
  notices: { label: 'Notices', icon: Megaphone },
  branches: { label: 'Branches', icon: Building2 },
  'signup-code': { label: 'Signup Code', icon: KeyRound },
};

type Section = keyof typeof sections;
type Item<T extends Section> = { id: T; count?: number; label?: string };
type Props<T extends Section> = {
  roleName: string;
  subtitle: string;
  items: Item<T>[];
  active: T;
  onSelect: (id: T) => void;
  onSettings: () => void;
  onSignOut: () => void;
  onRefresh: () => void;
  children: React.ReactNode;
};

const row = 'flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 lg:py-2 text-left text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300';
const normal = row + ' text-slate-300 hover:bg-white/10 hover:text-white';
const selected = row + ' bg-teal-700 text-white';
const groupTitle = 'px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400';
const action = 'inline-flex min-h-10 min-w-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-100 focus-visible:outline-teal-700 sm:px-4';

export default function DashboardLayout<T extends Section>({
  roleName, subtitle, items, active, onSelect, onSettings, onSignOut, onRefresh, children,
}: Props<T>) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [rosterOpen, setRosterOpen] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const current = items.find(item => item.id === active);
  const title = rosterOpen ? 'Branch roster' : current?.label ?? sections[active].label;

  // A native modal keeps keyboard focus in the drawer and restores it on close.
  useLayoutEffect(() => {
    const dialog = drawer.current;
    if (!menuOpen || !dialog) return;
    const desktop = window.matchMedia('(min-width: 64rem)');
    const close = () => setMenuOpen(false);
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    dialog.showModal();
    desktop.addEventListener('change', close);
    return () => {
      dialog.close();
      document.documentElement.style.overflow = overflow;
      desktop.removeEventListener('change', close);
    };
  }, [menuOpen]);

  function showSection(id: T | 'roster' | 'back') {
    setMenuOpen(false);
    setRosterOpen(id === 'roster');
    if (id !== 'roster' && id !== 'back') onSelect(id);
    window.scrollTo(0, 0);
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  }

  function renderItem({ id, count, label }: Item<T>) {
    const { icon: Icon, label: defaultLabel } = sections[id];
    const isCurrent = !rosterOpen && id === active;
    return (
      <button key={id} type="button" className={isCurrent ? selected : normal}
        aria-current={isCurrent ? 'page' : undefined} onClick={() => showSection(id)}>
        <Icon size={18} className="shrink-0" aria-hidden="true" />
        <span>{label ?? defaultLabel}</span>
        {count !== undefined && (
          <span className="ml-auto min-w-6 rounded-md bg-white/10 px-1.5 py-0.5 text-center text-xs tabular-nums">
            {count}
          </span>
        )}
      </button>
    );
  }

  const navigation = (
    <div className="flex min-h-full flex-col bg-slate-900 text-white">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-4">
        <Link to="/" className="flex items-center gap-3 rounded-lg focus-visible:outline-teal-300">
          <img src="/icon-192.png" alt="" width={42} height={42} className="rounded-full bg-white" />
          <div>
            <p className="text-lg font-bold leading-tight">PSS Trust</p>
            <p className="mt-1 text-xs text-slate-300">{roleName} Dashboard</p>
          </div>
        </Link>
        <button type="button" aria-label="Close dashboard menu" onClick={() => setMenuOpen(false)}
          className="rounded-lg p-2 hover:bg-white/10 lg:hidden">
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <nav aria-label="Dashboard navigation" className="flex flex-1 flex-col px-3">
        <div className="py-4">
          <h2 className={groupTitle}>Management</h2>
          <div className="space-y-1 lg:space-y-0.5">{items.filter(item => item.id !== 'attendance').map(renderItem)}</div>
        </div>
        <div className="space-y-1 border-t border-white/10 py-4 lg:space-y-0.5">
          <h2 className={groupTitle}>Attendance</h2>
          {items.filter(item => item.id === 'attendance').map(renderItem)}
          <Link className={normal} to="/daily-attendance">
            <CalendarCheck size={18} aria-hidden="true" />Daily attendance
          </Link>
          <Link className={normal} to="/student-attendance">
            <History size={18} aria-hidden="true" />Attendance history
          </Link>
          <button type="button" className={rosterOpen ? selected : normal}
            aria-current={rosterOpen ? 'page' : undefined} onClick={() => showSection('roster')}>
            <ClipboardList size={18} aria-hidden="true" />View branch roster
          </button>
        </div>
        <div className="mt-auto space-y-1 border-t border-white/10 py-3">
          <Link className={normal} to="/">
            <Home size={18} aria-hidden="true" />Back to Home
          </Link>
          <button type="button" className={normal} onClick={() => { setMenuOpen(false); onSettings(); }}>
            <Settings size={18} aria-hidden="true" />Settings
          </button>
          <button type="button" className={row + ' text-rose-200 hover:bg-rose-400/10 hover:text-rose-100'}
            onClick={() => { setMenuOpen(false); onSignOut(); }}>
            <LogOut size={18} aria-hidden="true" />Sign out
          </button>
        </div>
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 overflow-y-auto overscroll-contain bg-slate-900 lg:block">
        {navigation}
      </aside>
      {menuOpen && (
        <dialog ref={drawer} aria-label="Dashboard menu" onCancel={() => setMenuOpen(false)}
          onClick={event => { if (event.target === event.currentTarget) setMenuOpen(false); }}
          className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-72 max-w-[90vw] overflow-y-auto overscroll-contain bg-slate-900 p-0 shadow-2xl backdrop:bg-slate-950/50">
          {navigation}
        </dialog>
      )}
      <div className="mx-auto max-w-7xl space-y-5 px-4 pb-8 pt-24 sm:px-6 lg:space-y-6 lg:px-7 lg:pt-7">
        <header className="fixed inset-x-0 top-0 z-30 flex h-20 items-center gap-3 border-b border-slate-200 bg-white px-4 sm:px-6 lg:static lg:h-auto lg:border-0 lg:bg-transparent lg:px-0">
          <button type="button" className={action + ' lg:hidden'} aria-label="Open dashboard menu"
            aria-haspopup="dialog" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}>
            <Menu size={20} aria-hidden="true" />
          </button>
          <div className="min-w-0 flex-1">
            <h1 ref={heading} tabIndex={-1} className="text-lg font-bold leading-tight tracking-tight text-slate-900 outline-none sm:text-2xl lg:text-3xl">
              {title}
            </h1>
            <p title={subtitle} className="mt-1 truncate text-xs text-slate-500 sm:text-sm">{subtitle}</p>
          </div>
          {rosterOpen ? (
            <button type="button" className={action} aria-label="Close branch roster" onClick={() => showSection('back')}>
              <X size={17} aria-hidden="true" /><span className="hidden sm:inline">Close branch roster</span>
            </button>
          ) : (
            <button type="button" className={action} aria-label="Refresh" onClick={onRefresh}>
              <RefreshCw size={16} aria-hidden="true" /><span className="hidden sm:inline">Refresh</span>
            </button>
          )}
        </header>
        {rosterOpen ? <StaffAttendanceTools /> : children}
      </div>
    </div>
  );
}
