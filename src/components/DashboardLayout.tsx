import React, { useLayoutEffect, useRef, useState } from 'react';
import { Menu, RefreshCw, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import SideNavigation from './SideNavigation';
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

const action = 'inline-flex min-h-10 min-w-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-100 focus-visible:outline-teal-700 sm:px-4';

export default function DashboardLayout<T extends Section>({
  roleName, subtitle, items, active, onSelect, onSettings, onSignOut, onRefresh, children,
}: Props<T>) {
  const [menuOpen, setMenuOpen] = useState(false);
  const reducedMotion = useReducedMotion();
  const [rosterOpen, setRosterOpen] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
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
    setRosterOpen(id === 'roster');
    if (id !== 'roster' && id !== 'back') { onSelect(id); }
    window.scrollTo(0, 0);
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  }

  const makeItem = ({ id, count, label }: Item<T>) => ({
    label: label ?? sections[id],
    count,
    active: !rosterOpen && id === active,
    onClick: () => showSection(id),
  });

  const navigation = (
    <nav aria-label="Dashboard navigation" className="h-full">
      <SideNavigation
        linkLogoHome
        closeLabel="Close dashboard menu"
        onClose={menuOpen ? () => setMenuOpen(false) : undefined}
        items={[
          ...items.filter(item => item.id !== 'attendance').map(makeItem),
          {
            label: 'Attendance',
            subItems: [
              ...items.filter(item => item.id === 'attendance').map(makeItem),
              { label: 'Daily attendance', to: '/daily-attendance' },
              { label: 'Attendance history', to: '/student-attendance' },
              { label: 'View branch roster', active: rosterOpen, onClick: () => showSection('roster') },
            ],
          },
          { label: 'Back to Home', to: '/' },
        ]}
        actions={[
          { label: 'Settings', onClick: () => { setMenuOpen(false); onSettings(); } },
          { label: 'Sign out', onClick: () => { setMenuOpen(false); onSignOut(); } },
        ]}
      />
    </nav>
  );

  return (
    <div className="min-h-screen bg-slate-50 lg:pl-[280px]">
      <aside aria-label={roleName + ' Dashboard'} className="fixed inset-y-0 left-0 z-40 hidden w-[280px] bg-slate-900 shadow-2xl lg:block">
        {navigation}
      </aside>
      {menuOpen && (
        <motion.dialog ref={drawer} aria-label="Dashboard menu" onCancel={() => setMenuOpen(false)}
          initial={reducedMotion ? false : { x: '-100%' }} animate={{ x: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          onClick={event => { if (event.target === event.currentTarget) { setMenuOpen(false); } }}
          className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-[280px] max-w-[90vw] overscroll-contain bg-slate-900 p-0 shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm">
          {navigation}
        </motion.dialog>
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
