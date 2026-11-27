import { useState } from 'react';
import {
  ArrowRight,
  Bell,
  Building2,
  CalendarDays,
  ClipboardList,
  Languages,
  Mic,
  Phone,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PHRASES, UI } from '../data/content';
import type { ViewId } from '../types';
import { EmergencySection } from './EmergencySection';
import { LanguageSelector } from './LanguageSelector';

type UiKey = keyof (typeof UI)['en'];

const SHORTCUTS: {
  labelKey: UiKey;
  subKey?: UiKey;
  view?: ViewId;
  icon: typeof Building2;
  tint: string;
  emergency?: boolean;
}[] = [
  { labelKey: 'shortcutHospitals', subKey: 'findHospitalsSub', view: 'hospitals', icon: Building2, tint: 'from-teal-100 to-emerald-50 text-teal-700' },
  { labelKey: 'shortcutRegistration', subKey: 'registrationGuideSub', view: 'guide', icon: ClipboardList, tint: 'from-sky-100 to-blue-50 text-sky-700' },
  { labelKey: 'shortcutPrepare', subKey: 'beforeYouGo', view: 'prep', icon: ClipboardList, tint: 'from-emerald-100 to-teal-50 text-emerald-700' },
  { labelKey: 'shortcutSummary', subKey: 'storedLocally', view: 'summary', icon: ClipboardList, tint: 'from-indigo-100 to-violet-50 text-indigo-700' },
  { labelKey: 'appointments', subKey: 'appointmentsSub', view: 'appointments', icon: CalendarDays, tint: 'from-violet-100 to-indigo-50 text-violet-700' },
  { labelKey: 'reminders', subKey: 'remindersSub', view: 'reminders', icon: Bell, tint: 'from-amber-100 to-orange-50 text-amber-700' },
  { labelKey: 'shortcutEmergency', subKey: 'emergencySub', icon: Phone, tint: 'from-red-100 to-rose-50 text-red-700', emergency: true },
];

export function Dashboard() {
  const { t, language, setLanguage, navigate, requestVoiceStart, messages, clearMessages } = useApp();
  const [confirmClear, setConfirmClear] = useState(false);

  const startVoice = () => {
    requestVoiceStart();
    navigate('voice');
  };

  return (
    <div className="space-y-7 pb-8">
      <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-600 via-brand-500 to-teal-500 p-6 text-white shadow-float sm:p-9">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-24 right-24 h-52 w-52 rounded-full bg-white/10" aria-hidden="true" />
        <div className="relative grid gap-8 md:grid-cols-[1.2fr_0.8fr] md:items-center">
          <div>
            <span className="chip bg-white/20 text-white">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {PHRASES[language].greeting.split('.')[0]}
            </span>
            <h1 className="mt-4 text-3xl font-extrabold leading-tight sm:text-4xl">{t.welcome}</h1>
            <p className="mt-2 max-w-xl text-base text-teal-50 sm:text-lg">{t.welcomeSub}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={startVoice}
                className="inline-flex min-h-[60px] items-center gap-3 rounded-2xl bg-white px-7 text-lg font-extrabold text-brand-800 shadow-lg transition hover:bg-teal-50 active:scale-[0.98]"
              >
                <Mic className="h-7 w-7" aria-hidden="true" />
                {t.talk}
              </button>
              <div className="w-44">
                <LanguageSelector compact />
              </div>
            </div>
            {language !== 'te' && (
              <button
                type="button"
                onClick={() => setLanguage('te')}
                className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold text-white hover:bg-white/25"
              >
                <Languages className="h-4 w-4" aria-hidden="true" />
                తెలుగులో వాడటం
              </button>
            )}
          </div>

          <div className="relative hidden justify-center md:flex" aria-hidden="true">
            <div className="mic-ring relative grid h-44 w-44 place-items-center rounded-full bg-white/15">
              <div className="grid h-32 w-32 place-items-center rounded-full bg-white text-brand-600 shadow-xl">
                <Mic className="h-16 w-16" aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="quick-actions">
        <h2 id="quick-actions" className="mb-4 text-xl font-extrabold text-brand-900">
          {t.quickActions}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SHORTCUTS.map((shortcut) => {
            const Icon = shortcut.icon;
            const inner = (
              <>
                <span className={`grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br ${shortcut.tint}`}>
                  <Icon className="h-8 w-8" aria-hidden="true" />
                </span>
                <span className="flex-1">
                  <span className="block text-lg font-extrabold text-slate-800">{t[shortcut.labelKey]}</span>
                  {shortcut.subKey && <span className="mt-1 block text-sm text-slate-600">{t[shortcut.subKey]}</span>}
                </span>
                {shortcut.emergency ? (
                  <span className="chip bg-red-100 font-bold text-red-800">112</span>
                ) : (
                  <ArrowRight className="h-5 w-5 shrink-0 text-brand-500 transition group-hover:translate-x-1" aria-hidden="true" />
                )}
              </>
            );
            const className = `card group flex min-h-[132px] items-center gap-4 text-left transition hover:-translate-y-0.5 hover:shadow-float ${
              shortcut.emergency ? 'border-red-200 bg-red-50/60' : ''
            }`;

            return shortcut.emergency ? (
              <a key={shortcut.labelKey} href="tel:112" className={className}>
                {inner}
              </a>
            ) : (
              <button
                key={shortcut.labelKey}
                type="button"
                onClick={() => shortcut.view && navigate(shortcut.view)}
                className={className}
              >
                {inner}
              </button>
            );
          })}
        </div>
      </section>

      <EmergencySection />

      <section className="card" aria-labelledby="recent-title">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id="recent-title" className="text-xl font-extrabold text-brand-900">
            {t.recentConversation}
          </h2>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmClear((value) => !value)}
              aria-expanded={confirmClear}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              {t.clearConversation}
            </button>
          )}
        </div>
        {confirmClear && messages.length > 0 && (
          <div role="alert" className="mb-3 rounded-2xl border border-amber-200 bg-amber-50 p-3">
            <p className="font-bold text-amber-900">{t.confirmResetTitle}</p>
            <p className="mt-1 text-sm text-amber-800">{t.confirmResetBody}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-primary min-h-[44px] bg-amber-700 px-4 py-2 text-sm hover:bg-amber-800"
                onClick={() => {
                  clearMessages();
                  setConfirmClear(false);
                }}
              >
                {t.yesClear}
              </button>
              <button type="button" className="btn-secondary min-h-[44px] px-4 py-2 text-sm" onClick={() => setConfirmClear(false)}>
                {t.cancel}
              </button>
            </div>
          </div>
        )}
        {messages.length === 0 ? (
          <p className="rounded-2xl bg-slate-50 p-4 text-base text-slate-600">{t.noConversation}</p>
        ) : (
          <ul className="space-y-3">
            {messages.slice(-3).map((message) => (
              <li key={message.id} className="rounded-2xl bg-slate-50 p-4">
                <span className="text-xs font-bold uppercase tracking-wide text-brand-700">
                  {message.role === 'user' ? t.voice : 'AwaazCare'}
                </span>
                <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-slate-700">{message.text}</p>
              </li>
            ))}
          </ul>
        )}
        <button type="button" onClick={startVoice} className="btn-secondary mt-4 w-full">
          <Mic className="h-5 w-5" aria-hidden="true" />
          {t.talk}
        </button>
      </section>

      <p className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-800">{t.demoData}</p>
    </div>
  );
}
