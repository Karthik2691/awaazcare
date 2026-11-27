import { ExternalLink, MapPin } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Hospital } from '../types';

export function HospitalMap({ hospitals }: { hospitals: Hospital[] }) {
  const { t } = useApp();
  const focus = hospitals[0];

  if (!focus) {
    return (
      <div className="card grid min-h-[320px] place-items-center text-center text-slate-600">
        {t.noHospitalsFound}
      </div>
    );
  }

  const delta = 0.018;
  const bbox = [
    focus.longitude - delta,
    focus.latitude - delta,
    focus.longitude + delta,
    focus.latitude + delta,
  ].join(',');
  const embed = `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${focus.latitude}%2C${focus.longitude}`;
  const external = `https://www.openstreetmap.org/?mlat=${focus.latitude}&mlon=${focus.longitude}#map=15/${focus.latitude}/${focus.longitude}`;

  return (
    <div className="card overflow-hidden p-0">
      <div className="flex flex-wrap items-center gap-2 border-b border-teal-100 bg-brand-50 px-4 py-3">
        <MapPin className="h-5 w-5 text-brand-700" aria-hidden="true" />
        <p className="flex-1 text-sm font-bold text-brand-900">
          {hospitals.length > 1 ? `${hospitals.length} ${t.hospitals}` : focus.name}
        </p>
        <a href={external} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 underline">
          {t.open}
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>
      <iframe
        title={`${t.map}: ${focus.name}`}
        src={embed}
        className="h-[420px] w-full border-0"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
      <details className="border-t border-teal-100 px-4 py-3">
        <summary className="cursor-pointer text-sm font-bold text-brand-800">{t.list}</summary>
        <ul className="mt-2 space-y-2 text-sm text-slate-700">
          {hospitals.map((hospital) => (
            <li key={hospital.id}>
              <span className="font-semibold">{hospital.name}</span> — {hospital.address}
            </li>
          ))}
        </ul>
      </details>
      <p className="px-4 pb-3 text-xs text-slate-500">{t.demoData}</p>
    </div>
  );
}
