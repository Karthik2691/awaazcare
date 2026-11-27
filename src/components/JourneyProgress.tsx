import { useState, type FormEvent } from 'react';
import { Building2, Check, ChevronLeft, ChevronRight, ClipboardList, Languages, MapPin, Mic } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { JOURNEY_STEP_KEYS, type JourneyStepKey } from '../data/content';
import { DEMO_HOSPITALS } from '../data/hospitals';
import { LanguageSelector } from './LanguageSelector';

function isDone(key: JourneyStepKey, journey: ReturnType<typeof useApp>['journey'], language: string): boolean {
  switch (key) {
    case 'stepLanguage':
      return Boolean(language);
    case 'stepNeed':
      return Boolean(journey.need?.trim());
    case 'stepLocation':
      return Boolean(journey.city?.trim());
    case 'stepHospitals':
      return Boolean(journey.hospitalIds && journey.hospitalIds.length > 0);
    case 'stepRegistration':
      return Boolean(journey.registrationReviewed);
    case 'stepPrepare':
      return Boolean(journey.visitPrepared);
  }
}

/**
 * Makes the hospital-visit journey visible and reversible. Answers are kept
 * when a person moves backwards, and only the step being edited can change.
 */
export function JourneyProgress({ compact = false }: { compact?: boolean }) {
  const { t, language, journey, updateJourney, navigate } = useApp();
  const [editing, setEditing] = useState<JourneyStepKey | null>(null);
  const [needDraft, setNeedDraft] = useState('');
  const [cityDraft, setCityDraft] = useState('');

  const done = JOURNEY_STEP_KEYS.map((key) => isDone(key, journey, language));
  const currentIndex = done.findIndex((value) => !value);
  const current = currentIndex === -1 ? JOURNEY_STEP_KEYS.length - 1 : currentIndex;
  const remaining = done.filter((value) => !value).length;

  const openStep = (key: JourneyStepKey) => {
    setNeedDraft(journey.need ?? '');
    setCityDraft(journey.city ?? '');
    setEditing((previous) => (previous === key ? null : key));
  };

  const move = (direction: -1 | 1) => {
    const from = editing ? JOURNEY_STEP_KEYS.indexOf(editing) : current;
    const target = from + direction;
    if (target >= 0 && target < JOURNEY_STEP_KEYS.length) openStep(JOURNEY_STEP_KEYS[target]);
  };

  const saveNeed = (event: FormEvent) => {
    event.preventDefault();
    const value = needDraft.trim();
    if (!value) return;
    updateJourney({ need: value });
    setEditing(null);
  };

  const saveCity = (event: FormEvent) => {
    event.preventDefault();
    const value = cityDraft.trim();
    if (!value) return;
    updateJourney({ city: value });
    setEditing(null);
  };

  const savedHospitals = (journey.hospitalIds ?? [])
    .map((id) => DEMO_HOSPITALS.find((hospital) => hospital.id === id))
    .filter((hospital): hospital is (typeof DEMO_HOSPITALS)[number] => Boolean(hospital));

  if (compact) {
    return (
      <nav
        aria-label={t.stepLabel}
        className="flex flex-wrap items-center gap-2 rounded-2xl border border-teal-100 bg-white px-4 py-3"
      >
        <span className="chip bg-brand-50 text-brand-800">
          {t.stepLabel} {current + 1} {t.ofLabel} {JOURNEY_STEP_KEYS.length}
        </span>
        <span className="text-sm font-semibold text-slate-600" role="status">
          {remaining} {t.stepsLeft}
        </span>
        <span className="ml-auto flex items-center gap-1" aria-hidden="true">
          {done.map((value, index) => (
            <span
              key={JOURNEY_STEP_KEYS[index]}
              className={`h-2.5 w-2.5 rounded-full ${value ? 'bg-brand-600' : index === current ? 'bg-amber-500' : 'bg-slate-200'}`}
            />
          ))}
        </span>
      </nav>
    );
  }

  return (
    <section className="card" aria-labelledby="journey-title">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1">
          <h2 id="journey-title" className="text-lg font-extrabold text-brand-900">
            {t.stepLabel} {current + 1} {t.ofLabel} {JOURNEY_STEP_KEYS.length}
          </h2>
          <p className="text-sm text-slate-600" role="status">
            {remaining} {t.stepsLeft}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => move(-1)}
            disabled={editing ? JOURNEY_STEP_KEYS.indexOf(editing) === 0 : current === 0}
            className="btn-secondary min-h-[44px] px-3 py-2 text-sm"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            {t.backStep}
          </button>
          <button
            type="button"
            onClick={() => move(1)}
            disabled={editing ? JOURNEY_STEP_KEYS.indexOf(editing) === JOURNEY_STEP_KEYS.length - 1 : current === JOURNEY_STEP_KEYS.length - 1}
            className="btn-secondary min-h-[44px] px-3 py-2 text-sm"
          >
            {t.nextStep}
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <ol className="mt-4 grid gap-2 sm:grid-cols-2">
        {JOURNEY_STEP_KEYS.map((key, index) => {
          const complete = done[index];
          const active = editing === key;
          return (
            <li key={key} className={`rounded-2xl border p-3 ${active ? 'border-brand-400 bg-brand-50' : 'border-teal-100 bg-white'}`}>
              <button
                type="button"
                onClick={() => openStep(key)}
                aria-expanded={active}
                aria-current={index === current ? 'step' : undefined}
                className="flex w-full items-center gap-3 text-left"
              >
                <span
                  className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-sm font-extrabold ${
                    complete ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                  aria-hidden="true"
                >
                  {complete ? <Check className="h-5 w-5" /> : index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-slate-800">{t[key]}</span>
                  <span className={`block text-xs font-semibold ${complete ? 'text-brand-700' : 'text-slate-500'}`}>
                    {complete ? t.stepDone : t.stepWaiting}
                  </span>
                </span>
                <span className="text-xs font-bold text-brand-700 underline">{t.change}</span>
              </button>

              {active && (
                <div className="mt-3 space-y-3 border-t border-teal-100 pt-3">
                  {key === 'stepLanguage' && (
                    <div className="flex flex-wrap items-center gap-3">
                      <Languages className="h-5 w-5 text-brand-700" aria-hidden="true" />
                      <LanguageSelector compact />
                    </div>
                  )}

                  {key === 'stepNeed' && (
                    <form onSubmit={saveNeed} className="space-y-2">
                      <label className="label" htmlFor="journey-need">
                        {t.stepNeed}
                      </label>
                      <input
                        id="journey-need"
                        className="field"
                        value={needDraft}
                        onChange={(event) => setNeedDraft(event.target.value)}
                        placeholder={t.needPlaceholder}
                      />
                      <div className="flex flex-wrap gap-2">
                        <button type="submit" className="btn-primary min-h-[44px] px-4 py-2 text-sm" disabled={!needDraft.trim()}>
                          {t.saveAnswer}
                        </button>
                        <button type="button" onClick={() => setEditing(null)} className="btn-secondary min-h-[44px] px-4 py-2 text-sm">
                          {t.cancel}
                        </button>
                      </div>
                    </form>
                  )}

                  {key === 'stepLocation' && (
                    <form onSubmit={saveCity} className="space-y-2">
                      <label className="label" htmlFor="journey-city">
                        {t.city}
                      </label>
                      <div className="relative">
                        <MapPin className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-brand-600" aria-hidden="true" />
                        <input
                          id="journey-city"
                          className="field pl-11"
                          value={cityDraft}
                          onChange={(event) => setCityDraft(event.target.value)}
                          placeholder={t.cityPlaceholder}
                        />
                      </div>
                      <p className="text-xs text-slate-600">{t.locationPrivacy}</p>
                      <div className="flex flex-wrap gap-2">
                        <button type="submit" className="btn-primary min-h-[44px] px-4 py-2 text-sm" disabled={!cityDraft.trim()}>
                          {t.saveAnswer}
                        </button>
                        <button type="button" onClick={() => setEditing(null)} className="btn-secondary min-h-[44px] px-4 py-2 text-sm">
                          {t.cancel}
                        </button>
                      </div>
                    </form>
                  )}

                  {key === 'stepHospitals' && (
                    <div className="space-y-2">
                      {savedHospitals.length > 0 ? (
                        <ul className="space-y-1 text-sm text-slate-700">
                          {savedHospitals.map((hospital) => (
                            <li key={hospital.id} className="flex items-start gap-2">
                              <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                              {hospital.name}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-slate-600">{t.noShortlist}</p>
                      )}
                      <button type="button" onClick={() => navigate('hospitals')} className="btn-secondary min-h-[44px] px-4 py-2 text-sm">
                        <Building2 className="h-4 w-4" aria-hidden="true" />
                        {t.findHospitals}
                      </button>
                      {savedHospitals.length > 0 && (
                        <button
                          type="button"
                          onClick={() => updateJourney({ hospitalIds: [] })}
                          className="text-sm font-semibold text-red-700 underline"
                        >
                          {t.clearSelection}
                        </button>
                      )}
                    </div>
                  )}

                  {key === 'stepRegistration' && (
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => navigate('guide')} className="btn-secondary min-h-[44px] px-4 py-2 text-sm">
                        <ClipboardList className="h-4 w-4" aria-hidden="true" />
                        {t.registrationGuide}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateJourney({ registrationReviewed: true })}
                        className="btn-primary min-h-[44px] px-4 py-2 text-sm"
                        disabled={Boolean(journey.registrationReviewed)}
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                        {t.stepDone}
                      </button>
                    </div>
                  )}

                  {key === 'stepPrepare' && (
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => navigate('prep')} className="btn-secondary min-h-[44px] px-4 py-2 text-sm">
                        <Mic className="h-4 w-4" aria-hidden="true" />
                        {t.shortcutPrepare}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateJourney({ visitPrepared: true })}
                        className="btn-primary min-h-[44px] px-4 py-2 text-sm"
                        disabled={Boolean(journey.visitPrepared)}
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                        {t.stepDone}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
