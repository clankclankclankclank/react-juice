import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { CATALOG } from './catalog';
import { filters, matches, type Filters } from './discovery';
import { CATEGORIES } from './entry';
import { Card } from './catalog-card';
import { All, CATEGORY_ICONS, Clock, Letters, Search, Shrink, Sort, Tune } from './icons';
import { Picker, type Choice } from './picker';
import { ordered } from './releases';
import './browse.css';

const categories: Record<string, Choice> = { all: { label: 'All components', icon: <All />, count: CATALOG.length } };
for (const key of Object.keys(CATEGORIES) as (keyof typeof CATEGORIES)[]) {
  const Icon = CATEGORY_ICONS[key];
  categories[key] = { label: CATEGORIES[key], icon: <Icon />, count: CATALOG.filter(entry => entry.category === key).length };
}
const sorting: Record<string, Choice> = {
  newest: { label: 'Newest', icon: <Clock /> },
  az: { label: 'A to Z', icon: <Letters /> },
  smallest: { label: 'Smallest', icon: <Shrink /> }
};
const anyOf = (options: string[]): Record<string, Choice> => Object.fromEntries([['', { label: 'Any' }], ...options.map(label => [label, { label }])]);

export default function Browse() {
  const [params, update] = useSearchParams();
  const [expanded, expand] = useState(false);
  const query = params.get('q') ?? '';
  const category = params.get('category') ?? 'all';
  const group = Object.hasOwn(categories, category) ? category : 'all';
  const asked = params.get('sort') ?? '';
  const sort = Object.hasOwn(sorting, asked) ? asked : 'newest';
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
    update(sort === 'newest' ? {} : { sort }, {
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
            icon={categories[group].icon}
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
        {Object.entries(filters).map(([key, options]) => {
          const name = key === 'use' ? 'Use case' : key[0].toUpperCase() + key.slice(1);
          return (
            <div key={key}>
              <span aria-hidden>{name}</span>
              <Picker label={name} options={anyOf(options)} value={active[key as keyof Filters] ?? ''} change={value => change(key, value)} />
            </div>
          );
        })}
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
