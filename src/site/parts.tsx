import { useState, type PointerEvent, type ReactNode } from 'react';
import FollowSpot from '@/components/juice/follow-spot';
import LiftList from '@/components/juice/lift-list';
import LouverCompare from '@/components/juice/louver-compare';
import PatchBay from '@/components/juice/patch-bay';
import ScratchFoil from '@/components/juice/scratch-foil';
import { CopyButton } from './code';
import { EVERYDAY } from './everyday';
import { FIXTURES } from './fixtures';
import { number, plain, toggle, type Entry, type Settings } from './entry';
import { DAY, NIGHT } from './pictures';
import { useCycle } from './text';

/** Moves with the pointer. For demos only. */
function Drag({ children, className, jack }: { children: ReactNode; className: string; jack: string }) {
  const drag = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const { style, dataset } = event.currentTarget;
    dataset.x = String(Number(dataset.x ?? 0) + event.movementX);
    dataset.y = String(Number(dataset.y ?? 0) + event.movementY);
    style.translate = `${dataset.x}px ${dataset.y}px`;
  };
  return <div data-jack={jack} className={className} onPointerDown={e => e.currentTarget.setPointerCapture(e.pointerId)} onPointerMove={drag}>{children}</div>;
}

const LINKS = [['orders', 'app'], ['forms', 'app'], ['calendar', 'app'], ['app', 'inbox'], ['app', 'reports']] as const;

const TRACKS = [
  { id: 'a', title: 'Kitchen light', note: '3:12' },
  { id: 'b', title: 'Last train north', note: '4:05' },
  { id: 'c', title: 'Paper boats', note: '2:48' },
  { id: 'd', title: 'Salt on the window', note: '3:37' },
  { id: 'e', title: 'Nobody at the pier', note: '5:20' }
];

function Tracks({ settings, small }: { settings: Settings; small?: boolean }) {
  const [tracks, setTracks] = useState(small ? TRACKS.slice(0, 3) : TRACKS);
  return (
    <LiftList {...settings} items={tracks} onItemsChange={setTracks} getKey={t => t.id} getLabel={t => t.title} className="demo-list">
      {track => <div className="demo-track"><strong>{track.title}</strong><span>{track.note}</span></div>}
    </LiftList>
  );
}

const TOUR = [
  { target: '[data-tour=search]', title: 'Find anything', body: 'Search covers orders, people and notes at once.' },
  { target: '[data-tour=sales]', title: "Today's sales", body: 'Updates as each order comes in.' },
  { target: '[data-tour=new]', title: 'Start here', body: 'Create your first order. It takes about a minute.' }
];

function Tour({ settings, small }: { settings: Settings; small?: boolean }) {
  const [step] = useCycle(TOUR.length, 2600);
  const [open, setOpen] = useState(true);
  return (
    <FollowSpot {...settings} steps={small ? TOUR.map(s => ({ ...s, body: undefined })) : TOUR} open={open} onOpenChange={setOpen} {...(small && { step })} className="demo-fill">
      <div className="demo-app" data-small={small}>
        <div className="demo-app-bar">
          <span data-tour="search" className="demo-app-search">Search</span>
          <button type="button" data-tour="new" className="button primary">New order</button>
        </div>
        <div className="demo-app-cards">
          <div data-tour="sales"><span>Sales today</span><strong>$1,284</strong></div>
          <div><span>Open orders</span><strong>17</strong></div>
          {!small && <div><span>Returns</span><strong>2</strong></div>}
        </div>
        {!small && <button type="button" className="button demo-app-tour" onClick={() => setOpen(true)}>Show me around</button>}
      </div>
    </FollowSpot>
  );
}

