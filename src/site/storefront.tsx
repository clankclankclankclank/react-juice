import LaneBoard from '@/components/juice/lane-board';
import { number, plain, type Entry } from './entry';
import { Fit } from './fit';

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
  }
];
