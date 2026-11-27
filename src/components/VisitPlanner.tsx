import { useState } from 'react';
import {
  Bell,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  FileText,
  Info,
  MapPin,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DOCUMENTS, GUIDE_STEPS, PHRASES } from '../data/content';
import { DEMO_HOSPITALS } from '../data/hospitals';
import { useLocalStorage } from '../hooks/useLocalStorage';
import type { AppointmentPlan, Reminder } from '../types';
import { DataNotice } from './DataNotice';
import { EmergencySection } from './EmergencySection';
import { JourneyProgress } from './JourneyProgress';

type Mode = 'prep' | 'summary';

function SummaryFacts() {
  const { t, language, journey } = useApp();
  const hospitals = (journey.hospitalIds ?? [])
    .map((id) => DEMO_HOSPITALS.find((hospital) => hospital.id === id))
    .filter((hospital): hospital is (typeof DEMO_HOSPITALS)[number] => Boolean(hospital));

  return (
    <section className="card" aria-labelledby="summary-facts-title">
      <h2 id="summary-facts-title" className="flex items-center gap-2 text-xl font-extrabold text-brand-900">
        <ClipboardList className="h-5 w-5 text-brand-600" aria-hidden="true" />
        {t.visitSummary}
      </h2>
      <dl className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-slate-50 p-4">
          <dt className="text-xs font-bold uppercase tracking-wide text-slate-500">{t.yourNeed}</dt>
          <dd className="mt-1 font-semibold text-slate-800">{journey.need ?? t.notAvailable}</dd>
        </div>
        <div className="rounded-2xl bg-slate-50 p-4">
          <dt className="text-xs font-bold uppercase tracking-wide text-slate-500">{t.yourCity}</dt>
          <dd className="mt-1 font-semibold text-slate-800">{journey.city ?? t.notAvailable}</dd>
        </div>
        <div className="rounded-2xl bg-slate-50 p-4">
          <dt className="text-xs font-bold uppercase tracking-wide text-slate-500">{t.yourDepartment}</dt>
          <dd className="mt-1 font-semibold text-slate-800">{journey.department ?? t.notAvailable}</dd>
        </div>
        <div className="rounded-2xl bg-slate-50 p-4">
          <dt className="text-xs font-bold uppercase tracking-wide text-slate-500">{t.language}</dt>
          <dd className="mt-1 font-semibold text-slate-800">
            {language === 'en' ? 'English' : language === 'te' ? 'తెలుగు' : language === 'hi' ? 'हिन्दी' : 'தமிழ்'}
          </dd>
        </div>
      </dl>

      <h3 className="mt-5 flex items-center gap-2 text-base font-extrabold text-brand-900">
        <Building2 className="h-4 w-4 text-brand-600" aria-hidden="true" />
        {t.shortlistedHospitals}
      </h3>
      {hospitals.length === 0 ? (
        <p className="mt-2 rounded-2xl bg-amber-50 p-3 text-sm text-amber-800">{t.noShortlist}</p>
      ) : (
        <ul className="mt-2 space-y-2">
          {hospitals.slice(0, 3).map((hospital) => (
            <li key={hospital.id} className="rounded-2xl border border-teal-100 p-3">
              <p className="font-bold text-slate-800">{hospital.name}</p>
              <p className="mt-0.5 flex items-start gap-1.5 text-sm text-slate-600">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                {hospital.address}
              </p>
              <DataNotice hospital={hospital} className="mt-2" />
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-sm text-slate-600">{PHRASES[language].noDiagnosis}</p>
    </section>
  );
}

function PrivacyPanel() {
  const { t, messages, clearMessages, resetJourney } = useApp();
  const { journey } = useApp();
  const [plans] = useLocalStorage<AppointmentPlan[]>('awaazcare.appointmentPlans', []);
  const [reminders] = useLocalStorage<Reminder[]>('awaazcare.reminders', []);
  const [confirm, setConfirm] = useState<'conversation' | 'journey' | null>(null);

  const savedItems = [
    { label: t.language, detail: t.stepLanguage },
    { label: t.recentConversation, detail: `${messages.length}` },
    { label: t.visitSummary, detail: `${Object.values(journey).filter(Boolean).length}` },
    { label: t.savedPlans, detail: `${plans.length}` },
    { label: t.yourReminders, detail: `${reminders.length}` },
  ];

  return (
    <section className="card" aria-labelledby="privacy-title">
      <h2 id="privacy-title" className="flex items-center gap-2 text-xl font-extrabold text-brand-900">
        <Info className="h-5 w-5 text-brand-600" aria-hidden="true" />
        {t.whatSaved}
      </h2>
      <p className="mt-2 text-sm text-slate-600">{t.storedLocally}</p>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {savedItems.map((item) => (
          <li key={item.label} className="rounded-2xl bg-slate-50 p-3 text-sm">
            <span className="block font-bold text-slate-800">{item.label}</span>
            <span className="text-slate-600">{item.detail}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs font-semibold text-slate-500">{t.whySaved}: {t.welcomeSub}</p>

      {confirm && (
        <div role="alert" className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="font-bold text-amber-900">
            {confirm === 'conversation' ? t.confirmResetTitle : t.confirmClearSummary}
          </p>
          <p className="mt-1 text-sm text-amber-800">
            {confirm === 'conversation' ? t.confirmResetBody : t.storedLocally}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-primary min-h-[44px] bg-amber-700 px-4 py-2 text-sm hover:bg-amber-800"
              onClick={() => {
                if (confirm === 'conversation') clearMessages();
                else resetJourney();
                setConfirm(null);
              }}
            >
              {t.yesClear}
            </button>
            <button type="button" className="btn-secondary min-h-[44px] px-4 py-2 text-sm" onClick={() => setConfirm(null)}>
              {t.cancel}
            </button>
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="btn-secondary min-h-[44px] px-4 py-2 text-sm" onClick={() => setConfirm('conversation')}>
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          {t.clearConversation}
        </button>
        <button type="button" className="btn-secondary min-h-[44px] px-4 py-2 text-sm" onClick={() => setConfirm('journey')}>
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          {t.clearVisitSummary}
        </button>
      </div>
    </section>
  );
}

export function VisitPlanner({ mode }: { mode: Mode }) {
  const { t, language, speak, navigate, journey, updateJourney } = useApp();
  const [plans] = useLocalStorage<AppointmentPlan[]>('awaazcare.appointmentPlans', []);
  const [reminders] = useLocalStorage<Reminder[]>('awaazcare.reminders', []);
  const [showAllDocuments, setShowAllDocuments] = useState(false);
  const [showAllSteps, setShowAllSteps] = useState(false);

  const documents = DOCUMENTS[language];
  const steps = GUIDE_STEPS[language];
  const isPrep = mode === 'prep';

  const readPrep = () => {
    const summary = `${t.visitSummary}. ${t.yourNeed}: ${journey.need ?? t.notAvailable}. ${t.yourCity}: ${journey.city ?? t.notAvailable}. ${t.documentsChecklist}: ${documents.join('. ')}`;
    speak(summary);
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-brand-900">
            {isPrep ? t.shortcutPrepare : t.shortcutSummary}
          </h1>
          <p className="mt-1 max-w-2xl text-base text-slate-600">
            {isPrep ? t.beforeYouGo : t.storedLocally}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isPrep && (
            <button type="button" onClick={readPrep} className="btn-primary text-sm">
              <Volume2 className="h-5 w-5" aria-hidden="true" />
              {t.readAloud}
            </button>
          )}
          <button type="button" onClick={() => navigate(isPrep ? 'summary' : 'prep')} className="btn-secondary text-sm">
            {isPrep ? t.shortcutSummary : t.shortcutPrepare}
          </button>
        </div>
      </div>

      <JourneyProgress />
      <SummaryFacts />

      {isPrep ? (
        <>
          <section className="card" aria-labelledby="prep-documents">
            <div className="flex flex-wrap items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sky-100 text-sky-700">
                <FileText className="h-6 w-6" aria-hidden="true" />
              </span>
              <h2 id="prep-documents" className="flex-1 text-xl font-extrabold text-brand-900">
                {t.documentsChecklist}
              </h2>
              <button
                type="button"
                onClick={() => speak(`${t.documentsChecklist}. ${documents.join('. ')}`)}
                className="btn-secondary text-sm"
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                {t.readDocuments}
              </button>
            </div>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {(showAllDocuments ? documents : documents.slice(0, 3)).map((document) => (
                <li key={document} className="flex gap-2 rounded-2xl bg-slate-50 p-3 text-sm text-slate-700">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                  {document}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setShowAllDocuments((value) => !value)}
              className="mt-3 text-sm font-bold text-brand-700 underline"
              aria-expanded={showAllDocuments}
            >
              {showAllDocuments ? t.showLess : t.showAll}
            </button>
            <DataNotice className="mt-3" />
          </section>

          <section className="card" aria-labelledby="prep-steps">
            <h2 id="prep-steps" className="flex items-center gap-2 text-xl font-extrabold text-brand-900">
              <ClipboardList className="h-5 w-5 text-brand-600" aria-hidden="true" />
              {t.registrationChecklist}
            </h2>
            <ol className="mt-4 space-y-2">
              {(showAllSteps ? steps : steps.slice(0, 3)).map((step, index) => (
                <li key={step.title} className="flex gap-3 rounded-2xl bg-slate-50 p-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-600 text-sm font-bold text-white" aria-hidden="true">
                    {index + 1}
                  </span>
                  <div>
                    <p className="font-bold text-slate-800">{step.title}</p>
                    <p className="mt-0.5 text-sm text-slate-600">{step.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowAllSteps((value) => !value)}
                className="btn-secondary min-h-[44px] px-4 py-2 text-sm"
                aria-expanded={showAllSteps}
              >
                {showAllSteps ? t.showLess : t.showAll}
              </button>
              <button type="button" onClick={() => navigate('guide')} className="btn-secondary min-h-[44px] px-4 py-2 text-sm">
                {t.registrationGuide}
              </button>
              <button
                type="button"
                onClick={() => updateJourney({ visitPrepared: true })}
                className="btn-primary min-h-[44px] px-4 py-2 text-sm"
                disabled={Boolean(journey.visitPrepared)}
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {journey.visitPrepared ? t.stepDone : t.saveAnswer}
              </button>
            </div>
          </section>
        </>
      ) : (
        <>
          <section className="card" aria-labelledby="summary-saved">
            <h2 id="summary-saved" className="flex items-center gap-2 text-xl font-extrabold text-brand-900">
              <CalendarDays className="h-5 w-5 text-brand-600" aria-hidden="true" />
              {t.savedPlans}
            </h2>
            {plans.length === 0 ? (
              <p className="mt-3 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">{t.noPlans}</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {plans.map((plan) => {
                  const hospital = DEMO_HOSPITALS.find((item) => item.id === plan.hospitalId);
                  return (
                    <li key={plan.id} className="rounded-2xl bg-brand-50 p-3">
                      <p className="font-bold text-slate-800">{hospital?.name ?? t.notAvailable}</p>
                      <p className="text-sm text-slate-600">
                        {plan.department} · {plan.date} · {plan.time}
                      </p>
                      <p className="mt-1 text-xs font-semibold text-amber-800">{t.planOnly}</p>
                    </li>
                  );
                })}
              </ul>
            )}
            <button type="button" onClick={() => navigate('appointments')} className="btn-secondary mt-4 min-h-[44px] px-4 py-2 text-sm">
              {t.appointments}
            </button>
          </section>

          <section className="card" aria-labelledby="summary-reminders">
            <h2 id="summary-reminders" className="flex items-center gap-2 text-xl font-extrabold text-brand-900">
              <Bell className="h-5 w-5 text-brand-600" aria-hidden="true" />
              {t.yourReminders}
            </h2>
            {reminders.length === 0 ? (
              <p className="mt-3 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">{t.noReminders}</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {reminders.slice(0, 5).map((reminder) => (
                  <li key={reminder.id} className="flex items-start gap-2 rounded-2xl bg-slate-50 p-3 text-sm">
                    <Bell className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                    <span>
                      <span className="block font-bold text-slate-800">{reminder.title}</span>
                      <span className="text-slate-600">
                        {reminder.date} {reminder.time}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <button type="button" onClick={() => navigate('reminders')} className="btn-secondary mt-4 min-h-[44px] px-4 py-2 text-sm">
              {t.reminders}
            </button>
          </section>

          <section className="card" aria-labelledby="summary-next">
            <h2 id="summary-next" className="text-xl font-extrabold text-brand-900">{t.afterRegistration}</h2>
            <p className="mt-2 text-base leading-relaxed text-slate-700">{PHRASES[language].registration}</p>
            <div className="mt-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-800">
              <p className="font-bold">{t.queueTitle}</p>
              <p>{t.queueUnavailable}</p>
            </div>
            <p className="mt-3 text-sm text-slate-600">{t.noDiagnosisNote}</p>
          </section>
        </>
      )}

      <PrivacyPanel />
      <DataNotice />
      <EmergencySection />
    </div>
  );
}
