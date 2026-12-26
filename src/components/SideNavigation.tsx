import { ArrowRight, ChevronDown, X } from 'lucide-react';
import { Link } from 'react-router-dom';

export const PSS_LOGO = 'https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/a84f56a0-4104-45b1-8c19-e9d129a3f77f.jpg';

type Action = { label: string } & (
  | { to: string; onClick?: () => void }
  | { onClick: () => void }
);

type Entry = Action & { active?: boolean; count?: number };
type Group = { label: string; subItems: Entry[] };
type Props = {
  items: (Entry | Group)[];
  actions: [Action, Action];
  linkLogoHome?: boolean;
  closeLabel?: string;
  onClose?: () => void;
};

function MenuAction({ item, className, children }: {
  item: Entry;
  className: string;
  children?: React.ReactNode;
}) {
  const props = {
    className,
    onClick: item.onClick,
    'aria-current': item.active ? 'page' as const : undefined,
    children: children ?? item.label,
  };
  return 'to' in item ? <Link to={item.to} {...props} /> : <button type="button" {...props} />;
}

function MenuItem({ item, nested = false }: { item: Entry; nested?: boolean }) {
  const className = nested
    ? 'w-full text-left py-2 text-sm flex items-center gap-3 ' + (item.active ? 'text-emerald-400' : 'text-slate-400 hover:text-white')
    : 'text-left text-base font-medium py-3 px-4 rounded-xl transition-all flex items-center justify-between group w-full ' +
      (item.active ? 'bg-emerald-600/10 text-emerald-400' : 'text-slate-300 hover:bg-slate-800 hover:text-white');

  return (
    <MenuAction item={item} className={className}>
      {item.label}
      {item.count !== undefined && (
        <span className={`ml-auto text-sm font-normal tabular-nums opacity-80 ${nested ? 'mr-4' : 'mr-2 pl-2'}`}>
          {item.count}
        </span>
      )}
      {!nested && (
        <ArrowRight aria-hidden="true" className={`w-4 h-4 shrink-0 transition-transform group-hover:translate-x-1 ${item.active ? 'opacity-100' : 'opacity-0'}`} />
      )}
    </MenuAction>
  );
}

export default function SideNavigation({ items, actions, linkLogoHome, closeLabel, onClose }: Props) {
  const action = 'block w-full py-3 text-center text-sm font-bold rounded-xl transition-colors';
  const brand = (
    <div className="flex h-10 items-center gap-2">
      <img src={PSS_LOGO} alt="PSS Trust logo" className="w-8 h-8 rounded-full" referrerPolicy="no-referrer"
        onError={event => {
          if (event.currentTarget.getAttribute('src') !== '/icon-192.png') { event.currentTarget.src = '/icon-192.png'; }
        }} />
      <span className="font-bold text-white">PSS Trust</span>
    </div>
  );
  return (
    <div className="flex h-full flex-col overflow-y-auto bg-slate-900 font-sans">
      <div className="shrink-0 p-6 border-b border-slate-800 flex justify-between items-center">
        {linkLogoHome ? <Link to="/" aria-label="PSS Trust home">{brand}</Link> : brand}
        {onClose && (
          <button type="button" aria-label={closeLabel} onClick={onClose}
            className="p-2 text-slate-400 hover:text-white transition-colors">
            <X className="w-6 h-6" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="flex-1 min-h-48 overflow-y-auto p-6">
        <div className="flex flex-col gap-2">
          {items.map(item => 'subItems' in item ? (
            <div key={item.label}>
              <div className="text-left text-base font-medium py-3 px-4 rounded-xl text-slate-300 flex items-center justify-between">
                {item.label}
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="ml-4 mt-2 flex flex-col gap-1 border-l border-slate-800 pl-4">
                {item.subItems.map(sub => <MenuItem key={sub.label} item={sub} nested />)}
              </div>
            </div>
          ) : <MenuItem key={item.label} item={item} />)}
        </div>
      </div>

      <div className="shrink-0 p-6 border-t border-slate-800 space-y-4">
        <MenuAction item={actions[0]} className={action + ' bg-white text-slate-900 hover:bg-slate-100'} />
        <MenuAction item={actions[1]} className={action + ' bg-emerald-600 text-white hover:bg-emerald-500'} />
      </div>
    </div>
  );
}
