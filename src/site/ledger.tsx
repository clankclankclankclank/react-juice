import { useState } from 'react';
import FilterPills from '@/components/juice/filter-pills';
import GlideTable from '@/components/juice/glide-table';
import MetricTile from '@/components/juice/metric-tile';
import PageRunner from '@/components/juice/page-runner';
import ReviewFilter from '@/components/juice/review-filter';
import StackBars from '@/components/juice/stack-bars';
import YearGrid from '@/components/juice/year-grid';
import { number, plain, toggle, type Entry, type Settings } from './entry';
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
const wave = (i: number, n: number) => Math.abs(Math.sin(i * n) * 9973) % 1;
const RUNS = Array.from({ length: 371 }, (_, i) => {
  const rest = wave(i, 12.9) < 0.34 - (i % 7 === 6 ? 0.25 : 0);
  return { date: new Date(Date.UTC(2026, 11, 31) - (370 - i) * 86_400_000).toISOString().slice(0, 10), value: rest ? 0 : Math.ceil(wave(i, 4.7) * 7 * (0.55 + 0.45 * Math.sin(i / 37))) + 1 };
});
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const REVENUE = [18200, 19100, 18700, 21400, 22900, 22100, 24800, 26300, 25700, 28900, 31200, 34600];
const CHURN = [4.1, 4.3, 3.9, 3.8, 3.9, 3.4, 3.5, 3.1, 2.9, 3.0, 2.6, 2.4];
const CHANNELS = [{ key: 'direct', label: 'Direct' }, { key: 'search', label: 'Search' }, { key: 'social', label: 'Social' }];
const TRAFFIC = [[42, 31, 12], [48, 36, 15], [45, 41, 22], [53, 44, 19], [61, 52, 27], [58, 63, 35], [66, 71, 31]].map(([direct, search, social], i) => ({ label: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i], values: { direct: direct * 100, search: search * 100, social: social * 100 } }));
const REVIEWS = [
  { id: 'a', name: 'Marta', stars: 5, title: 'Quiet and quick', text: 'Boils faster than our old one and you can talk next to it. The handle stays cool.', date: 'Dec 18' },
  { id: 'b', name: 'Devon', stars: 4, title: 'Great, short cable', text: 'Everything I hoped for. I just wish the cable were a little longer.', date: 'Dec 11' },
  { id: 'c', name: 'Ines', stars: 5, title: 'Pours without drips', text: 'The spout makes pour-over coffee easy. Worth the price.', date: 'Dec 2' },
  { id: 'd', name: 'Paul', stars: 2, title: 'Lid got loose', text: 'The lid started to wobble after a month. Support is sending a new one.', date: 'Nov 27' },
  { id: 'e', name: 'Sofia', stars: 4, text: 'Looks lovely on the counter, and my kids can read the temperature.', date: 'Nov 19' }
];
const CUISINES = [{ id: 'open', label: 'Open now', count: 64 }, { id: 'veg', label: 'Vegetarian', count: 41 }, { id: 'italian', label: 'Italian', count: 23 }, { id: 'japanese', label: 'Japanese', count: 18 }, { id: 'garden', label: 'Garden', count: 12 }, { id: 'kids', label: 'Kids’ menu', count: 29 }, { id: 'late', label: 'Open late', count: 15 }, { id: 'dogs', label: 'Dogs welcome', count: 9 }];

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
function Food({ settings, small }: Demo) {
  return <Fit small={small}><div style={{ width: 540, maxWidth: '100%' }}><FilterPills {...settings} label="Filter restaurants" filters={CUISINES} defaultValue={['veg']} /></div></Fit>;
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
  },
  {
    slug: 'stack-bars', category: 'components', name: 'Stack Bars',
    about: 'A bar chart that unstacks. The same bars slide apart to compare, then climb back on top of each other for the total.',
    tip: 'Run along the days, switch to Compare, then turn a series off.',
    draws: 'HTML and CSS', idle: 'Runs only when something changes', reduced: 'Bars change at once',
    props: [
      plain('label', 'string', 'required', 'Title of the chart.'),
      plain('series', '{ key, label, color? }[]', 'required', 'What is stacked.'),
      plain('data', '{ label, values }[]', 'required', 'One entry per bar. values holds a number for each series key.'),
      plain('mode, defaultMode', "'stacked' | 'side'", "'stacked'", 'How the bars stand.'),
      plain('onModeChange', '(mode) => void', '', 'Called when someone switches.'),
      plain('views', '{ stacked, side, label }', '', 'Names of the two views, and of the switch.'),
      plain('format', '(value: number) => string', '', 'Writes the numbers.'),
      number('height', 'Height of the plot in pixels.', 210, 120, 400, 10),
      number('thickness', 'Width of one stacked bar in pixels.', 22, 8, 40, 1),
      number('duration', 'How long the bars take to rearrange, in milliseconds.', 620, 150, 1500, 10), box
    ],
    usage: a => `import StackBars from '@/components/juice/stack-bars';\n\n<StackBars${a}\n  label="Visits"\n  series={[{ key: 'direct', label: 'Direct' }, { key: 'search', label: 'Search' }]}\n  data={[{ label: 'Mon', values: { direct: 4200, search: 3100 } }]}\n/>`,
    Demo: ({ settings, small }) => <Fit small={small} scale={0.58}><StackBars {...settings} label="Visits this week" series={CHANNELS} data={TRAFFIC} /></Fit>
  },
  {
    slug: 'metric-tile', category: 'components', name: 'Metric Tile',
    about: 'One number from a dashboard with its trend. Run along the line and the number rewinds to that day.',
    tip: 'Move your pointer along the line.',
    draws: 'HTML and SVG', idle: 'Sleeps once the number has settled', reduced: 'Shows each number at once',
    props: [
      plain('label', 'string', 'required', 'What is measured.'),
      plain('points', '{ label, value }[]', 'required', 'Readings from oldest to newest. The last one is the big number.'),
      plain('previous', 'number', 'the first reading', 'What the change is compared with.'),
      plain('format', '(value: number) => string', '', 'Writes the number.'),
      plain('good', "'up' | 'down'", "'up'", 'Whether more is good news. Decides the color of the change.'),
      plain('note', 'string', '', 'Words after the change.'),
      number('height', 'Height of the line in pixels.', 64, 30, 140, 2), box
    ],
    usage: a => `import MetricTile from '@/components/juice/metric-tile';\n\n<MetricTile${a}\n  label="Revenue"\n  points={months.map(month => ({ label: month.name, value: month.revenue }))}\n  format={value => \`$\${Math.round(value).toLocaleString()}\`}\n  note="since January"\n/>`,
    Demo: ({ settings, small }) => (
      <Fit small={small} scale={0.62}><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14, width: 540, maxWidth: '100%' }}>
        <MetricTile {...settings} label="Revenue" points={REVENUE.map((value, i) => ({ label: MONTHS[i], value }))} format={money} note="since January" />
        <MetricTile {...settings} label="Churn" good="down" points={CHURN.map((value, i) => ({ label: MONTHS[i], value }))} format={value => `${value.toFixed(1)}%`} note="since January" />
      </div></Fit>
    )
  },
  {
    slug: 'year-grid', category: 'components', name: 'Year Grid',
    about: 'A year of activity, one square per day. The days fill in like a wave, and a label follows the one you point at.',
    tip: 'Point at a day, or press Tab and use the arrow keys.',
    draws: 'HTML and CSS', idle: 'Still after the first wave', reduced: 'Shows every day at once',
    props: [
      plain('days', "{ date: 'YYYY-MM-DD', value }[]", 'required', 'One entry per day. Missing days count as zero.'),
      plain('end', 'string', 'the latest day', 'Last day shown.'),
      plain('unit', '[string, string]', "['event', 'events']", 'Name of one thing and of several.'),
      plain('onPick', '(date, value) => void', '', 'Called when a day is pressed.'),
      plain('label, locale', 'string', "'Activity', 'en'", 'Name for screen readers, and the language of the dates.'),
      number('weeks', 'Number of weeks.', 53, 8, 53, 1),
      number('cell', 'Size of one day in pixels.', 12, 8, 22, 1), box
    ],
    usage: a => `import YearGrid from '@/components/juice/year-grid';\n\n<YearGrid${a}\n  days={[{ date: '2026-12-31', value: 4 }]}\n  unit={['workout', 'workouts']}\n/>`,
    Demo: ({ settings, small }) => <Fit small={small} scale={0.5}><YearGrid {...settings} {...(small && { weeks: 34 })} days={RUNS} end="2026-12-31" label="Workouts in 2026" unit={['workout', 'workouts']} /></Fit>
  },
  {
    slug: 'review-filter', category: 'components', name: 'Review Filter',
    about: 'Ratings that answer back. Press a bar in the summary and only those reviews stay, sliding up to close the gaps.',
    tip: 'Press the bar for four stars, then press it again.',
    draws: 'HTML and SVG', idle: 'Runs only when something changes', reduced: 'Filters at once',
    props: [
      plain('reviews', '{ id, name, stars, title?, text, date? }[]', 'required', 'The reviews you show.'),
      plain('counts', '[n1, n2, n3, n4, n5]', 'from the reviews', 'Star counts when you have more reviews than you load.'),
      plain('star', 'string', "'#f5a524'", 'Color of the stars.'),
      plain('words', '{ … }', 'English', 'Every text inside, so you can translate it.'),
      number('duration', 'How long the reviews take to move, in milliseconds.', 460, 150, 1500, 10), box
    ],
    usage: a => `import ReviewFilter from '@/components/juice/review-filter';\n\n<ReviewFilter${a}\n  reviews={[{ id: '1', name: 'Marta', stars: 5, text: 'Boils faster than our old one.' }]}\n/>`,
    Demo: ({ settings, small }) => <Fit small={small} scale={0.5}><ReviewFilter {...settings} reviews={small ? REVIEWS.slice(0, 2) : REVIEWS} /></Fit>
  },
  {
    slug: 'filter-pills', category: 'micro', name: 'Filter Pills',
    about: 'Filters for a list or a shop. The ones you turn on move to the front, so what is active is always in view.',
    tip: 'Turn on two or three, then clear them all.',
    draws: 'HTML and CSS', idle: 'Runs only when something changes', reduced: 'Changes places at once',
    props: [
      plain('label', 'string', 'required', 'What is filtered, for screen readers.'),
      plain('filters', '{ id, label, count? }[]', 'required', 'The filters in their usual order.'),
      plain('value, defaultValue', 'string[]', '[]', 'Active filters.'),
      plain('onValueChange', '(value: string[]) => void', '', 'Receives the active filters.'),
      plain('clearLabel', 'string', "'Clear'", 'Text of the button that turns everything off.'),
      number('duration', 'How long a pill takes to reach its place, in milliseconds.', 460, 150, 1500, 10),
      toggle('still', 'Keeps everything in place instead.', false), box
    ],
    usage: a => `import FilterPills from '@/components/juice/filter-pills';\n\n<FilterPills${a}\n  label="Filter restaurants"\n  filters={[{ id: 'open', label: 'Open now', count: 64 }, { id: 'veg', label: 'Vegetarian', count: 41 }]}\n  onValueChange={setFilters}\n/>`,
    Demo: Food
  },
  {
    slug: 'page-runner', category: 'micro', name: 'Page Runner',
    about: 'Page numbers on a strip. It runs along under a fixed number of places, so the buttons never move away from your pointer.',
    tip: 'Press Next several times, then the three dots.',
    draws: 'HTML and CSS', idle: 'Runs only when something changes', reduced: 'Changes page at once',
    props: [
      plain('page, defaultPage', 'number', '1', 'The current page, starting at 1.'),
      plain('onPageChange', '(page: number) => void', '', 'Receives the new page.'),
      plain('label', 'string', "'Pages'", 'Name for screen readers.'),
      number('pages', 'Number of pages.', 24, 1, 80, 1),
      number('around', 'Page numbers on each side of the current one.', 1, 0, 3, 1),
      number('size', 'Size of one number in pixels.', 42, 30, 60, 1),
      number('duration', 'How long the strip takes to move, in milliseconds.', 420, 150, 1200, 10), box
    ],
    usage: a => `import PageRunner from '@/components/juice/page-runner';\n\n<PageRunner${a} page={page} onPageChange={setPage} />`,
    Demo: ({ settings, small }) => <Fit small={small}><PageRunner pages={24} {...settings} defaultPage={7} /></Fit>
  }
];
