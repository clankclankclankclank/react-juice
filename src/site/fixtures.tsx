import { useRef, useState } from 'react';
import CardWheel from '@/components/juice/card-wheel';
import CookieTin, { type CookieTinChoices } from '@/components/juice/cookie-tin';
import MapFold from '@/components/juice/map-fold';
import NextStop from '@/components/juice/next-stop';
import TearSlip, { type TearSlipNote } from '@/components/juice/tear-slip';
import { number, plain, toggle, type Entry, type Settings } from './entry';
import { CodeIcon, Copy, Eye, Moon, Phone, Search as Glass } from './icons';
import { useCycle } from './text';

type Demo = { settings: Settings; small?: boolean };
const lines = (attributes: string) => attributes.replaceAll(/ (\w)/g, '\n  $1');

const FILES = ['Garden.png', 'Budget 2027.xlsx', 'Lease.pdf', 'Notes from Tuesday.txt'];

function Slips({ settings, small }: Demo) {
  const [files, setFiles] = useState(FILES);
  const [notes, setNotes] = useState<TearSlipNote[]>([]);
  const made = useRef(0);
  const [step] = useCycle(1000, 2600);
  const drop = (note: TearSlipNote) => setNotes(list => list.filter(n => n.id !== note.id));
  if (small) {
    const list = step % 3 === 2 ? [] : [{ id: `s${Math.floor(step / 3)}`, title: 'Garden.png deleted', action: 'Undo' }];
    return <div className="demo-center"><div className="demo-slips" data-small><TearSlip {...settings} inline duration={5} notes={list} onClose={() => {}} /></div></div>;
  }
  const remove = (file: string) => {
    setFiles(list => list.filter(f => f !== file));
    setNotes(list => [...list.slice(-2), { id: `${made.current++}:${file}`, title: `${file} deleted`, action: 'Undo' }]);
  };
  const undo = (note: TearSlipNote) => {
    const file = note.id.slice(note.id.indexOf(':') + 1);
    setFiles(list => FILES.filter(f => f === file || list.includes(f)));
  };
  return (
    <div className="demo-center">
      <div className="demo-slips">
        <ul>
          {files.map(file => <li key={file}><span>{file}</span><button type="button" className="button" aria-label={`Delete ${file}`} onClick={() => remove(file)}>Delete</button></li>)}
          {!files.length && <li><span>Nothing left. Undo a delete to bring one back.</span></li>}
        </ul>
        <TearSlip {...settings} inline notes={notes} onAction={undo} onClose={drop} />
      </div>
    </div>
  );
}

const COOKIES = [
  { id: 'needed', name: 'Needed', about: 'Keeps you signed in and your basket full.', required: true },
  { id: 'counting', name: 'Counting visits', about: 'Shows us which pages people use.' },
  { id: 'ads', name: 'Ads', about: 'Lets other sites show you our ads.' },
  { id: 'videos', name: 'Videos', about: 'Remembers where you stopped watching.' }
];

function Cookies({ settings, small }: Demo) {
  const [open, setOpen] = useState(true);
  const [choices, setChoices] = useState<CookieTinChoices>();
  const [step] = useCycle(4, 1300);
  const allowed = COOKIES.filter(cookie => choices?.[cookie.id]).map(cookie => cookie.name.toLowerCase());
  return (
    <div className="demo-center demo-shrink">
      <div className="demo-cookies" data-small={small} inert={small}>
        {small
          ? <CookieTin key={step} {...settings} inline open options={COOKIES} choices={{ counting: step !== 1, ads: step === 0 || step === 3, videos: step === 3 || step === 0 }} onSave={() => {}} />
          : <CookieTin {...settings} inline open={open} options={COOKIES} choices={choices} onSave={next => { setChoices(next); setOpen(false); }} />}
        {!open && !small && <p className="demo-after"><span role="status">You allowed: {allowed.join(', ')}.</span><button type="button" className="button" onClick={() => setOpen(true)}>Change my mind</button></p>}
      </div>
    </div>
  );
}

