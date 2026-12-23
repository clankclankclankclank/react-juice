import { useEffect, useState } from 'react';
import Concertina from '@/components/juice/concertina';
import DateRibbon, { type DateRibbonRange } from '@/components/juice/date-ribbon';
import LightTable from '@/components/juice/light-table';
import MailSlot, { type MailSlotFile } from '@/components/juice/mail-slot';
import QuickFind from '@/components/juice/quick-find';
import SwingTags from '@/components/juice/swing-tags';
import { number, plain, toggle, type Entry, type Settings } from './entry';
import { CodeIcon, Copy, Eye, Moon, Phone, Search as Glass, Sun } from './icons';
import { LANDS } from './pictures';
import { useCycle } from './text';

type Demo = { settings: Settings; small?: boolean };
const lines = (attributes: string) => attributes.replaceAll(/ (\w)/g, '\n  $1');

const PLACES = [
  { id: 'inbox', label: 'Inbox', hint: '4 new', group: 'Go to', icon: <Eye />, keywords: 'mail messages' },
  { id: 'invoices', label: 'Invoices', group: 'Go to', icon: <Copy />, keywords: 'billing money' },
  { id: 'devices', label: 'Signed-in devices', group: 'Go to', icon: <Phone />, keywords: 'security phone' },
  { id: 'new-invoice', label: 'New invoice', hint: 'N', group: 'Do', icon: <Copy /> },
  { id: 'invite', label: 'Invite a teammate', group: 'Do', icon: <Glass />, keywords: 'add people' },
  { id: 'key', label: 'Copy project key', group: 'Do', icon: <CodeIcon /> },
  { id: 'dark', label: 'Use dark mode', group: 'Do', icon: <Moon />, keywords: 'theme night' },
  { id: 'light', label: 'Use light mode', group: 'Do', icon: <Sun />, keywords: 'theme day' }
];
const TYPED = ['', 'in', 'inv', 'new', 'mode', 'ut'];

function Find({ settings, small }: Demo) {
  const [step] = useCycle(TYPED.length, 1500);
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState('');
  if (small) return <div className="demo-find" data-small><QuickFind {...settings} inline items={PLACES} query={TYPED[step]} height={150} onSelect={() => {}} /></div>;
  return (
    <div className="demo-center">
      <div className="demo-find">
        <QuickFind {...settings} inline items={PLACES} onSelect={item => setPicked(item.label)} />
        <button type="button" className="button" onClick={() => setOpen(true)}>Open it over the page</button>
        <p className="tip" role="status">{picked && `You chose: ${picked}`}</p>
        <QuickFind {...settings} items={PLACES} open={open} onOpenChange={setOpen} onSelect={item => setPicked(item.label)} />
      </div>
    </div>
  );
}

const START: MailSlotFile[] = [
  { id: 'a', name: 'Floor plan.pdf', size: 2_400_000, progress: 0.72 },
  { id: 'b', name: 'Kitchen.jpg', size: 5_800_000, progress: 0.34 },
  { id: 'c', name: 'Quote.xlsx', size: 88_000, progress: 0 }
];

/** Only pretends to send. Nothing leaves the visitor's device. */
function Post({ settings, small }: Demo) {
  const [files, setFiles] = useState(START);
  useEffect(() => {
    let ticks = 0;
    const timer = setInterval(() => {
      ticks++;
      setFiles(list => {
        if (small && list.every(file => file.progress >= 1)) return ticks % 5 ? list : START.map(file => ({ ...file, id: `${file.id}${ticks}`, progress: 0 }));
        if (list.every(file => file.progress >= 1 || file.error)) return list;
        return list.map((file, i) => {
          if (file.progress >= 1 || file.error) return file;
          // The spreadsheet fails the first time, to show what that looks like.
          if (!small && file.id === 'c' && file.progress > 0.5) return { ...file, id: 'c', error: 'Connection lost' };
          return { ...file, progress: Math.min(1, file.progress + 0.06 + 0.05 * ((ticks + i) % 3)) };
        });
      });
    }, 420);
    return () => clearInterval(timer);
  }, [small]);
  return (
    <div className="demo-center">
      <div className="demo-post" data-small={small}>
        <MailSlot
          {...settings}
          {...(small && { sheet: 64 })}
          files={files}
          accept=".pdf, .xlsx, image/*"
          maxSize={20e6}
          labels={{ hint: small ? '' : 'PDF, Excel or pictures, up to 20 MB' }}
          onAdd={added => setFiles(list => [...list, ...added.map(file => ({ id: crypto.randomUUID(), name: file.name, size: file.size, progress: 0 }))])}
          onRemove={id => setFiles(list => list.filter(file => file.id !== id))}
          onRetry={id => setFiles(list => list.map(file => (file.id === id ? { ...file, id: `${id}2`, progress: 0, error: undefined } : file)))}
        />
      </div>
    </div>
  );
}

