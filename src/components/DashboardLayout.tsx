import React, { useLayoutEffect, useRef, useState } from 'react';
import { Menu, RefreshCw, X, House, Search, Settings, LogOut, Users, FileText, CalendarCheck, UserCog, Megaphone, Building2, KeyRound, CalendarDays, History, ClipboardList } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router-dom';
import { PSS_LOGO } from './SideNavigation';
import StaffAttendanceTools from './StaffAttendanceTools';

const sections = {
  students: 'Students',
  applications: 'Fee Applications',
  attendance: "Today's Attendance",
  incharges: 'Manage Incharges',
  notices: 'Notices',
  branches: 'Branches',
  'signup-code': 'Signup Code',
};

const icons = {
  students: Users, applications: FileText, attendance: CalendarCheck,
  incharges: UserCog, notices: Megaphone, branches: Building2, 'signup-code': KeyRound,
};

const row = 'flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-colors xl:text-base';
const idle = ' border-slate-200 bg-white text-slate-600 shadow-[0_4px_0_#e2e8f0] hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800';
const selected = ' border-[#5973c5] bg-[#5973c5] text-white shadow-[0_4px_0_#405aa8]';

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

const action = 'inline-flex min-h-10 min-w-10 items-center justify-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-2.5 text-sm font-semibold text-blue-800 shadow-sm hover:bg-blue-100 focus-visible:outline-blue-700 sm:px-3';

