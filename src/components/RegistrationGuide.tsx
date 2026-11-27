import { useState } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, ClipboardList, FileText, Info, Mic, Volume2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DOCUMENTS, GUIDE_STEPS, PHRASES } from '../data/content';
import { DataNotice } from './DataNotice';
import { EmergencySection } from './EmergencySection';

export function RegistrationGuide() {
  const { t, language, speak, stopVoice, isSpeaking, requestVoiceStart, navigate, journey, updateJourney } = useApp();
  const steps = GUIDE_STEPS[language];
  const documents = DOCUMENTS[language];
  const [openStep, setOpenStep] = useState<number | null>(0);
  const [showAllDocuments, setShowAllDocuments] = useState(false);

  const readSteps = () => {
    const text = steps.map((step, index) => `${index + 1}. ${step.title}. ${step.detail}`).join(' ');
    speak(`${PHRASES[language].registration} ${text}`);
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-brand-900">{t.registrationGuide}</h1>
          <p className="mt-1 max-w-2xl text-base text-slate-600">{PHRASES[language].registration}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={readSteps} className="btn-primary text-sm">
            <Volume2 className="h-5 w-5" aria-hidden="true" />
            {isSpeaking ? t.speaking : t.readAloud}
          </button>
          <button
            type="button"
            onClick={() => {
              stopVoice();
              requestVoiceStart();
              navigate('voice');
            }}
            className="btn-secondary text-sm"
          >
            <Mic className="h-5 w-5" aria-hidden="true" />
            {t.talk}
          </button>
        </div>
      </div>

      <section aria-labelledby="steps-title">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <h2 id="steps-title" className="flex-1 text-xl font-extrabold text-brand-900">
            {t.registrationChecklist}
          </h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setOpenStep((current) => Math.max(0, (current ?? 0) - 1))}
              disabled={openStep === 0 || openStep === null}
              className="btn-secondary min-h-[44px] px-3 py-2 text-sm"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              {t.backStep}
            </button>
            <button
              type="button"
              onClick={() => setOpenStep((current) => Math.min(steps.length - 1, (current ?? -1) + 1))}
              disabled={openStep === steps.length - 1}
              className="btn-secondary min-h-[44px] px-3 py-2 text-sm"
            >
              {t.nextStep}
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <ol className="space-y-3">
          {steps.map((step, index) => {
            const expanded = openStep === index;
            return (
              <li key={step.title} className={`card transition ${expanded ? 'border-brand-300 bg-brand-50/40' : ''}`}>
                <div className="flex items-center gap-3">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-600 text-lg font-extrabold text-white" aria-hidden="true">
                    {index + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => setOpenStep(expanded ? null : index)}
                    aria-expanded={expanded}
                    aria-controls={`guide-step-${index}`}
                    className="min-h-[48px] flex-1 text-left text-lg font-extrabold text-slate-900"
                  >
                    {step.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => speak(`${step.title}. ${step.detail}`)}
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-teal-100 text-brand-700 hover:bg-brand-50"
                    aria-label={`${t.readAloud}: ${step.title}`}
                  >
                    <Volume2 className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
                {expanded && (
                  <div id={`guide-step-${index}`} className="mt-3 border-t border-teal-100 pt-3 pl-4 sm:pl-16">
                    <p className="text-base leading-relaxed text-slate-700">{step.detail}</p>
                  </div>
                )}
              </li>
            );
          })}
        </ol>

        <button
          type="button"
          onClick={() => updateJourney({ registrationReviewed: true })}
          disabled={Boolean(journey.registrationReviewed)}
          className="btn-secondary mt-4 min-h-[48px]"
        >
          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          {journey.registrationReviewed ? t.stepDone : t.saveAnswer}
        </button>
      </section>

      <section className="card" aria-labelledby="documents-title">
        <div className="flex flex-wrap items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sky-100 text-sky-700">
            <FileText className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 id="documents-title" className="flex-1 text-xl font-extrabold text-brand-900">
            {t.documentsToCarry}
          </h2>
          <button
            type="button"
            onClick={() => speak(`${PHRASES[language].documents} ${documents.join('. ')}`)}
            className="btn-secondary text-sm"
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
            {t.readDocuments}
          </button>
        </div>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {(showAllDocuments ? documents : documents.slice(0, 3)).map((document) => (
            <li key={document} className="flex gap-3 rounded-2xl bg-slate-50 p-4 text-base text-slate-700">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
              {document}
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => setShowAllDocuments((value) => !value)}
          aria-expanded={showAllDocuments}
          className="mt-3 text-sm font-bold text-brand-700 underline"
        >
          {showAllDocuments ? t.showLess : t.showAll}
        </button>
        <DataNotice className="mt-3" />
      </section>

      <section className="card">
        <h2 className="flex items-center gap-2 text-xl font-extrabold text-brand-900">
          <ClipboardList className="h-5 w-5 text-brand-600" aria-hidden="true" />
          {t.afterRegistration}
        </h2>
        <p className="mt-3 text-base leading-relaxed text-slate-700">{PHRASES[language].registration}</p>
        <div className="mt-4 flex items-start gap-3 rounded-2xl bg-amber-50 p-4">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
          <div>
            <p className="font-bold text-amber-900">{t.queueTitle}</p>
            <p className="mt-1 text-sm text-amber-800">{t.queueUnavailable}</p>
          </div>
        </div>
      </section>

      <EmergencySection />
    </div>
  );
}