const inDays = (days: number) => {
  const date = new Date();
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate() + days)).toISOString().slice(0, 10);
};
const TRIPS = [[1, 3], [1, 9], [5, 12], [8, 9]];

function Dates({ settings, small }: Demo) {
  const [range, setRange] = useState<DateRibbonRange | null>(() => ({ start: inDays(2), end: inDays(8) }));
  const [step] = useCycle(TRIPS.length, 1900);
  const [taken] = useState(() => [inDays(12), inDays(13), inDays(20)]);
  if (small) return <div className="demo-shrink"><div className="demo-dates" data-small><DateRibbon {...settings} value={{ start: inDays(TRIPS[step][0]), end: inDays(TRIPS[step][1]) }} /></div></div>;
  return <div className="demo-center"><div className="demo-dates"><DateRibbon {...settings} min={inDays(0)} isUnavailable={date => taken.includes(date)} value={range} onValueChange={setRange} /></div></div>;
}

const QUESTIONS = [
  { title: 'Can I change plans later?', body: 'Yes. Move up or down whenever you like. If you move up in the middle of a month, you only pay the difference for the days that are left.' },
  { title: 'What happens when my trial ends?', body: 'Your projects stay where they are and you can still read them. To edit again, choose a plan. We never charge a card you did not add yourself.' },
  { title: 'Do you offer refunds?', body: <>Within 30 days, for any reason. Write to us from the <a href="#refunds" onClick={event => event.preventDefault()}>billing page</a> and the money goes back the way it came.</> },
  { title: 'Where is my data kept?', body: 'In the region you choose when you sign up. You can export all of it at any time as plain files.' }
];

function Questions({ settings, small }: Demo) {
  const [step] = useCycle(3, 2400);
  return (
    <div className="demo-center">
      <div className="demo-faq" data-small={small}>
        {small
          ? <Concertina {...settings} items={QUESTIONS.slice(0, 2).map(q => ({ ...q, body: 'Yes, whenever you like. You only pay for the days that are left.' }))} open={step < 2 ? [step] : []} />
          : <Concertina {...settings} items={QUESTIONS} defaultOpen={[0]} />}
      </div>
    </div>
  );
}

const PLANS = [
  { id: 'solo', name: 'Solo', monthly: 12, yearly: 9, features: ['3 projects', 'Weekly backups', 'Help by email'], action: 'Choose Solo' },
  { id: 'team', name: 'Team', monthly: 32, yearly: 24, badge: 'Popular', features: ['Unlimited projects', 'Daily backups', 'Help within a day'], action: 'Choose Team' },
  { id: 'studio', name: 'Studio', monthly: 79, yearly: 59, features: ['Everything in Team', 'Your own domain', 'Help by phone'], action: 'Choose Studio' }
];

function Plans({ settings, small }: Demo) {
  const [step] = useCycle(2, 3000);
  if (small) return <div className="demo-shrink"><div className="demo-plans" data-small><SwingTags {...settings} plans={PLANS.slice(0, 2)} yearly={step === 1} /></div></div>;
  return <div className="demo-center"><div className="demo-plans"><SwingTags {...settings} plans={PLANS} /></div></div>;
}