export const PARTS: Entry[] = [
  {
    slug: 'follow-spot',
    category: 'components',
    name: 'Follow Spot',
    about: 'A product tour with a stage light that stretches as it swings to the next part.',
    tip: 'Press Next, or use the arrow keys. Escape ends the tour.',
    draws: 'HTML',
    idle: 'Sleeps when the light lands',
    reduced: 'Jumps from step to step',
    props: [
      plain('steps', '{ target, title, body }[]', 'required', 'Where to shine. target is a CSS selector for something inside.'),
      plain('open, defaultOpen', 'boolean', 'false', 'Whether the tour is running.'),
      plain('onOpenChange', '(open: boolean) => void', '', 'Called when the tour ends.'),
      plain('step, onStepChange', 'number, (step) => void', '', 'Current step from 0, when you control it.'),
      plain('labels', '{ next, back, done, close }', 'English', 'Button names, for other languages.'),
      number('padding', 'Space around the target, in pixels.', 10, 0, 40, 1),
      number('dim', 'How dark everything else gets.', 0.72, 0, 1, 0.02),
      number('stretch', 'How much the spot stretches as it travels.', 0.6, 0, 1, 0.05)
    ],
    usage: a => `import FollowSpot from '@/components/juice/follow-spot';\n\n<FollowSpot\n  open={touring}\n  onOpenChange={setTouring}${a.replaceAll(/ (\w)/g, '\n  $1')}\n  steps={[\n    { target: '#search', title: 'Find anything', body: 'Search covers it all.' },\n    { target: '#new', title: 'Start here' }\n  ]}\n>\n  <App />\n</FollowSpot>`,
    Demo: ({ settings, small }) => <Tour settings={settings} small={small} />
  },
  ...EVERYDAY,
  ...FIXTURES,
  {
    slug: 'lift-list',
    category: 'components',
    name: 'Lift List',
    about: 'A list you reorder by hand. The row you lift leans as it moves and the rest spring aside.',
    tip: 'Drag a row. Or focus its handle and press the arrow keys.',
    draws: 'HTML',
    idle: 'Sleeps when every row has settled',
    reduced: 'Moves rows without the springs',
    props: [
      plain('items', 'T[]', 'required', 'What to list, in order.'),
      plain('onItemsChange', '(items: T[]) => void', 'required', 'Called with the new order.'),
      plain('getKey', '(item: T) => string', 'required', 'A steady, unique key for each item.'),
      plain('getLabel', '(item: T) => string', 'required', 'Name of an item for screen readers.'),
      plain('children', '(item: T, index) => ReactNode', 'required', 'Draws one row.'),
      number('gap', 'Space between the rows in pixels.', 8, 0, 32, 1),
      number('lift', 'How much a lifted row grows.', 0.03, 0, 0.15, 0.01),
      number('tilt', 'How much a lifted row leans as it moves.', 1, 0, 3, 0.1),
      number('spring', 'Stiffness of the springs. Lower values feel looser.', 420, 80, 1200, 20)
    ],
    usage: a => `import LiftList from '@/components/juice/lift-list';\n\nconst [tracks, setTracks] = useState(playlist);\n\n<LiftList\n  items={tracks}\n  onItemsChange={setTracks}\n  getKey={track => track.id}\n  getLabel={track => track.title}${a.replaceAll(/ (\w)/g, '\n  $1')}\n>\n  {track => <strong>{track.title}</strong>}\n</LiftList>`,
    Demo: ({ settings, small }) => <div className="demo-center"><Tracks settings={settings} small={small} /></div>
  },
  {
    slug: 'louver-compare',
    category: 'components',
    name: 'Louver Compare',
    about: 'Before and after on the two sides of a blind. Drag across and the slats turn over.',
    tip: 'Drag across the picture, or focus it and use the arrow keys.',
    draws: 'HTML and CSS 3D',
    idle: 'Sleeps when the slats are still',
    reduced: 'Turns the slats without the spring',
    props: [
      plain('before, after', '{ src, alt }', 'required', 'The two pictures. The first one sets the size.'),
      plain('label', 'string', 'required', 'Name read out by screen readers.'),
      plain('value', 'number', '', 'How much of the second picture shows, from 0 to 100, when you control it.'),
      plain('defaultValue', 'number', '50', "Starting amount, when you don't."),
      plain('onValueChange', '(value: number) => void', '', 'Called whenever the amount changes.'),
      number('slats', 'Number of slats.', 16, 3, 40, 1),
      number('spread', 'How many slats turn at the same time.', 7, 1, 16, 0.5),
      toggle('follow', 'Follows the pointer without pressing.', false, 'Follow pointer')
    ],
    usage: a => `import LouverCompare from '@/components/juice/louver-compare';\n\n<LouverCompare\n  label="Day or night"\n  before={{ src: '/day.jpg', alt: 'The cottage by day' }}\n  after={{ src: '/night.jpg', alt: 'The cottage at night' }}${a.replaceAll(/ (\w)/g, '\n  $1')}\n/>`,
    Demo: ({ settings, small }) => <div className="demo-center"><LouverCompare {...settings} {...(small && { slats: 11, follow: true })} label="Day or night" before={DAY} after={NIGHT} className="demo-picture" /></div>
  },
  {
    slug: 'patch-bay',
    category: 'components',
    name: 'Patch Bay',
    about: 'Connects your cards with real cables that sag, swing and carry pulses.',
    tip: 'Drag a card, or push a cable with your pointer.',
    draws: 'Canvas 2D',
    idle: 'Stops when off screen',
    reduced: 'Hangs the cables still',
    props: [
      plain('links', '[from, to][]', 'required', 'Which jacks to connect.'),
      plain('data-jack', 'attribute', '', 'Names an element inside, so a cable can plug into it.'),
      number('slack', 'How far each cable hangs. 0 pulls it nearly straight.', 0.5, 0, 2, 0.05),
      number('thickness', 'Thickness of the cables in pixels.', 5, 2, 12, 0.5),
      number('speed', 'Speed of the pulses in pixels per second.', 190, 20, 600, 10),
      toggle('pulse', 'Sends pulses along the cables.', true),
      toggle('pluck', 'Lets the pointer push the cables around.', true),
      plain('color', 'string', "'var(--muted-foreground)'", 'Color of the cables.'),
      plain('accent', 'string', "'var(--primary)'", 'Color of the plugs and pulses.')
    ],
    usage: a => `import PatchBay from '@/components/juice/patch-bay';\n\n<PatchBay links={[['orders', 'app'], ['app', 'inbox']]}${a}>\n  <div data-jack="orders">Orders</div>\n  <div data-jack="app">Your app</div>\n  <div data-jack="inbox">Inbox</div>\n</PatchBay>`,
    Demo: ({ settings, small }) => (
      <PatchBay {...settings} {...(small && { thickness: 4 })} links={small ? LINKS.filter((_, i) => i % 2 === 0 || i === 3) : LINKS} className="demo-fill">
        <div className="demo-bay" data-small={small}>
          <div>
            <Drag jack="orders" className="demo-jack">Orders</Drag>
            {!small && <Drag jack="forms" className="demo-jack">Forms</Drag>}
            <Drag jack="calendar" className="demo-jack">Calendar</Drag>
          </div>
          <div><Drag jack="app" className="demo-jack demo-hub">Your app</Drag></div>
          <div>
            <Drag jack="inbox" className="demo-jack">Inbox</Drag>
            <Drag jack="reports" className="demo-jack">Reports</Drag>
          </div>
        </div>
      </PatchBay>
    )
  },
  {
    slug: 'scratch-foil',
    category: 'components',
    name: 'Scratch Foil',
    about: 'A foil panel people scratch off to find a code, a prize or a date.',
    tip: 'Press and scratch. Tab to it for a button that reveals without scratching.',
    draws: 'Canvas 2D',
    idle: 'Stops when off screen or revealed',
    reduced: 'Holds the shine still and drops the shavings',
    props: [
      plain('children', 'ReactNode', 'required', "What's underneath."),
      plain('label', 'string', "'Scratch here'", 'Words printed on the foil.'),
      plain('onReveal', '() => void', '', 'Called once, when enough foil is gone.'),
      plain('revealed', 'boolean', '', 'Shows the prize without scratching, when you control it.'),
      number('brush', 'Width of the scratch in pixels.', 38, 10, 100, 2),
      number('finish', 'Share of the foil to scratch before the rest falls away.', 0.55, 0.1, 1, 0.05),
      toggle('shavings', 'Shavings that fall as you scratch.', true),
      plain('color', 'string', "'var(--primary)'", 'Foil color.')
    ],
    usage: a => `import ScratchFoil from '@/components/juice/scratch-foil';\n\n<ScratchFoil onReveal={() => claim(code)}${a}>\n  <p>{code}</p>\n</ScratchFoil>`,
    Demo: ({ settings, small }) => (
      <div className="demo-center">
        <div className="demo-ticket" data-small={small}>
          {!small && <><h3>Thanks for your order</h3><p>There's a little something under here.</p></>}
          <ScratchFoil {...settings}>
            <div className="demo-prize"><strong>25% off</strong>{small ? <span>Code LUCKY25</span> : <CopyButton text="LUCKY25" label="Copy LUCKY25" />}</div>
          </ScratchFoil>
        </div>
      </div>
    )
  }
];