const MENUS = [
  { id: 'product', label: 'Product', sections: [
    { title: 'Make', links: [{ label: 'Editor', about: 'Write and design in one place', href: '#editor', icon: <CodeIcon /> }, { label: 'Templates', about: 'Start from something good', href: '#templates', icon: <Copy /> }] },
    { title: 'Share', links: [{ label: 'Previews', about: 'Send a link before it is live', href: '#previews', icon: <Eye /> }, { label: 'Phone app', about: 'Fix a typo from the bus', href: '#app', icon: <Phone /> }] },
    { title: 'Learn', links: [{ label: 'Search', about: 'See what people look for', href: '#search', icon: <Glass /> }, { label: 'Quiet hours', about: 'Pause emails overnight', href: '#quiet', icon: <Moon /> }] }
  ] },
  { id: 'help', label: 'Help', sections: [
    { title: 'Read', links: [{ label: 'Guides', about: 'Short and to the point', href: '#guides' }, { label: 'What changed', about: 'Every update, by date', href: '#changes' }] },
    { title: 'Ask', links: [{ label: 'Talk to us', about: 'Answers within a day', href: '#talk' }, { label: 'Community', about: 'Other people like you', href: '#community' }] }
  ] },
  { id: 'pricing', label: 'Pricing', href: '#pricing' }
];
const TURNS = ['product', null, 'help', null];

function Menu({ settings, small }: Demo) {
  const [step] = useCycle(TURNS.length, 1900);
  return (
    <div className="demo-center demo-shrink">
      <div className="demo-menu" data-small={small} inert={small} onClick={event => { if ((event.target as Element).closest('a')) event.preventDefault(); }}>
        <MapFold {...settings} menus={MENUS} {...(small && { open: TURNS[step], hover: false })} />
      </div>
    </div>
  );
}

const PRAISE = [
  { id: 'a', name: 'Amara Osei', role: 'Runs a flower shop', quote: 'I changed the opening hours myself, on a Sunday, from my phone. That used to be a phone call and a bill.' },
  { id: 'b', name: 'Tomasz Lis', role: 'Teaches pottery', quote: 'My classes filled up two weeks early. People finally found the booking page.' },
  { id: 'c', name: 'Priya Nair', role: 'Bakes on Fridays', quote: 'It took an afternoon. I had put it off for three years.' },
  { id: 'd', name: 'Joss Bell', role: 'Mends bicycles', quote: 'My customers are not computer people. Not one of them has asked me how it works.' },
  { id: 'e', name: 'Mina Park', role: 'Plays the cello', quote: 'I sent the link to my mother. She sent it to everyone she has ever met.' }
];

function Praise({ settings, small }: Demo) {
  const [step] = useCycle(PRAISE.length, 2100);
  return (
    <div className="demo-center demo-shrink">
      <div className="demo-praise" data-small={small} inert={small}><CardWheel {...settings} cards={PRAISE} {...(small && { index: step })} /></div>
    </div>
  );
}

const STOPS = [{ id: 'basket', label: 'Basket', note: '3 things' }, { id: 'address', label: 'Address', note: '14 Mill Lane' }, { id: 'delivery', label: 'Delivery', note: 'Thursday' }, { id: 'payment', label: 'Payment' }];

function Checkout({ settings, small }: Demo) {
  const [at, setAt] = useState(1);
  const [stuck, setStuck] = useState(false);
  const [step] = useCycle(STOPS.length + 1, 1700);
  const shown = small ? step : at;
  const steps = STOPS.map((stop, i) => ({ ...stop, note: i < shown ? stop.note : undefined }));
  const go = (next: number) => {
    setStuck(false);
    setAt(next);
  };
  return (
    <div className="demo-center">
      <div className="demo-stops" data-small={small} inert={small}>
        <NextStop {...settings} steps={steps} current={shown} problem={!small && stuck} onSelect={go} />
        {!small && (
          <div className="demo-row">
            <button type="button" className="button" disabled={at === 0} onClick={() => go(at - 1)}>Back</button>
            <button type="button" className="button" disabled={at >= STOPS.length} onClick={() => setStuck(v => !v)}>{stuck ? 'Fix the problem' : 'Make a mistake'}</button>
            <button type="button" className="button" disabled={at >= STOPS.length || stuck} onClick={() => go(at + 1)}>{at === STOPS.length - 1 ? 'Pay' : 'Next step'}</button>
          </div>
        )}
      </div>
    </div>
  );
}

