import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Bell, BellRing, Check, Clock3, Pill, Plus, Trash2, Volume2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useLocalStorage } from '../hooks/useLocalStorage';
import type { Reminder, ReminderType } from '../types';

const localDateTime = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 16);
};

export function ReminderSection() {
  const { t, speak, stopVoice } = useApp();
  const [reminders, setReminders] = useLocalStorage<Reminder[]>('awaazcare.reminders', []);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<ReminderType>('visit');
  const [dateTime, setDateTime] = useState(localDateTime());
  const [notes, setNotes] = useState('');
  const [notify, setNotify] = useState(false);
  const notifiedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const checkDue = () => {
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      const now = Date.now();
      reminders.forEach((reminder) => {
        const dueAt = new Date(`${reminder.date}T${reminder.time || '00:00'}`).getTime();
        if (
          reminder.notify &&
          !reminder.done &&
          Number.isFinite(dueAt) &&
          dueAt <= now &&
          now - dueAt < 10 * 60_000 &&
          !notifiedRef.current.has(reminder.id)
        ) {
          notifiedRef.current.add(reminder.id);
          new Notification('AwaazCare', { body: reminder.title });
        }
      });
    };
    checkDue();
    const interval = window.setInterval(checkDue, 20_000);
    return () => window.clearInterval(interval);
  }, [reminders]);

  const toggleNotify = async (checked: boolean) => {
    if (checked && 'Notification' in window && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {
        // Notifications are optional; reminders still appear in the list.
      }
    }
    setNotify(checked);
  };

  const save = (event: FormEvent) => {
    event.preventDefault();
    const [date, time] = dateTime.split('T');
    if (!title.trim() || !date) return;
    const reminder: Reminder = {
      id: `rem-${Date.now()}`,
      title: title.trim(),
      type,
      date,
      time: time ?? '',
      notes: notes.trim(),
      done: false,
      notify,
      createdAt: Date.now(),
    };
    setReminders((previous) => [reminder, ...previous]);
    setTitle('');
    setNotes('');
    setNotify(false);
    speak(`${t.savedReminder} ${reminder.title}`);
  };

  const sorted = [...reminders].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  const iconFor = (reminderType: ReminderType) =>
    reminderType === 'medicine' ? Pill : reminderType === 'appointment' ? Clock3 : Bell;

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-3xl font-extrabold text-brand-900">{t.reminderTitle}</h1>
        <p className="mt-1 text-base text-slate-600">{t.remindersSub}</p>
      </div>

      <section className="card">
        <h2 className="mb-4 flex items-center gap-2 text-xl font-extrabold text-brand-900">
          <Plus className="h-5 w-5 text-brand-600" aria-hidden="true" />
          {t.addReminder}
        </h2>
        <form onSubmit={save} className="space-y-4">
          <div>
            <label className="label" htmlFor="reminder-type">
              {t.reminderType}
            </label>
            <select id="reminder-type" className="field" value={type} onChange={(event) => setType(event.target.value as ReminderType)}>
              <option value="visit">{t.visit}</option>
              <option value="appointment">{t.appointmentType}</option>
              <option value="medicine">{t.medicine}</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="reminder-title">
              {t.titleLabel}
            </label>
            <input id="reminder-title" className="field" value={title} onChange={(event) => setTitle(event.target.value)} placeholder={t.titleLabel} required />
          </div>
          <div>
            <label className="label" htmlFor="reminder-datetime">
              {t.dateLabel} / {t.timeLabel}
            </label>
            <input id="reminder-datetime" type="datetime-local" className="field" value={dateTime} onChange={(event) => setDateTime(event.target.value)} required />
          </div>
          <div>
            <label className="label" htmlFor="reminder-notes">
              {t.notesLabel}
            </label>
            <textarea id="reminder-notes" className="field" rows={2} value={notes} onChange={(event) => setNotes(event.target.value)} />
          </div>
          <label className="flex items-center gap-3 rounded-2xl bg-slate-50 p-4 text-sm font-semibold text-slate-700">
            <input type="checkbox" className="h-5 w-5 accent-brand-600" checked={notify} onChange={(event) => void toggleNotify(event.target.checked)} />
            {t.notifications}
          </label>
          <button type="submit" className="btn-primary w-full sm:w-auto" disabled={!title.trim()}>
            <Bell className="h-5 w-5" aria-hidden="true" />
            {t.save}
          </button>
        </form>
      </section>

      <section className="card">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="flex-1 text-xl font-extrabold text-brand-900">{t.yourReminders}</h2>
          {reminders.length > 0 && (
            <button
              type="button"
              onClick={() => {
                stopVoice();
                speak(`${t.yourReminders}. ${sorted.map((reminder) => `${reminder.title}, ${reminder.date} ${reminder.time}`).join('. ')}`);
              }}
              className="btn-secondary text-sm"
            >
              <Volume2 className="h-4 w-4" aria-hidden="true" />
              {t.readAloud}
            </button>
          )}
        </div>

        {sorted.length === 0 ? (
          <p className="mt-4 rounded-2xl bg-slate-50 p-4 text-base text-slate-600">{t.noReminders}</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {sorted.map((reminder) => {
              const Icon = iconFor(reminder.type);
              return (
                <li key={reminder.id} className={`flex flex-wrap items-center gap-3 rounded-2xl p-4 ${reminder.done ? 'bg-slate-100 opacity-70' : 'bg-brand-50'}`}>
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white text-brand-700">
                    {reminder.notify ? <BellRing className="h-5 w-5" aria-hidden="true" /> : <Icon className="h-5 w-5" aria-hidden="true" />}
                  </span>
                  <div className="min-w-[180px] flex-1">
                    <p className={`font-bold text-slate-900 ${reminder.done ? 'line-through' : ''}`}>{reminder.title}</p>
                    <p className="text-sm text-slate-600">
                      {reminder.date} {reminder.time} · {t[reminder.type === 'medicine' ? 'medicine' : reminder.type === 'appointment' ? 'appointmentType' : 'visit']}
                    </p>
                    {reminder.notes && <p className="text-sm text-slate-500">{reminder.notes}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => setReminders((previous) => previous.map((item) => (item.id === reminder.id ? { ...item, done: !item.done } : item)))}
                    className={`btn-secondary min-h-[44px] px-3 text-sm ${reminder.done ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : ''}`}
                    aria-pressed={reminder.done}
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                    {t.markDone}
                  </button>
                  <button
                    type="button"
                    onClick={() => setReminders((previous) => previous.filter((item) => item.id !== reminder.id))}
                    className="grid h-11 w-11 place-items-center rounded-2xl bg-white text-red-600 hover:bg-red-50"
                    aria-label={`${t.delete} ${reminder.title}`}
                  >
                    <Trash2 className="h-5 w-5" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-4 text-xs text-slate-500">{t.storedLocally}</p>
      </section>
    </div>
  );
}
