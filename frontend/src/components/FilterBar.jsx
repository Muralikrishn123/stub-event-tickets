import { useEffect, useRef } from 'react';
import { CATEGORIES, categoryThemes } from '../lib/categories';

export const EMPTY_FILTERS = {
  q: '',
  venue: '',
  category: '',
  from: '',
  to: '',
  minPrice: '',
  maxPrice: '',
};

export function hasFilters(filters) {
  return Object.values(filters).some((v) => v !== '');
}

/** Search box (Ctrl/⌘+K focuses it), category chips and advanced filters. */
export default function FilterBar({ filters, onChange }) {
  const searchRef = useRef(null);
  const set = (key) => (e) => onChange({ ...filters, [key]: e.target.value });

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="mb-8 rounded-3xl bg-ink p-4 text-paper shadow-xl sm:p-5">
      <label className="relative block">
        <span className="sr-only">Search events by name</span>
        <input
          ref={searchRef}
          type="search"
          value={filters.q}
          onChange={set('q')}
          placeholder="Search by event name…"
          className="w-full rounded-2xl border-2 border-paper/15 bg-paper/5 px-5 py-3.5 pr-20 text-lg placeholder:text-paper/40 focus:border-stamp focus:outline-none"
        />
        <kbd className="pointer-events-none absolute top-1/2 right-4 hidden -translate-y-1/2 rounded-md border border-paper/25 px-2 py-0.5 font-mono text-xs text-paper/60 sm:block">
          Ctrl K
        </kbd>
      </label>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Category">
        <Chip active={filters.category === ''} onClick={() => onChange({ ...filters, category: '' })}>
          All
        </Chip>
        {CATEGORIES.map((c) => (
          <Chip
            key={c}
            active={filters.category === c}
            onClick={() => onChange({ ...filters, category: filters.category === c ? '' : c })}
          >
            {categoryThemes[c].glyph} {categoryThemes[c].label}
          </Chip>
        ))}
      </div>

      <details className="group mt-3">
        <summary className="cursor-pointer list-none font-mono text-xs tracking-widest text-paper/60 uppercase hover:text-paper">
          <span className="inline-block transition group-open:rotate-90">›</span> Venue, dates &amp; price
        </summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Field label="Venue">
            <input value={filters.venue} onChange={set('venue')} placeholder="e.g. Hyderabad" className={inputClass} />
          </Field>
          <Field label="From">
            <input type="date" value={filters.from} onChange={set('from')} className={inputClass} />
          </Field>
          <Field label="To">
            <input type="date" value={filters.to} onChange={set('to')} className={inputClass} />
          </Field>
          <Field label="Min price (₹)">
            <input type="number" min="0" value={filters.minPrice} onChange={set('minPrice')} className={inputClass} />
          </Field>
          <Field label="Max price (₹)">
            <input type="number" min="0" value={filters.maxPrice} onChange={set('maxPrice')} className={inputClass} />
          </Field>
        </div>
      </details>

      {hasFilters(filters) && (
        <button
          type="button"
          onClick={() => onChange(EMPTY_FILTERS)}
          className="mt-3 font-mono text-xs tracking-widest text-stamp uppercase hover:underline"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}

const inputClass =
  'w-full rounded-xl border-2 border-paper/15 bg-paper/5 px-3 py-2 text-sm text-paper [color-scheme:dark] focus:border-stamp focus:outline-none';

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1 block font-mono text-[10px] tracking-[0.2em] text-paper/60 uppercase">{label}</span>
      {children}
    </label>
  );
}

function Chip({ active, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
        active ? 'bg-paper text-ink' : 'bg-paper/10 text-paper/80 hover:bg-paper/20'
      }`}
    >
      {children}
    </button>
  );
}
