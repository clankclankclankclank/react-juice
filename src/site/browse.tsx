import { useId, useRef, useState, useEffect, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { CATALOG } from './catalog';
import { filters, matches, type Filters } from './discovery';
import { CATEGORIES } from './entry';
import { Card } from './catalog-card';
import { All, Check, Down, Search, Sort, Tune } from './icons';
import { ordered } from './releases';
import './browse.css';

const categories = { all: 'All components', ...CATEGORIES };
const sorting = { az: 'A to Z', newest: 'Newest' };

function Picker({
  label,
  icon,
  options,
  value,
  change,
}: {
  label: string;
  icon: ReactNode;
  options: Record<string, string>;
  value: string;
  change: (key: string) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    root.current
      ?.querySelector<HTMLButtonElement>('[aria-checked=true]')
      ?.focus({ preventScroll: true });
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);
  function dismiss() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }
  return (
    <div
      className="catalog-picker"
      ref={root}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          e.preventDefault();
          dismiss();
          return;
        }
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
        e.preventDefault();
        if (!open) {
          setOpen(true);
          return;
        }
        const buttons = Array.from(
          e.currentTarget.querySelectorAll<HTMLButtonElement>(
            '[role=menuitemradio]',
          ),
        );
        const index = buttons.indexOf(e.target as HTMLButtonElement);
        buttons[
          e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? buttons.length - 1
              : (index + (e.key === 'ArrowDown' ? 1 : -1) + buttons.length) %
                buttons.length
        ].focus();
      }}
    >
      <button
        ref={trigger}
        aria-label={label + ', ' + options[value]}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen(!open)}
      >
        {icon}
        {options[value]}
        <Down />
      </button>
      {open && (
        <div id={id} role="menu" aria-label={label}>
          {Object.entries(options).map(([key, text]) => (
            <button
              key={key}
              role="menuitemradio"
              aria-checked={key === value}
              tabIndex={-1}
              onClick={() => {
                change(key);
                dismiss();
              }}
            >
              {text}
              {key === value && <Check />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Browse() {
  const [params, update] = useSearchParams();
  const [expanded, expand] = useState(false);
  const query = params.get('q') ?? '';
  const category = params.get('category') ?? 'all';
  const group = Object.hasOwn(categories, category) ? category : 'all';
  const sort = params.get('sort') === 'az' ? 'az' : 'newest';
  const active: Filters = {};
  for (const key of Object.keys(filters) as (keyof Filters)[]) {
    const value = params.get(key);
    if (value && filters[key].includes(value)) active[key] = value;
  }
  const count = Object.keys(active).length;
  const results = ordered(
    CATALOG.filter(
      (e) =>
        (group === 'all' || group === e.category) && matches(e, query, active),
    ),
    sort,
  );
  function change(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    update(next, { replace: true, preventScrollReset: true });
  }
  function clear() {
    update(sort === 'az' ? { sort } : {}, {
      replace: true,
      preventScrollReset: true,
    });
  }
  return (
    <main id="main" className="catalog-page">
      <div className="catalog-head">
        <div>
          <h1>Components</h1>
          <p role="status">
            {results.length} component{results.length === 1 ? '' : 's'}
          </p>
        </div>
        <div className="catalog-tools">
          <label>
            <Search />
            <input
              type="search"
              aria-label="Search components"
              placeholder="Search components"
              value={query}
              onChange={(e) => change('q', e.target.value)}
            />
          </label>
          <Picker
            label="Category"
            icon={<All />}
            options={categories}
            value={group}
            change={(key) => change('category', key === 'all' ? '' : key)}
          />
          <Picker
            label="Sort"
            icon={<Sort />}
            options={sorting}
            value={sort}
            change={(key) => change('sort', key === 'newest' ? '' : key)}
          />
          <button
            className="catalog-tune"
            title="More filters"
            aria-label={'More filters, ' + count + ' active'}
            aria-expanded={expanded}
            aria-controls="more-filters"
            onClick={() => expand(!expanded)}
          >
            <Tune />
            {count > 0 && <sup>{count}</sup>}
          </button>
        </div>
      </div>
      <div id="more-filters" hidden={!expanded} className="catalog-filters">
        {Object.entries(filters).map(([key, options]) => (
          <label key={key}>
            {key === 'use' ? 'Use case' : key}
            <select
              value={active[key as keyof Filters] ?? ''}
              onChange={(e) => change(key, e.target.value)}
            >
              <option value="">Any</option>
              {options.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </label>
        ))}
        <button className="button" onClick={clear}>
          Clear filters
        </button>
      </div>
      {results.length ? (
        <div className="grid" data-order={sort}>
          {results.map((entry) => (
            <Card key={entry.slug} entry={entry} compact />
          ))}
        </div>
      ) : (
        <div className="catalog-empty">
          <h2>No matching components</h2>
          <button className="button" onClick={clear}>
            Clear search and filters
          </button>
        </div>
      )}
    </main>
  );
}
