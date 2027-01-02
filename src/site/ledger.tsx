import { useState } from 'react';
import GlideTable from '@/components/juice/glide-table';
import { number, plain, type Entry, type Settings } from './entry';
import { Fit } from './fit';

type Demo = { settings: Settings; small?: boolean };
const money = (value: number) => `$${Math.round(value).toLocaleString('en')}`;

const CUSTOMERS = [
  { name: 'Northwind', plan: 'Team', seats: 48, spend: 4320, seen: 2 }, { name: 'Bluebird Labs', plan: 'Company', seats: 210, spend: 16800, seen: 1 },
  { name: 'Fernhill', plan: 'Starter', seats: 6, spend: 290, seen: 14 }, { name: 'Ostro Cargo', plan: 'Team', seats: 32, spend: 2880, seen: 5 },
  { name: 'Maple & Rye', plan: 'Starter', seats: 11, spend: 530, seen: 3 }, { name: 'Halden Energy', plan: 'Company', seats: 164, spend: 13120, seen: 8 }, { name: 'Kite Studio', plan: 'Team', seats: 19, spend: 1710, seen: 1 }
];
const COLUMNS = [
  { key: 'name', label: 'Customer' }, { key: 'plan', label: 'Plan' }, { key: 'seats', label: 'Seats', align: 'right' as const },
  { key: 'spend', label: 'Spend', align: 'right' as const, bar: true, render: (row: typeof CUSTOMERS[number]) => money(row.spend) },
  { key: 'seen', label: 'Last seen', align: 'right' as const, render: (row: typeof CUSTOMERS[number]) => row.seen === 1 ? 'Yesterday' : `${row.seen} days ago` }
];

function Customers({ settings, small }: Demo) {
  const [rows, setRows] = useState(CUSTOMERS);
  return (
    <Fit small={small} scale={0.58}>
      <GlideTable {...settings} label="Customers" columns={COLUMNS} rows={rows} rowKey={row => row.name} defaultSort={{ key: 'spend', down: true }}
        actions={[{ label: 'Archive', onAction: names => setRows(rows.filter(row => !names.includes(row.name))) }]} />
      {rows.length < CUSTOMERS.length && <button type="button" className="button" style={{ marginTop: 14 }} onClick={() => setRows(CUSTOMERS)}>Bring them back</button>}
    </Fit>
  );
}

const box = plain('className, style', 'string, CSSProperties', '', 'Passed to the outer element.');
export const LEDGER: Entry[] = [
  {
    slug: 'glide-table', category: 'components', name: 'Glide Table',
    about: 'A table whose rows travel to their new place when you sort, so you never lose the one you were reading.',
    tip: 'Sort by a few columns, then tick some rows.',
    draws: 'HTML and CSS', idle: 'Runs only when something changes', reduced: 'Rows change places at once',
    props: [
      plain('label', 'string', 'required', 'Name of the table for screen readers.'),
      plain('columns', 'GlideColumn[]', 'required', 'key and label, plus value, render, align, bar and fixed when you need them.'),
      plain('rows', 'Row[]', 'required', 'Your data.'),
      plain('rowKey', '(row) => string', 'required', 'A key that belongs to the row, not to its place.'),
      plain('defaultSort', '{ key, down? }', '', 'Column to start with.'),
      plain('actions', '{ label, onAction }[]', '[]', 'Buttons for the selected rows. They receive the keys.'),
      number('duration', 'How long a row takes to reach its new place, in milliseconds.', 520, 150, 1500, 10),
      number('stagger', 'Delay between one row and the next, in milliseconds.', 14, 0, 60, 1), box
    ],
    usage: a => `import GlideTable from '@/components/juice/glide-table';\n\n<GlideTable${a}\n  label="Customers"\n  rows={customers}\n  rowKey={row => row.id}\n  columns={[\n    { key: 'name', label: 'Customer' },\n    { key: 'spend', label: 'Spend', align: 'right', bar: true }\n  ]}\n  actions={[{ label: 'Archive', onAction: archive }]}\n/>`,
    Demo: Customers
  }
];