/** Things most websites need, listed right after Follow Spot. */
export const EVERYDAY: Entry[] = [
  {
    slug: 'quick-find',
    category: 'components',
    name: 'Quick Find',
    about: 'A search menu for pages and actions, with a highlight that stretches between results.',
    tip: 'Type a few letters, or use the up and down arrows and Enter. Try “ninv”.',
    draws: 'HTML',
    idle: 'Sleeps when the highlight lands',
    reduced: 'Jumps from result to result',
    props: [
      plain('items', '{ id, label, hint, group, icon, keywords }[]', 'required', 'Everything that can be found. Only id and label are needed.'),
      plain('onSelect', '(item) => void', 'required', 'Called when a result is chosen.'),
      plain('open, defaultOpen', 'boolean', 'false', 'Whether it is open.'),
      plain('onOpenChange', '(open: boolean) => void', '', 'Called when it opens or closes.'),
      plain('shortcut', 'string', '', "A letter that opens it with Cmd or Ctrl, such as 'k'."),
      plain('query, onQueryChange', 'string, (query) => void', '', 'What is typed, when you control it. Use it to load results from a server.'),
      plain('inline', 'boolean', 'false', 'Sits in the page instead of opening over it.'),
      plain('labels', '{ title, placeholder, empty }', 'English', 'The words it uses, for other languages.'),
      number('height', 'Tallest the list gets before it scrolls, in pixels.', 320, 120, 480, 10),
      number('stretch', 'How much the highlight stretches as it travels.', 0.6, 0, 1, 0.05)
    ],
    usage: a => `import QuickFind from '@/components/juice/quick-find';\n\n<QuickFind\n  shortcut="k"${lines(a)}\n  items={[\n    { id: '/invoices', label: 'Invoices', group: 'Go to' },\n    { id: '/invoices/new', label: 'New invoice', group: 'Do', hint: 'N' }\n  ]}\n  onSelect={item => router.push(item.id)}\n/>`,
    Demo: Find
  },
  {
    slug: 'mail-slot',
    category: 'components',
    name: 'Mail Slot',
    about: 'File upload where every file is a sheet of paper that feeds through a slot as it sends.',
    tip: 'Drop a file on it. This demo only pretends to send, so your files stay with you.',
    draws: 'HTML',
    idle: 'Nothing runs between updates',
    reduced: 'Moves the sheets without the drop and shake',
    props: [
      plain('files', '{ id, name, size, progress, error }[]', 'required', 'The files on their way. You send them, and update progress from 0 to 1.'),
      plain('onAdd', '(files: File[]) => void', 'required', 'Called with the files that passed the checks.'),
      plain('onRemove', '(id: string) => void', '', 'Adds a remove button to each file.'),
      plain('onRetry', '(id: string) => void', '', 'Adds a retry button to files with an error.'),
      plain('accept', 'string', '', "Kinds of file to take, such as '.pdf, image/*'. Dropped files are checked too."),
      plain('maxSize', 'number', '', 'Largest file to take, in bytes.'),
      plain('multiple', 'boolean', 'true', 'Takes more than one file at a time.'),
      plain('labels', '{ drop, over, hint, … }', 'English', 'The words it uses, for other languages.'),
      number('sheet', 'Height of each sheet of paper, in pixels.', 104, 50, 180, 2),
      number('tilt', 'How crooked the sheets stand, in degrees.', 4, 0, 16, 0.5),
      toggle('disabled', 'Stops new files from being added.', false)
    ],
    usage: a => `import MailSlot from '@/components/juice/mail-slot';\n\n<MailSlot\n  files={files}\n  accept=".pdf, image/*"\n  maxSize={20_000_000}${lines(a)}\n  onAdd={added => added.forEach(upload)}\n  onRetry={id => retry(id)}\n/>`,
    Demo: Post
  },
  {
    slug: 'date-ribbon',
    category: 'components',
    name: 'Date Ribbon',
    about: 'A date range picker where you pull a ribbon across the days.',
    tip: 'Drag across the days, or click the first and the last. Arrow keys and Enter work too.',
    draws: 'HTML and SVG',
    idle: 'Sleeps when the ribbon settles',
    reduced: 'Places the ribbon at once',
    props: [
      plain('value, defaultValue', '{ start, end } | null', 'null', "The chosen dates, as text such as '2026-03-09'."),
      plain('onValueChange', '(range) => void', '', 'Called when both ends are chosen.'),
      plain('min, max', 'string', '', 'First and last dates that can be chosen.'),
      plain('isUnavailable', '(date: string) => boolean', '', "Return true for dates that are taken. A range can't cross them."),
      plain('defaultMonth', 'string', '', "Month shown first, such as '2026-03'."),
      plain('locale', 'string', "'en'", "Language for days and months, such as 'de'."),
      plain('labels', '{ previous, next, empty, … }', 'English', 'The other words it uses.'),
      number('weekStart', 'First day of the week, from 0 for Sunday.', 1, 0, 6, 1, 'Week starts on'),
      number('thickness', 'Height of the ribbon as part of each day.', 0.72, 0.2, 1, 0.02),
      number('spring', 'How springy the ribbon is.', 0.4, 0, 1, 0.05)
    ],
    usage: a => `import DateRibbon from '@/components/juice/date-ribbon';\n\n<DateRibbon\n  value={stay}\n  onValueChange={setStay}${lines(a)}\n  isUnavailable={date => booked.includes(date)}\n/>`,
    Demo: Dates
  },
  {
    slug: 'swing-tags',
    category: 'components',
    name: 'Swing Tags',
    about: 'Pricing plans on hanging tags that spin round to show the yearly price.',
    tip: 'Switch to yearly, or brush the tags with your pointer.',
    draws: 'HTML',
    idle: 'Sleeps when the tags hang still',
    reduced: 'Changes the price without the spin',
    props: [
      plain('plans', '{ id, name, monthly, yearly, features, action, … }[]', 'required', 'The plans. Add href to make the button a link, or badge to make a plan stand out.'),
      plain('onChoose', '(plan, yearly) => void', '', 'Called when a plan is chosen.'),
      plain('yearly, defaultYearly', 'boolean', 'false', 'Whether yearly prices are shown.'),
      plain('onYearlyChange', '(yearly: boolean) => void', '', 'Called when someone switches.'),
      plain('currency, locale', 'string', "'USD', 'en'", 'How prices are written.'),
      plain('labels', '{ monthly, yearly, per, … }', 'English', 'The words it uses, for other languages.'),
      number('string', 'Length of the string each tag hangs on, in pixels.', 34, 10, 120, 2),
      number('swing', 'How far the tags swing.', 1, 0, 3, 0.1)
    ],
    usage: a => `import SwingTags from '@/components/juice/swing-tags';\n\n<SwingTags${lines(a)}\n  plans={[\n    { id: 'solo', name: 'Solo', monthly: 12, yearly: 9, features: ['3 projects'], action: 'Choose Solo' },\n    { id: 'team', name: 'Team', monthly: 32, yearly: 24, badge: 'Popular', action: 'Choose Team' }\n  ]}\n  onChoose={(plan, yearly) => checkout(plan.id, yearly)}\n/>`,
    Demo: Plans
  },
  {
    slug: 'light-table',
    category: 'components',
    name: 'Light Table',
    about: 'A photo grid where pictures lift off the page to full size and drop back into place.',
    tip: 'Open a picture, then flick it up or down to put it back, or sideways for the next.',
    draws: 'HTML',
    idle: 'Sleeps when nothing is moving',
    reduced: 'Opens and closes at once',
    props: [
      plain('images', '{ src, alt, full, caption, width, height }[]', 'required', 'The pictures. full is a larger version, loaded when one is opened.'),
      plain('labels', '{ open, close, previous, next, … }', 'English', 'Button names, for other languages.'),
      number('size', 'Smallest width of each thumbnail, in pixels.', 180, 80, 340, 5),
      number('gap', 'Space between thumbnails, in pixels.', 10, 0, 40, 1),
      number('ratio', 'Shape of the thumbnails, as width divided by height.', 1.25, 0.6, 2, 0.05),
      number('spring', 'How springy pictures are as they lift and land.', 0.4, 0, 1, 0.05),
      number('dim', 'How dark the page gets behind an open picture.', 0.86, 0.3, 1, 0.02)
    ],
    usage: a => `import LightTable from '@/components/juice/light-table';\n\n<LightTable${lines(a)}\n  images={[\n    { src: '/dunes-small.jpg', full: '/dunes.jpg', alt: 'Dunes at first light' },\n    { src: '/fjord-small.jpg', full: '/fjord.jpg', alt: 'Fjord after rain' }\n  ]}\n/>`,
    Demo: ({ settings, small }) => <div className="demo-center"><div className="demo-photos" data-small={small}><LightTable {...settings} {...(small && { size: 90, gap: 8 })} images={LANDS} /></div></div>
  },
  {
    slug: 'concertina',
    category: 'components',
    name: 'Concertina',
    about: 'Questions whose answers unfold like a creased sheet of paper.',
    tip: 'Open a few questions, one after another.',
    draws: 'HTML',
    idle: 'Sleeps when the paper lies flat',
    reduced: 'Opens and closes at once',
    props: [
      plain('items', '{ title, body }[]', 'required', 'The questions and answers. body can hold links and other content.'),
      plain('open, defaultOpen', 'number[]', '[]', 'Positions of the open items, from 0.'),
      plain('onOpenChange', '(open: number[]) => void', '', 'Called when an item opens or closes.'),
      plain('level', '2 | 3 | 4', '3', 'Heading level of each title.'),
      toggle('multiple', 'Lets more than one stay open.', false),
      number('folds', 'How many times each answer is folded.', 4, 1, 10, 1),
      number('shade', 'How dark the creases get.', 0.5, 0, 1, 0.05),
      number('spring', 'How springy the paper is.', 0.35, 0, 1, 0.05)
    ],
    usage: a => `import Concertina from '@/components/juice/concertina';\n\n<Concertina${lines(a)}\n  items={[\n    { title: 'Can I change plans later?', body: 'Yes, whenever you like.' },\n    { title: 'Do you offer refunds?', body: 'Within 30 days, for any reason.' }\n  ]}\n/>`,
    Demo: Questions
  }
];
