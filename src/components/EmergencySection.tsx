import { Ambulance, Phone } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function EmergencySection() {
  const { t } = useApp();

  return (
    <section className="rounded-3xl border-2 border-red-200 bg-red-50 p-5" aria-label={t.emergency}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-red-100 text-red-600">
          <Ambulance className="h-7 w-7" aria-hidden="true" />
        </span>
        <div className="flex-1">
          <h2 className="text-xl font-extrabold text-red-800">{t.emergency}</h2>
          <p className="mt-1 text-sm leading-relaxed text-red-700">{t.emergencySub}</p>
          <p className="mt-1 text-xs font-semibold text-red-700">{t.noDiagnosisNote}</p>
        </div>
        <a href="tel:112" className="btn-primary min-h-[52px] bg-red-600 hover:bg-red-700">
          <Phone className="h-5 w-5" aria-hidden="true" />
          112
        </a>
      </div>
    </section>
  );
}
