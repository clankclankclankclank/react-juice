import {matches} from './discovery';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { CATALOG } from './catalog';
import { CATEGORIES, pathOf } from './entry';
import { All, CATEGORY_ICONS, Search } from './icons';

type Category = keyof typeof CATEGORIES;
const GROUPS = ['all', ...Object.keys(CATEGORIES)] as (Category | 'all')[];

export default function Shell() {
  const [category, setCategory] = useState<Category | 'all'>('all');
  const [filter, setFilter] = useState('');
  const list = useRef<HTMLUListElement>(null);
  const { pathname } = useLocation();
  useEffect(() => {
    const item = list.current?.querySelector<HTMLElement>('.active');
    // Scrolls the list only, never the page.
    if (item) list.current!.scrollTo({ top: item.offsetTop - list.current!.clientHeight / 2, left: item.offsetLeft - 16 });
  }, [pathname]);
  const shown = CATALOG.filter(e => (category === 'all' || e.category === category) && matches(e,filter));
  return (
    <div className="shell">
      <aside className="sidebar" aria-label="Components">
        <NavLink to="/components" className="sidebar-all"><All /> Browse all components</NavLink>
        <div className="segments" role="group" aria-label="Category" style={{ '--at': GROUPS.indexOf(category) } as CSSProperties}>
          {GROUPS.map(id => {
            const Icon = id === 'all' ? All : CATEGORY_ICONS[id];
            const name = id === 'all' ? 'All' : CATEGORIES[id];
            return (
              <button key={id} type="button" aria-label={name} title={name} aria-pressed={category === id} onClick={() => setCategory(id)}>
                <Icon />
              </button>
            );
          })}
        </div>
        <label className="sidebar-filter">
          <Search />
          <input value={filter} onChange={e => setFilter(e.target.value)} placeholder={`Filter ${CATALOG.length} components`} aria-label="Filter components" />
        </label>
        <ul ref={list}>
          {shown.map((entry, i) => (
            <li key={entry.slug} data-first={entry.category !== shown[i - 1]?.category ? CATEGORIES[entry.category] : undefined}>
              <NavLink to={pathOf(entry)}>{entry.name}</NavLink>
            </li>
          ))}
          {!shown.length && <li className="sidebar-none">No match. Clear the filter to see all.</li>}
        </ul>
      </aside>
      <Outlet />
    </div>
  );
}