export default function DashboardLayout<T extends Section>({
  roleName, subtitle, items, active, onSelect, onSettings, onSignOut, onRefresh, children,
}: Props<T>) {
  const [menuOpen, setMenuOpen] = useState(false);
  const reducedMotion = useReducedMotion();
  const [rosterOpen, setRosterOpen] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const [search, setSearch] = useState('');
  const current = items.find(item => item.id === active);
  const title = rosterOpen ? 'Branch roster' : current?.label ?? sections[active];

  // A native modal keeps keyboard focus in the drawer and restores it on close.
  useLayoutEffect(() => {
    const dialog = drawer.current;
    if (!menuOpen || !dialog) { return; }
    const desktop = window.matchMedia('(min-width: 64rem)');
    const close = () => setMenuOpen(false);
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    dialog.showModal();
    dialog.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'nearest' });
    desktop.addEventListener('change', close);
    return () => {
      dialog.close();
      document.documentElement.style.overflow = overflow;
      desktop.removeEventListener('change', close);
    };
  }, [menuOpen]);

  function showSection(id: T | 'roster' | 'back') {
    setMenuOpen(false);
    setSearch('');
    setRosterOpen(id === 'roster');
    if (id !== 'roster' && id !== 'back') { onSelect(id); }
    window.scrollTo(0, 0);
    requestAnimationFrame(() => document.getElementById('dashboard-title')?.focus({ preventScroll: true }));
  }

  const makeItem = ({ id, count, label }: Item<T>) => ({
    label: label ?? sections[id],
    icon: icons[id],
    count,
    active: !rosterOpen && id === active,
    onClick: () => showSection(id),
  });

  const links = [
    ...items.map(makeItem),
    { label: 'Daily attendance', icon: CalendarDays, to: '/daily-attendance' },
    { label: 'Attendance history', icon: History, to: '/student-attendance' },
    { label: 'View branch roster', icon: ClipboardList, active: rosterOpen, onClick: () => showSection('roster') },
  ].filter(item => item.label.toLowerCase().includes(search.trim().toLowerCase()));

  const navigation = (
    <nav aria-label="Dashboard navigation" className="flex h-full flex-col gap-5 overflow-y-auto border-r border-slate-200 bg-white px-5 py-6 xl:px-6">
      <div className="flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3" aria-label="PSS Trust home">
          <img src={PSS_LOGO} alt="" className="size-12 rounded-full object-contain" referrerPolicy="no-referrer"
            onError={e => { if (!e.currentTarget.src.endsWith('/icon-192.png')) {e.currentTarget.src = '/icon-192.png';} }} />
          <div className="border-l border-slate-200 pl-3">
            <div className="text-xl font-bold tracking-tight text-slate-900">PSS Trust</div>
            <div className="text-xs font-bold uppercase tracking-wider text-blue-700">Staff Portal</div>
          </div>
        </Link>
        {menuOpen && <button type="button" aria-label="Close dashboard menu" className="p-2" onClick={() => setMenuOpen(false)}><X size={20} /></button>}
      </div>
      <label className="flex shrink-0 items-center gap-3 rounded-xl border border-slate-200 px-3 py-3 text-slate-400 shadow-sm focus-within:ring-2 focus-within:ring-blue-500">
        <Search size={19} />
        <input type="search" aria-label="Search menu" placeholder="Search menu..." value={search}
          onChange={e => setSearch(e.target.value)} className="min-w-0 flex-1 text-sm text-slate-900 outline-none" />
      </label>
      <div className="space-y-3">
        {links.map(item => {
          const Icon = item.icon;
          const content = <>
            <Icon size={19} aria-hidden="true" className="shrink-0" />
            {item.label}
            {'count' in item && item.count !== undefined && <span className="ml-auto text-xs tabular-nums">{item.count}</span>}
          </>;
          if ('to' in item) {return <Link key={item.label} to={item.to} className={row + idle}>{content}</Link>;}
          return <button key={item.label} type="button" onClick={item.onClick} aria-current={item.active ? 'page' : undefined}
            className={row + (item.active ? selected : idle)}>{content}</button>;
        })}
        {!links.length && <p role="status" className="text-sm text-slate-500">No matching sections</p>}
      </div>
      <div className="space-y-3 border-t border-slate-200 pt-4">
        <button type="button" className={row + idle} onClick={() => { setMenuOpen(false); onSettings(); }}>
          <Settings size={19} /> Settings
        </button>
        <button type="button" className={row + ' border-red-200 bg-red-50 text-red-600 hover:bg-red-100'} onClick={() => { setMenuOpen(false); onSignOut(); }}>
          <LogOut size={19} /> Sign out
        </button>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-50 via-blue-50 to-indigo-100 bg-fixed lg:pl-[280px] xl:pl-[320px]">
      <aside aria-label={roleName + ' Dashboard'} className="fixed inset-y-0 left-0 z-40 hidden w-[280px] bg-white lg:block xl:w-[320px]">
        {navigation}
      </aside>
      {menuOpen && (
        <motion.dialog ref={drawer} aria-label="Dashboard menu" onCancel={() => setMenuOpen(false)}
          initial={reducedMotion ? false : { x: '-100%' }} animate={{ x: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          onClick={event => { if (event.target === event.currentTarget) { setMenuOpen(false); } }}
          className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-[280px] max-w-[90vw] overscroll-contain bg-white p-0 shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm">
          {navigation}
        </motion.dialog>
      )}
      <header className="sticky top-0 z-30 flex h-18 items-center gap-2 border-b border-slate-200 bg-white px-4 shadow-sm sm:gap-4 sm:px-6 lg:h-20 lg:px-8">
          <button type="button" className={action + ' lg:hidden'} aria-label="Open dashboard menu"
            aria-haspopup="dialog" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}>
            <Menu size={20} aria-hidden="true" />
          </button>
          <div className="min-w-0 flex-1 font-bold leading-tight tracking-tight text-blue-800 sm:text-lg 2xl:text-xl">
            <span className="hidden xl:inline">Potukuchi Somasundara Social Welfare &amp; Charitable Trust</span>
            <span className="xl:hidden">PSS Trust</span>
          </div>
          <Link to="/" aria-label="Back to Home" className={action + ' uppercase tracking-wide'}>
            <House size={16} /><span className="hidden sm:inline">Back to Home</span>
          </Link>
          <button type="button" onClick={onSettings} aria-label={roleName + ' settings'} className="flex items-center gap-3 border-l border-slate-200 pl-3 text-right sm:pl-5">
            <span className="hidden sm:block">
              <span className="block text-xs font-medium uppercase tracking-wide text-slate-500">Signed in as</span>
              <span className="text-sm font-bold text-slate-900">{roleName}</span>
            </span>
            <span className="grid size-10 place-items-center rounded-full border-2 border-white bg-indigo-100 text-sm font-bold text-indigo-800 shadow ring-1 ring-blue-100">
              {roleName.split(' ').map(word => word[0]).join('')}
            </span>
          </button>
      </header>
      <div className="mx-auto max-w-[1600px] space-y-5 px-4 py-6 sm:px-6 lg:space-y-6 lg:p-8">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <h1 id={'dashboard-title'} tabIndex={-1} className="text-lg font-bold leading-tight tracking-tight text-slate-900 outline-none sm:text-2xl lg:text-3xl">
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
        </div>
        {rosterOpen ? <StaffAttendanceTools /> : children}
      </div>
    </div>
  );
}
