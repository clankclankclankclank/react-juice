'use client';

import { useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useGlide } from '@/hooks/use-glide';

export interface GlideColumn<Row> {
  key: string;
  label: string;
  /** The value to sort by. Defaults to `row[key]`. */
  value?: (row: Row) => string | number;
  /** What to show. Defaults to the value. */
  render?: (row: Row) => ReactNode;
  align?: 'left' | 'right';
  /** Draws a bar behind the number, measured against the largest in the column. */
  bar?: boolean;
  /** Turns sorting off for this column. */
  fixed?: boolean;
}

export interface GlideTableProps<Row> {
  /** Name of the table for screen readers. */
  label: string;
  columns: readonly GlideColumn<Row>[];
  rows: readonly Row[];
  rowKey: (row: Row) => string;
  defaultSort?: { key: string; down?: boolean };
  /** Buttons for the selected rows. Without any, the checkboxes are left out. */
  actions?: readonly { label: string; onAction: (keys: string[]) => void }[];
  /** How long a row takes to reach its new place, in milliseconds. */
  duration?: number;
  /** Delay between one row and the next, in milliseconds. */
  stagger?: number;
  className?: string;
  style?: CSSProperties;
}

/** A table whose rows travel to their new place when you sort, so you never lose the one you were reading. */
export default function GlideTable<Row>({ label, columns, rows, rowKey, defaultSort, actions = [], duration = 520, stagger = 14, className, style }: GlideTableProps<Row>) {
  const [sort, setSort] = useState(defaultSort);
  const [chosen, setChosen] = useState<readonly string[]>([]);
  const body = useRef<HTMLTableSectionElement>(null);
  useGlide(body, { duration, stagger });

  const valueOf = (column: GlideColumn<Row>, row: Row) => column.value ? column.value(row) : (row as Record<string, string | number>)[column.key];
  const sorted = useMemo(() => {
    const column = columns.find(one => one.key === sort?.key);
    if (!column) return rows;
    const turn = sort!.down ? -1 : 1;
    return [...rows].sort((a, b) => {
      const [x, y] = [valueOf(column, a), valueOf(column, b)];
      return turn * (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true }));
    });
  }, [rows, columns, sort]);
  const keys = rows.map(rowKey);
  const selected = chosen.filter(key => keys.includes(key));
  const most = (column: GlideColumn<Row>) => Math.max(1e-9, ...rows.map(row => Number(valueOf(column, row)) || 0));

  return (
    <div className={`rj-table ${className ?? ''}`} style={style}>
      <style>{styles}</style>
      <div className="rj-table-scroll" role="region" aria-label={label} tabIndex={0}>
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              {actions.length > 0 && (
                <th className="rj-table-pick"><input type="checkbox" aria-label="Select all rows" checked={selected.length > 0 && selected.length === rows.length}
                  ref={box => { if (box) box.indeterminate = selected.length > 0 && selected.length < rows.length; }} onChange={() => setChosen(selected.length === rows.length ? [] : keys)} /></th>
              )}
              {columns.map(column => {
                const on = sort?.key === column.key;
                return (
                  <th key={column.key} data-align={column.align} aria-sort={on ? (sort.down ? 'descending' : 'ascending') : undefined}>
                    {column.fixed ? column.label : (
                      <button type="button" onClick={() => setSort({ key: column.key, down: on ? !sort.down : column.align === 'right' })}>
                        {column.label}
                        <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden data-on={on} data-down={on && !!sort.down}><path d="M6 10V2M2.8 5 6 2l3.2 3" /></svg>
                      </button>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody ref={body}>
            {sorted.map(row => {
              const key = rowKey(row);
              const on = selected.includes(key);
              return (
                <tr key={key} data-glide={key} data-on={on}>
                  {actions.length > 0 && (
                    <td className="rj-table-pick"><input type="checkbox" aria-label={`Select ${valueOf(columns[0], row)}`} checked={on} onChange={() => setChosen(on ? selected.filter(one => one !== key) : [...selected, key])} /></td>
                  )}
                  {columns.map(column => (
                    <td key={column.key} data-align={column.align}>
                      {column.bar && <i aria-hidden style={{ width: `${Math.max(0, Number(valueOf(column, row)) / most(column) * 100)}%` }} />}
                      <span>{column.render ? column.render(row) : valueOf(column, row)}</span>
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {actions.length > 0 && (
        <div className="rj-table-bar" data-open={selected.length > 0} inert={!selected.length}>
          <span role="status">{selected.length} selected</span>
          {actions.map(action => <button key={action.label} type="button" onClick={() => { action.onAction(selected); setChosen([]); }}>{action.label}</button>)}
          <button type="button" aria-label="Clear selection" onClick={() => setChosen([])}><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden><path d="m2 2 8 8M10 2l-8 8" /></svg></button>
        </div>
      )}
    </div>
  );
}

const styles = `
.rj-table { position: relative; width: 100%; max-width: 720px; color: var(--foreground, CanvasText); font-variant-numeric: tabular-nums; }
.rj-table-scroll { overflow: auto hidden; border: 1px solid var(--border, #8886); border-radius: calc(var(--radius, 10px) + 2px); background: var(--card, Canvas); }
.rj-table table { width: 100%; border-collapse: separate; border-spacing: 0; text-align: left; }
.rj-table caption { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.rj-table th, .rj-table td { padding: 0 16px; height: 48px; vertical-align: middle; white-space: nowrap; font-weight: 400; border-bottom: 1px solid var(--border, #8886); }
.rj-table th { height: 44px; font-size: 0.88em; color: var(--muted-foreground, #777); }
.rj-table tbody { position: relative; }
.rj-table tbody tr { position: relative; background: var(--card, Canvas); }
.rj-table tbody tr:last-child td { border-bottom-color: transparent; }
.rj-table td { position: relative; transition: background-color 0.2s; }
.rj-table tr:hover td { background: color-mix(in srgb, var(--foreground, #000) 4%, transparent); }
.rj-table tr[data-on='true'] td { background: color-mix(in srgb, var(--primary, #1f5fe0) 14%, transparent); }
.rj-table [data-align='right'] { text-align: right; }
.rj-table td i { position: absolute; inset: 9px auto 9px 8px; max-width: calc(100% - 16px); border-radius: 5px; background: color-mix(in srgb, var(--primary, #1f5fe0) 26%, transparent); transition: width 0.5s cubic-bezier(0.25, 1, 0.35, 1); }
.rj-table td span { position: relative; }
.rj-table th button { display: inline-flex; align-items: center; gap: 5px; margin: 0 -6px; padding: 5px 6px; border: 0; border-radius: 6px; background: none; font: inherit; color: inherit; cursor: pointer; transition: color 0.2s; }
/* The arrow goes in front, so the heading ends where its numbers end. */
.rj-table [data-align='right'] button { flex-direction: row-reverse; }
.rj-table th[aria-sort] button, .rj-table th button:hover { color: var(--foreground, CanvasText); }
.rj-table :focus-visible { outline: 2px solid var(--ring, var(--primary, #1f5fe0)); outline-offset: -1px; }
.rj-table svg { fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
.rj-table th svg { opacity: 0; transition: opacity 0.2s, rotate 0.4s cubic-bezier(0.3, 1.6, 0.5, 1); }
.rj-table th button:hover svg { opacity: 0.5; }
.rj-table th svg[data-on='true'] { opacity: 1; color: var(--primary, #1f5fe0); }
.rj-table th svg[data-down='true'] { rotate: 180deg; }
.rj-table .rj-table-pick { width: 18px; padding-right: 0; }
.rj-table input { display: block; width: 17px; height: 17px; margin: 0; accent-color: var(--primary, #1f5fe0); cursor: pointer; }
.rj-table-bar {
  position: absolute; z-index: 5; left: 50%; bottom: 14px; display: flex; align-items: center; gap: 4px; padding: 5px 5px 5px 18px; white-space: nowrap; border-radius: calc(var(--radius, 10px) + 4px);
  background: var(--foreground, #111); color: var(--background, #fff); box-shadow: 0 14px 34px -10px #0009; opacity: 0; transform: translate(-50%, 24px) scale(0.94); transition: opacity 0.2s, transform 0.42s cubic-bezier(0.3, 1.4, 0.4, 1);
}
.rj-table-bar[data-open='true'] { opacity: 1; transform: translate(-50%, 0); }
.rj-table-bar span { margin-right: 10px; }
.rj-table-bar button { display: grid; place-items: center; height: 36px; padding: 0 13px; border: 0; border-radius: var(--radius, 10px); background: none; font: inherit; font-weight: 600; color: inherit; cursor: pointer; }
.rj-table-bar button:hover { background: color-mix(in srgb, currentColor 16%, transparent); }
@media (prefers-reduced-motion: reduce) { .rj-table * { transition: none !important; } }
`;
