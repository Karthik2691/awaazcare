import { HeartPulse, Mic, Phone, Type } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LanguageSelector } from './LanguageSelector';
import type { ViewId } from '../types';

const LINKS: {
  view: ViewId;
  key: 'hospitals' | 'guide' | 'appointments' | 'reminders' | 'shortcutPrepare' | 'shortcutSummary';
}[] = [
  { view: 'hospitals', key: 'hospitals' },
  { view: 'guide', key: 'guide' },
  { view: 'prep', key: 'shortcutPrepare' },
  { view: 'summary', key: 'shortcutSummary' },
  { view: 'appointments', key: 'appointments' },
  { view: 'reminders', key: 'reminders' },
];

export function Navbar() {
  const { t, view, navigate, requestVoiceStart, largeText, setLargeText } = useApp();

  return (
    <header className="sticky top-0 z-40 border-b border-teal-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          className="flex shrink-0 items-center gap-2.5 text-left"
        >
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-teal-500 text-white shadow-md">
            <Mic className="h-6 w-6" aria-hidden="true" />
          </span>
          <span>
            <span className="block text-lg font-extrabold leading-tight tracking-tight text-brand-900">
              {t.assistantName}
            </span>
            <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
              {t.welcomeSub}
            </span>
          </span>
        </button>

        <nav className="ml-auto hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {LINKS.map((link) => (
            <button
              key={link.view}
              type="button"
              onClick={() => navigate(link.view)}
              className={`rounded-xl px-3 py-2 text-sm font-semibold transition ${
                view === link.view ? 'bg-brand-50 text-brand-800' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {t[link.key]}
            </button>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2 lg:ml-3">
          <button
            type="button"
            onClick={() => setLargeText(!largeText)}
            aria-pressed={largeText}
            title={t.largeText}
            className={`grid h-12 w-12 place-items-center rounded-2xl border transition ${
              largeText
                ? 'border-brand-500 bg-brand-50 text-brand-800'
                : 'border-teal-100 bg-white text-slate-500 hover:bg-brand-50'
            }`}
          >
            <Type className="h-5 w-5" aria-hidden="true" />
            <span className="sr-only">{t.largeText}</span>
          </button>
          <div className="hidden sm:block">
            <LanguageSelector compact />
          </div>
          <a
            href="tel:112"
            className="grid h-12 w-12 place-items-center rounded-2xl border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
            aria-label={t.shortcutEmergency}
            title={t.shortcutEmergency}
          >
            <Phone className="h-5 w-5" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={() => {
              navigate('voice');
              requestVoiceStart();
            }}
            className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-600 text-white shadow-md hover:bg-brand-700"
            aria-label={t.talk}
          >
            <Mic className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="border-t border-teal-50 px-4 py-2 sm:hidden">
        <LanguageSelector compact />
      </div>
      <div className="hidden lg:block border-t border-teal-50">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-6 py-1.5 text-xs font-medium text-slate-500">
          <HeartPulse className="h-3.5 w-3.5 text-brand-500" aria-hidden="true" />
          {t.disclaimer}
        </div>
      </div>
    </header>
  );
}