export const FIXTURES: Entry[] = [
  {
    slug: 'tear-slip',
    category: 'components',
    name: 'Tear Slip',
    about: 'Notifications on paper slips. Tear off the stub to undo, before it works itself loose.',
    tip: 'Delete a file, then pull the stub. Pointing at a slip stops its clock.',
    draws: 'HTML',
    idle: 'Nothing runs when there are no slips',
    reduced: 'Shows and removes slips at once',
    props: [
      plain('notes', 'TearSlipNote[]', 'required', 'Slips to show. Each has an id and a title, and can have a body, an action, a tone and its own duration.'),
      plain('onAction', '(note) => void', 'none', 'Someone tore off the stub. Undo the change here.'),
      plain('onClose', '(note) => void', 'required', 'The slip is done. Remove it from notes here.'),
      number('duration', 'Seconds a slip stays. 0 keeps it until it is closed.', 6, 0, 20, 1),
      number('hang', 'How far the stub hangs loose before it falls, in degrees.', 7, 0, 20, 1),
      plain('place', "'bottom-right' | 'top' | …", "'bottom-right'", 'Corner or edge of the screen.'),
      plain('inline', 'boolean', 'false', 'Stays in the page instead of floating over it.')
    ],
    usage: a => `import TearSlip from '@/components/juice/tear-slip';\n\n<TearSlip${lines(a)}\n  notes={notes}\n  onAction={note => restore(note.id)}\n  onClose={note => setNotes(list => list.filter(n => n.id !== note.id))}\n/>\n\n// Anywhere in your app:\nsetNotes(list => [...list, { id: file.id, title: 'File deleted', action: 'Undo' }]);`,
    Demo: Slips
  },
  {
    slug: 'map-fold',
    category: 'components',
    name: 'Map Fold',
    about: 'Site navigation with big menus that open out like a folded map.',
    tip: 'Open Product, then move to Help. On a phone it all folds into one menu.',
    draws: 'HTML',
    idle: 'Nothing runs once it is open or closed',
    reduced: 'Opens and closes at once',
    props: [
      plain('menus', 'MapFoldMenu[]', 'required', 'Each menu has an id, a label, and either an href or sections of links.'),
      toggle('hover', 'Opens a menu when a mouse rests on it. Clicking always works.', true),
      number('fold', 'Widest a single fold gets, in pixels.', 290, 180, 400, 10),
      number('shade', 'How dark the creases get.', 0.5, 0, 1, 0.05),
      number('spring', 'How springy the paper is.', 0.35, 0, 1, 0.05),
      plain('narrow', 'number', '560', 'Below this width all menus move into one, behind a single button.'),
      plain('open', 'string | null', 'none', 'Id of the open menu, when you control it.'),
      plain('onOpenChange', '(id) => void', 'none', 'Called when a menu opens or closes.')
    ],
    usage: a => `import MapFold from '@/components/juice/map-fold';\n\n<MapFold${lines(a)}\n  menus={[\n    {\n      id: 'product',\n      label: 'Product',\n      sections: [\n        { title: 'Make', links: [{ label: 'Editor', about: 'Write and design', href: '/editor' }] },\n        { title: 'Share', links: [{ label: 'Previews', href: '/previews' }] }\n      ]\n    },\n    { id: 'pricing', label: 'Pricing', href: '/pricing' }\n  ]}\n/>`,
    Demo: Menu
  },
  {
    slug: 'cookie-tin',
    category: 'components',
    name: 'Cookie Tin',
    about: 'A cookie banner with a real cookie. Everything you refuse takes a bite out of it.',
    tip: 'Point at each button to see the cookie change. Saying no is as easy as saying yes.',
    draws: 'SVG',
    idle: 'Nothing runs until you point at it',
    reduced: 'Bites appear at once, with no crumbs',
    props: [
      plain('options', 'CookieTinOption[]', 'required', 'What you ask about. Each has an id and a name, and can be required.'),
      plain('open', 'boolean', 'required', 'Show it while you have no saved answer.'),
      plain('onSave', '(choices) => void', 'required', 'Gets every answer. Save it, load only what was allowed, then close the banner.'),
      plain('choices', 'Record<string, boolean>', 'all off', 'Saved answers, for when someone opens it again.'),
      toggle('defaultExpanded', 'Shows the list of options from the start.', false, 'Show options'),
      plain('place', "'left' | 'center' | 'right'", "'left'", 'Where it floats along the bottom of the screen.'),
      plain('inline', 'boolean', 'false', 'Stays in the page instead of floating over it.')
    ],
    usage: a => `import CookieTin from '@/components/juice/cookie-tin';\n\n<CookieTin${lines(a)}\n  open={saved === null}\n  options={[\n    { id: 'needed', name: 'Needed', required: true },\n    { id: 'counting', name: 'Counting visits', about: 'Shows us which pages people use.' }\n  ]}\n  onSave={choices => save(choices)}\n/>`,
    Demo: Cookies
  },
  {
    slug: 'card-wheel',
    category: 'components',
    name: 'Card Wheel',
    about: 'Testimonials in a desktop card file that flip forward one after another.',
    tip: 'Pick a name from the tabs, swipe the card, or use the arrows.',
    draws: 'HTML',
    idle: 'Nothing runs between flips',
    reduced: 'Swaps cards at once',
    props: [
      plain('cards', 'CardWheelCard[]', 'required', 'Each card has an id, a name and a quote, and can have a role and a picture.'),
      number('rise', 'How far each card stands above the one in front, in pixels.', 9, 0, 20, 1),
      number('speed', 'How quickly cards flip.', 1, 0.3, 3, 0.1),
      plain('index', 'number', 'none', 'Position of the front card, when you control it.'),
      plain('onIndexChange', '(index) => void', 'none', 'Called when someone flips to another card.')
    ],
    usage: a => `import CardWheel from '@/components/juice/card-wheel';\n\n<CardWheel${lines(a)}\n  cards={[\n    { id: '1', name: 'Amara Osei', role: 'Runs a flower shop', quote: 'I did it on a Sunday.' },\n    { id: '2', name: 'Tomasz Lis', role: 'Teaches pottery', quote: 'My classes filled up.' }\n  ]}\n/>`,
    Demo: Praise
  },
  {
    slug: 'next-stop',
    category: 'components',
    name: 'Next Stop',
    about: 'Checkout steps as stops on a train line. The train pulls in as you finish each one.',
    tip: 'Go forward, click a finished stop to go back, or make a mistake to see the red signal.',
    draws: 'HTML',
    idle: 'Nothing runs while the train is stopped',
    reduced: 'Moves the train at once',
    props: [
      plain('steps', 'NextStopStep[]', 'required', 'Each step has an id and a label, and can have a note.'),
      plain('current', 'number', 'required', 'Position of the current step. Pass the number of steps once everything is done.'),
      plain('onSelect', '(index) => void', 'none', 'Lets people go back to a finished step.'),
      plain('problem', 'boolean', 'false', 'Holds the train at a red signal while something needs fixing.'),
      number('cars', 'Number of cars on the train.', 3, 1, 4, 1),
      number('speed', 'How quickly the train travels.', 1, 0.3, 3, 0.1)
    ],
    usage: a => `import NextStop from '@/components/juice/next-stop';\n\n<NextStop${lines(a)}\n  current={step}\n  problem={hasErrors}\n  onSelect={setStep}\n  steps={[\n    { id: 'basket', label: 'Basket', note: '3 things' },\n    { id: 'address', label: 'Address' },\n    { id: 'payment', label: 'Payment' }\n  ]}\n/>`,
    Demo: Checkout
  }
];
