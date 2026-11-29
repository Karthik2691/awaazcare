import { useMemo, useState } from 'react';
import { AlertTriangle, CalendarDays, CheckCircle2, Clock3, ExternalLink, Info, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEMO_HOSPITALS } from '../data/hospitals';
import { useLocalStorage } from '../hooks/useLocalStorage';
import type { AppointmentPlan, Hospital, Reminder } from '../types';
import { DataNotice } from './DataNotice';
import { EmergencySection } from './EmergencySection';

const today = () => new Date().toISOString().slice(0, 10);

export function AppointmentSection() {
  const { t, speak, stopVoice } = useApp();
  const [hospitalId, setHospitalId] = useState('');
  const [department, setDepartment] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [checked, setChecked] = useState(false);
  const [plans, setPlans] = useLocalStorage<AppointmentPlan[]>('awaazcare.appointmentPlans', []);

  const hospital = DEMO_HOSPITALS.find((item) => item.id === hospitalId);
  const departments = useMemo(
    () => (hospital ? hospital.departments : Array.from(new Set(DEMO_HOSPITALS.flatMap((h) => h.departments))).sort()),
    [hospital],
  );

  const check = () => {
    stopVoice();
    setChecked(true);
    const summary = hospital
      ? hospital.bookingUrl
        ? `${t.appointmentTitle}. ${t.bookingInfo} ${t.appointmentPromise}`
        : `${t.appointmentTitle}. ${t.noBooking} ${t.appointmentPromise}`
      : `${t.appointmentTitle}. ${t.selectHospitalFirst}`;
    speak(summary);
  };

  const savePlan = () => {
    if (!hospital || !date || !time) return;
    const plan: AppointmentPlan = {
      id: `plan-${Date.now()}`,
      hospitalId: hospital.id,
      department: department || t.allDepartments,
      date,
      time,
      status: 'plan',
      createdAt: Date.now(),
    };
    setPlans((previous) => [plan, ...previous]);

    const reminder: Reminder = {
      id: `rem-${Date.now()}`,
      title: `${hospital.name} — ${plan.department}`,
      type: 'appointment',
      date,
      time,
      notes: t.appointmentNote,
      done: false,
      notify: false,
      createdAt: Date.now(),
    };
    let stored: Reminder[] = [];
    try {
      stored = JSON.parse(window.localStorage.getItem('awaazcare.reminders') ?? '[]') as Reminder[];
      if (!Array.isArray(stored)) stored = [];
    } catch {
      stored = [];
    }
    window.localStorage.setItem('awaazcare.reminders', JSON.stringify([reminder, ...stored]));
    speak(`${t.savedReminder} ${t.appointmentPromise}`);
  };

  const removePlan = (id: string) => setPlans((previous) => previous.filter((plan) => plan.id !== id));

  const demoLink = Boolean(hospital?.bookingUrl?.includes('example.com'));

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-3xl font-extrabold text-brand-900">{t.appointmentTitle}</h1>
        <p className="mt-1 max-w-2xl text-base text-slate-600">{t.appointmentNote}</p>
      </div>

      <div className="flex items-start gap-3 rounded-2xl bg-amber-50 p-4">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
        <p className="text-sm font-semibold text-amber-900">{t.appointmentPromise}</p>
      </div>

      <section className="card space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="appt-hospital">
              {t.selectHospital}
            </label>
            <select id="appt-hospital" className="field" value={hospitalId} onChange={(event) => { setHospitalId(event.target.value); setDepartment(''); setChecked(false); }}>
              <option value="">{t.selectHospital}</option>
              {DEMO_HOSPITALS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} ({item.city})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="appt-department">
              {t.selectDepartment}
            </label>
            <select id="appt-department" className="field" value={department} onChange={(event) => setDepartment(event.target.value)}>
              <option value="">{t.allDepartments}</option>
              {departments.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="appt-date">
              {t.selectDate}
            </label>
            <input id="appt-date" type="date" min={today()} className="field" value={date} onChange={(event) => setDate(event.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="appt-time">
              {t.selectTime}
            </label>
            <input id="appt-time" type="time" className="field" value={time} onChange={(event) => setTime(event.target.value)} />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={check} className="btn-primary" disabled={!hospital}>
            <CalendarDays className="h-5 w-5" aria-hidden="true" />
            {t.checkBooking}
          </button>
          <button
            type="button"
            onClick={savePlan}
            className="btn-secondary"
            disabled={!hospital || !date || !time}
          >
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            {t.savePlan}
          </button>
        </div>

        {checked && (
          <div className={`rounded-2xl p-4 ${hospital?.bookingUrl ? 'bg-emerald-50' : 'bg-slate-50'}`}>
            {hospital?.bookingUrl ? (
              <>
                <p className="flex items-center gap-2 font-bold text-emerald-900">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  {t.bookingInfo}
                </p>
                <a href={hospital.bookingUrl} target="_blank" rel="noreferrer" className="btn-primary mt-3 text-sm">
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  {t.bookingLink}
                </a>
                {demoLink && <p className="mt-3 text-sm font-semibold text-amber-800">{t.demoData}</p>}
                <p className="mt-3 text-sm font-semibold text-amber-800">{t.appointmentPromise}</p>
                <DataNotice hospital={hospital} className="mt-3" />
              </>
            ) : (
              <p className="flex items-start gap-2 text-base text-slate-700">
                <Info className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" aria-hidden="true" />
                {t.noBooking}
              </p>
            )}
          </div>
        )}
      </section>

      <section className="card">
        <h2 className="text-xl font-extrabold text-brand-900">{t.savedPlans}</h2>
        {plans.length === 0 ? (
          <div className="mt-3 flex items-center gap-2 rounded-2xl bg-slate-50 p-4 text-slate-600">
            <Clock3 className="h-5 w-5" aria-hidden="true" />
            {t.noPlans}
          </div>
        ) : (
          <ul className="mt-4 space-y-3">
            {plans.map((plan) => {
              const item: Hospital | undefined = DEMO_HOSPITALS.find((h) => h.id === plan.hospitalId);
              return (
                <li key={plan.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-brand-50 p-4">
                  <div className="flex-1">
                    <p className="font-bold text-brand-900">{item?.name ?? t.notAvailable}</p>
                    <p className="mt-0.5 text-sm text-slate-700">
                      {plan.department} · {plan.date} · {plan.time}
                    </p>
                    <p className="text-xs font-semibold text-amber-700">{t.planOnly}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removePlan(plan.id)}
                    className="grid h-11 w-11 place-items-center rounded-2xl bg-white text-red-600 hover:bg-red-50"
                    aria-label={`${t.delete} ${item?.name ?? ''}`}
                  >
                    <Trash2 className="h-5 w-5" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <EmergencySection />
    </div>
  );
}
