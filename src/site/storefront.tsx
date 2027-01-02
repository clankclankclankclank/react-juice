import LaneBoard from '@/components/juice/lane-board';
import OpenSlots from '@/components/juice/open-slots';
import { number, plain, type Entry } from './entry';
import { Fit, wait } from './fit';

const TIMES = [4, 5, 6, 7, 8, 11, 12, 13, 14].flatMap((day, n) =>
  ['09:00', '09:30', '10:30', '11:00', '13:00', '14:30', '15:00', '16:30'].filter((_, i) => (i * 5 + n * 3) % 7 > (n % 3)).slice(-6).map(time => `2027-01-${String(day).padStart(2, '0')}T${time}:00Z`));
const LANES = [{ id: 'todo', title: 'To do' }, { id: 'doing', title: 'In progress', limit: 2 }, { id: 'done', title: 'Done' }];
const CARDS = [
  { id: '1', lane: 'todo', title: 'Write the welcome email', foot: 'Due Friday' }, { id: '2', lane: 'todo', title: 'Shorter sign-up form', foot: 'Design' }, { id: '3', lane: 'todo', title: 'Ask five customers about exports' },
  { id: '4', lane: 'doing', title: 'Dark mode for invoices', foot: 'Design' }, { id: '5', lane: 'doing', title: 'Speed up search', foot: 'Due Tuesday' }, { id: '6', lane: 'done', title: 'New pricing page', foot: 'Live since Monday' }
];

const box = plain('className, style', 'string, CSSProperties', '', 'Passed to the outer element.');
export const STOREFRONT: Entry[] = [
  {
    slug: 'lane-board', category: 'components', name: 'Lane Board',
    about: 'A task board. Pick a card up and it leans into the move, while the others step aside to show where it will land.',
    tip: 'Drag a card to another lane. From the keyboard, press Space and use the arrow keys.',
    draws: 'HTML and CSS', idle: 'Runs only when something changes', reduced: 'Cards change places at once',
    props: [
      plain('lanes', '{ id, title, limit? }[]', 'required', 'The columns. The count turns red above the limit.'),
      plain('cards, defaultCards', '{ id, lane, title, foot? }[]', '[]', 'The cards in order.'),
      plain('onCardsChange', '(cards) => void', '', 'Receives every card in its new order once one is put down.'),
      plain('label', 'string', "'Board'", 'Name for screen readers.'),
      number('tilt', 'How far a card leans while you carry it, in degrees.', 5, 0, 15, 1),
      number('duration', 'How long cards take to make room, in milliseconds.', 340, 100, 1000, 10), box
    ],
    usage: a => `import LaneBoard from '@/components/juice/lane-board';\n\n<LaneBoard${a}\n  lanes={[{ id: 'todo', title: 'To do' }, { id: 'done', title: 'Done' }]}\n  defaultCards={[{ id: '1', lane: 'todo', title: 'Write the welcome email' }]}\n  onCardsChange={save}\n/>`,
    Demo: ({ settings, small }) => <Fit small={small} scale={0.5}><div style={{ width: 760, maxWidth: '100%', overflowX: 'auto', padding: 4 }}><LaneBoard {...settings} lanes={LANES} defaultCards={CARDS} /></div></Fit>
  },
  {
    slug: 'open-slots', category: 'components', name: 'Open Slots',
    about: 'A booking calendar under a small sky. The sun moves to the hour you point at, so you see what time of day you are choosing.',
    tip: 'Run over the times and watch the sun, then book one.',
    draws: 'HTML and CSS', idle: 'Runs only when something changes', reduced: 'Changes at once',
    props: [
      plain('slots', 'string[]', 'required', 'Free start times as ISO dates.'),
      plain('onBook', '(slot: string) => unknown', 'required', 'Books a time. Return a promise to show progress; throw to let people choose again.'),
      plain('timeZone', 'string', "'UTC'", 'Time zone for the times shown. Pass the visitor’s.'),
      plain('locale', 'string', "'en'", 'Language of the days and times.'),
      plain('title, choose, confirm, booked, none, error', 'string', '', 'The texts.'),
      number('weekStart', 'First day of the week, from 0 for Sunday.', 1, 0, 6, 1), box
    ],
    usage: a => `import OpenSlots from '@/components/juice/open-slots';\n\n<OpenSlots${a}\n  slots={['2027-03-02T09:30:00Z', '2027-03-02T11:00:00Z']}\n  timeZone="Europe/Paris"\n  onBook={slot => book(slot)}\n/>`,
    Demo: ({ settings, small }) => <Fit small={small} scale={0.52}><div style={{ width: 400, maxWidth: '100%' }}><OpenSlots {...settings} slots={TIMES} title="Book a fitting" onBook={() => wait(900)} /></div></Fit>
  }
];
