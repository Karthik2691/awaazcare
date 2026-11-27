import { Bell, Building2, CalendarDays, ClipboardList, Home, Mic } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ViewId } from '../types';

const ITEMS: { view: ViewId; icon: typeof Home; labelKey: 'home' | 'voice' | 'hospitals' | 'guide' | 'appointments' | 'reminders' }[] = [
  { view: 'dashboard', icon: Home, labelKey: 'home' },
  { view: 'voice', icon: Mic, labelKey: 'voice' },
  { view: 'hospitals', icon: Building2, labelKey: 'hospitals' },
  { view: 'guide', icon: ClipboardList, labelKey: 'guide' },
  { view: 'appointments', icon: CalendarDays, labelKey: 'appointments' },
  { view: 'reminders', icon: Bell, labelKey: 'reminders' },
];

export function BottomNav() {
  const { t, view, navigate, requestVoiceStart } = useApp();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-teal-100 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      aria-label={t.home}
    >
      <div className="mx-auto grid max-w-lg grid-cols-6">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const active = view === item.view;
          return (
            <button
              key={item.view}
              type="button"
              onClick={() => {
                navigate(item.view);
                if (item.view === 'voice') requestVoiceStart();
              }}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-[62px] flex-col items-center justify-center gap-1 px-1 py-2 text-[10px] font-semibold transition ${
                active ? 'bg-brand-50 text-brand-800' : 'text-slate-500'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="truncate">{t[item.labelKey]}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
