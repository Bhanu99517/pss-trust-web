import { useState, type ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react';

type Props = {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  disabled: boolean;
  current?: boolean;
  action?: ReactNode;
};

export default function PasswordField({ id, label, value, onChange, disabled, current, action }: Props) {
  const [visible, setVisible] = useState(false);
  const tip = (visible ? 'Hide ' : 'Show ') + label.toLowerCase();
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <label htmlFor={id} className="text-sm font-bold text-slate-700">
          {label}
        </label>
        {action}
      </div>
      <div className="relative">
        <input
          id={id}
          name={id}
          type={visible && !disabled ? 'text' : 'password'}
          autoComplete={current ? 'current-password' : 'new-password'}
          minLength={current ? 1 : 10}
          maxLength={current ? 4096 : 72}
          autoCapitalize="none"
          spellCheck={false}
          autoCorrect="off"
          disabled={disabled}
          required
          placeholder={
            current
              ? 'Enter your password'
              : label === 'New password'
                ? 'At least 10 characters'
                : 'Re-enter your password'
          }
          className="w-full pl-4 pr-14 py-3 rounded-xl border border-slate-200 focus:border-slate-900 focus:ring-2 focus:ring-slate-200 outline-none transition-all"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          disabled={disabled}
          aria-controls={id}
          aria-label={tip}
          title={tip}
          onClick={() => setVisible((v) => !v)}
          className="absolute inset-y-0 right-0 w-12 flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-teal-700"
        >
          {visible ? <EyeOff aria-hidden="true" size={20} /> : <Eye aria-hidden="true" size={20} />}
        </button>
      </div>
    </div>
  );
}
