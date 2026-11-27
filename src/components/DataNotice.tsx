import { Database, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Hospital } from '../types';

/**
 * Trust and transparency: every hospital fact says where it came from and when
 * it was checked. Demo records are never shown as verified information.
 */
export function DataNotice({ hospital, className = '' }: { hospital?: Hospital; className?: string }) {
  const { t } = useApp();
  const verified = hospital?.dataStatus === 'verified';
  const source = hospital?.source ?? (verified ? t.notAvailable : t.sourceDemo);
  const checked = hospital?.lastChecked ?? t.neverVerified;

  return (
    <div
      className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-xs leading-relaxed text-slate-600 ${className}`}
    >
      <span className="inline-flex items-center gap-1.5">
        {verified ? (
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
        ) : (
          <Database className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
        )}
        <span>
          {t.dataSource}: <strong className="font-semibold text-slate-800">{source}</strong>
        </span>
      </span>
      <span>
        {t.lastChecked}: <strong className="font-semibold text-slate-800">{checked}</strong>
      </span>
      {!verified && <span className="font-semibold text-amber-800">{t.demoData}</span>}
    </div>
  );
}
