import { Languages } from 'lucide-react';
import { LANGUAGES } from '../data/content';
import { useApp } from '../context/AppContext';

export function LanguageSelector({ compact = false }: { compact?: boolean }) {
  const { language, setLanguage, t } = useApp();

  return (
    <div className={`relative inline-flex items-center ${compact ? '' : 'min-w-[9.5rem]'}`}>
      <Languages className="pointer-events-none absolute left-3 h-5 w-5 text-brand-700" aria-hidden="true" />
      <select
        aria-label={t.language}
        value={language}
        onChange={(event) => setLanguage(event.target.value as typeof language)}
        className={`min-h-[48px] w-full appearance-none rounded-2xl border border-brand-200 bg-white pl-10 pr-8 font-semibold text-brand-900 shadow-sm ${
          compact ? 'text-sm' : 'text-base'
        }`}
      >
        {LANGUAGES.map((item) => (
          <option key={item.code} value={item.code}>
            {item.nativeLabel} · {item.label}
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute right-3 text-brand-700" aria-hidden="true">
        ▾
      </span>
    </div>
  );
}
