import { useState } from 'react';
import { ArrowUpRight, ChevronDown, ChevronUp, Clock3, MapPin, Navigation, Phone, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Hospital } from '../types';
import { DataNotice } from './DataNotice';

interface Props {
  hospital: Hospital;
  onShowMap?: (hospital: Hospital) => void;
  compact?: boolean;
}

export function HospitalCard({ hospital, onShowMap, compact = false }: Props) {
  const { t } = useApp();
  const [detailsOpen, setDetailsOpen] = useState(false);
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${hospital.latitude},${hospital.longitude}`;

  return (
    <article className={`card transition hover:shadow-float ${compact ? 'p-4' : ''}`}>
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-extrabold leading-snug text-slate-900">{hospital.name}</h3>
          <p className="mt-1 flex items-start gap-1.5 text-sm text-slate-600">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
            {hospital.address}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <span
            className={`chip min-h-0 py-1 ${hospital.dataStatus === 'verified' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}
          >
            {hospital.dataStatus === 'verified' ? <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> : null}
            {hospital.dataStatus === 'verified' ? t.verified : t.demo}
          </span>
          {hospital.emergency && <span className="chip min-h-0 bg-red-100 py-1 text-red-700">24×7</span>}
        </div>
      </div>

      <div className="mt-4 rounded-2xl bg-teal-50/70 p-3 text-sm">
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-brand-800">
          <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
          {t.distance}
        </p>
        <p className="mt-1 font-semibold text-slate-800">
          {hospital.distanceKm !== null ? `${hospital.distanceKm} km` : t.notAvailable}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <a href={directions} target="_blank" rel="noreferrer" className="btn-primary flex-1 text-sm">
          <Navigation className="h-4 w-4" aria-hidden="true" />
          {t.directions}
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
        <button
          type="button"
          onClick={() => setDetailsOpen((value) => !value)}
          className="btn-secondary text-sm"
          aria-expanded={detailsOpen}
          aria-controls={`hospital-details-${hospital.id}`}
        >
          {detailsOpen ? <ChevronUp className="h-4 w-4" aria-hidden="true" /> : <ChevronDown className="h-4 w-4" aria-hidden="true" />}
          {detailsOpen ? t.hideDetails : t.viewDetails}
        </button>
      </div>

      <DataNotice hospital={hospital} className="mt-3 border-t border-teal-100 pt-3" />

      {detailsOpen && (
        <div id={`hospital-details-${hospital.id}`} className="mt-4 space-y-4 border-t border-teal-100 pt-4">
          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-2xl bg-sky-50/70 p-3">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-sky-800">
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                {t.contact}
              </p>
              {hospital.phone ? (
                <a href={`tel:${hospital.phone.replace(/\s/g, '')}`} className="mt-1 block min-h-[44px] font-semibold text-slate-800 underline">
                  {hospital.phone}
                </a>
              ) : (
                <p className="mt-1 font-semibold text-amber-700">{t.notAvailable}</p>
              )}
            </div>
          </div>

          {hospital.timings && (
            <div className="rounded-2xl bg-amber-50/70 p-3 text-sm">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-800">
                <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                {t.timings}
              </p>
              <p className="mt-1 font-semibold text-slate-800">{hospital.timings}</p>
            </div>
          )}

          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{t.departments}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {hospital.departments.map((department) => (
                <span key={department} className="chip bg-slate-100 py-1 text-slate-700">
                  {department}
                </span>
              ))}
            </div>
          </div>

          {!compact && (
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{t.services}</p>
              <p className="mt-1 flex flex-wrap gap-2 text-sm text-slate-700">
                {hospital.services.map((service) => (
                  <span key={service} className="inline-flex items-center gap-1">
                    <Clock3 className="h-3.5 w-3.5 text-brand-500" aria-hidden="true" />
                    {service}
                  </span>
                ))}
              </p>
            </div>
          )}

          {onShowMap && (
            <button type="button" onClick={() => onShowMap(hospital)} className="btn-secondary text-sm">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              {t.showOnMap}
            </button>
          )}
        </div>
      )}
    </article>
  );
}
