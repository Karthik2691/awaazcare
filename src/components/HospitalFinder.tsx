import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Building2, List, Map as MapIcon, MapPin, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEMO_HOSPITALS } from '../data/hospitals';
import { hospitalApi, isDemoBackend } from '../services/api';
import type { Hospital } from '../types';
import { DataNotice } from './DataNotice';
import { EmergencySection } from './EmergencySection';
import { HospitalCard } from './HospitalCard';
import { HospitalMap } from './HospitalMap';

const DEPARTMENTS = Array.from(new Set(DEMO_HOSPITALS.flatMap((h) => h.departments))).sort();
const CITIES = ['Hyderabad', 'Delhi', 'Chennai', 'Bengaluru'];

export function HospitalFinder() {
  const { t } = useApp();
  const [search, setSearch] = useState('');
  const [city, setCity] = useState('');
  const [department, setDepartment] = useState('');
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'list' | 'map'>('list');
  const [selected, setSelected] = useState<Hospital | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    hospitalApi
      .searchHospitals({ text: search, city, department })
      .then((results) => {
        if (active) setHospitals(results);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : String(reason));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, city, department]);

  const mapHospitals = useMemo(
    () => (selected && hospitals.some((h) => h.id === selected.id) ? [selected, ...hospitals.filter((h) => h.id !== selected.id)] : hospitals),
    [hospitals, selected],
  );

  const clear = () => {
    setSearch('');
    setCity('');
    setDepartment('');
    setSelected(null);
  };

  const showOnMap = (hospital: Hospital) => {
    setSelected(hospital);
    setMode('map');
  };

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-3xl font-extrabold text-brand-900">{t.findHospitals}</h1>
        <p className="mt-1 text-base text-slate-600">{t.nearby}</p>
      </div>

      <section className="card space-y-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-brand-600" aria-hidden="true" />
          <label htmlFor="hospital-search" className="sr-only">
            {t.searchPlaceholder}
          </label>
          <input
            id="hospital-search"
            className="field pl-12"
            placeholder={t.searchPlaceholder}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="city-filter">
              {t.city}
            </label>
            <select id="city-filter" className="field" value={city} onChange={(event) => setCity(event.target.value)}>
              <option value="">—</option>
              {CITIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="department-filter">
              {t.departments}
            </label>
            <select id="department-filter" className="field" value={department} onChange={(event) => setDepartment(event.target.value)}>
              <option value="">{t.allDepartments}</option>
              {DEPARTMENTS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-slate-600">{t.nearby}:</span>
          {CITIES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCity((current) => (current === item ? '' : item))}
              className={`chip min-h-[44px] border ${city === item ? 'border-brand-500 bg-brand-50 text-brand-800' : 'border-teal-100 bg-white text-slate-600'}`}
            >
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {item}
            </button>
          ))}
          <button
            type="button"
            onClick={clear}
            className="ml-auto min-h-[44px] text-sm font-semibold text-brand-700 underline"
          >
            {t.clearFilters}
          </button>
        </div>
        <p className="text-xs text-slate-500">{t.locationPrivacy}</p>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold text-slate-600" role="status">
          {loading ? `${t.hospitals}…` : `${hospitals.length} ${t.hospitals}`}
        </p>
        <div className="flex rounded-2xl border border-teal-100 bg-white p-1">
          <button
            type="button"
            onClick={() => setMode('list')}
            aria-pressed={mode === 'list'}
            className={`inline-flex items-center gap-1 rounded-xl px-4 py-2 text-sm font-bold ${mode === 'list' ? 'bg-brand-600 text-white' : 'text-slate-600'}`}
          >
            <List className="h-4 w-4" aria-hidden="true" />
            {t.list}
          </button>
          <button
            type="button"
            onClick={() => setMode('map')}
            aria-pressed={mode === 'map'}
            className={`inline-flex items-center gap-1 rounded-xl px-4 py-2 text-sm font-bold ${mode === 'map' ? 'bg-brand-600 text-white' : 'text-slate-600'}`}
          >
            <MapIcon className="h-4 w-4" aria-hidden="true" />
            {t.map}
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800">
          <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="card h-72 animate-pulse bg-slate-50" />
          ))}
        </div>
      ) : mode === 'map' ? (
        <HospitalMap hospitals={mapHospitals} />
      ) : hospitals.length === 0 ? (
        <div className="card text-center">
          <Building2 className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
          <p className="mt-3 text-base text-slate-600">{t.noHospitalsFound}</p>
          <button type="button" onClick={clear} className="btn-secondary mt-4">
            {t.clearFilters}
          </button>
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {hospitals.map((hospital) => (
            <HospitalCard key={hospital.id} hospital={hospital} onShowMap={showOnMap} />
          ))}
        </div>
      )}

      {isDemoBackend ? (
        <div className="rounded-2xl bg-amber-50 p-4">
          <DataNotice />
        </div>
      ) : (
        <p className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
          {t.lastChecked}: {t.notAvailable}
        </p>
      )}
      <EmergencySection />
    </div>
  );
}
