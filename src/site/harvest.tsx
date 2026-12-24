import { useEffect, useRef, useState } from 'react';
import AirMail from '@/components/juice/air-mail';
import Awning from '@/components/juice/awning';
import Clothesline from '@/components/juice/clothesline';
import HolePunch from '@/components/juice/hole-punch';
import JuiceBar from '@/components/juice/juice-bar';
import KiteTip from '@/components/juice/kite-tip';
import MarbleSwitch from '@/components/juice/marble-switch';
import NeedleDrop from '@/components/juice/needle-drop';
import NightShift from '@/components/juice/night-shift';
import PaperClock from '@/components/juice/paper-clock';
import Pinwheels from '@/components/juice/pinwheels';
import ReadAlong from '@/components/juice/read-along';
import RollCall from '@/components/juice/roll-call';
import ShearType from '@/components/juice/shear-type';
import WetPaper from '@/components/juice/wet-paper';
import { number, plain, toggle, type Entry, type Settings } from './entry';
import { CodeIcon, Copy, Eye, Moon, Phone } from './icons';
import { LANDS } from './pictures';
import { useCycle } from './text';
import { tune } from './tune';

type Demo = { settings: Settings; small?: boolean };
const lines = (attributes: string) => attributes.replaceAll(/ (\w)/g, '\n  $1');
const wait = (ms: number) => new Promise(done => setTimeout(done, ms));

const ROOMS = [
  { value: 'garden', label: 'Garden room', hint: '$140' },
  { value: 'harbor', label: 'Harbor view', hint: '$185' },
  { value: 'attic', label: 'Attic with a skylight', hint: '$120' },
  { value: 'corner', label: 'Corner suite', hint: 'Full', disabled: true },
  { value: 'boat', label: 'The old boathouse', hint: '$210' },
  { value: 'loft', label: 'Loft above the bakery', hint: '$165' }
];

function Rooms({ settings, small }: Demo) {
  const [room, setRoom] = useState('harbor');
  const [step] = useCycle(4, 1700);
  if (small) return <div className="demo-harvest-top"><div inert><Awning {...settings} label="Room" options={ROOMS.slice(0, 3)} value={['garden', 'garden', 'harbor', 'harbor'][step]} open={step % 2 === 1} /></div></div>;
  return (
    <div className="demo-harvest-top">
      <Awning {...settings} label="Room" options={ROOMS} value={room} onValueChange={setRoom} />
    </div>
  );
}

const WEEKS = [[42, 68, 31, 55, 23], [58, 49, 64, 37, 40], [71, 35, 46, 62, 52]];
const FRUIT = ['Orange', 'Guava', 'Mango', 'Lime', 'Plum'];

function Sales({ settings, small }: Demo) {
  const [week, setWeek] = useState(0);
  const [step] = useCycle(WEEKS.length, 3400);
  const items = FRUIT.slice(0, small ? 4 : 5).map((label, i) => ({ label, value: WEEKS[small ? step : week][i] }));
  return (
    <div className="demo-center">
      <div className="demo-glasses" data-small={small}>
        <JuiceBar {...settings} {...(small && { height: 120 })} items={items} />
        {!small && (
          <div className="segments labelled" role="group" aria-label="Week">
            {['Last week', 'This week', 'Next week'].map((label, i) => <button key={label} type="button" aria-pressed={week === i} onClick={() => setWeek(i)}>{label}</button>)}
          </div>
        )}
      </div>
    </div>
  );
}

const nextYear = new Date(new Date().getFullYear() + 1, 0, 1);

function Countdown({ settings, small }: Demo) {
  return (
    <div className="demo-center">
      <div className="demo-pads" data-small={small}>
        {!small && <p>Until {nextYear.getFullYear()}</p>}
        <PaperClock {...settings} to={nextYear} />
      </div>
    </div>
  );
}

function Letter({ settings, small }: Demo) {
  const [step] = useCycle(5, 1300);
  if (small) return <div className="demo-shrink"><div className="demo-mail" data-small inert><AirMail {...settings} onSubmit={() => {}} state={step < 2 ? 'writing' : 'sent'} labels={{ doneText: 'Look for our first letter soon.' }} /></div></div>;
  // Only pretends to sign up. The address never leaves the page.
  return <div className="demo-center"><div className="demo-mail"><AirMail {...settings} onSubmit={() => wait(1100)} /></div></div>;
}

function Record({ settings, small }: Demo) {
  const [src] = useState(tune);
  useEffect(() => () => URL.revokeObjectURL(src), [src]);
  if (small) return <div className="demo-shrink"><div className="demo-record" data-small inert><NeedleDrop {...settings} src={src} title="Slow Afternoon" artist="The Demo Band" autoPlay muted loop /></div></div>;
  return <div className="demo-center"><div className="demo-record"><NeedleDrop {...settings} src={src} title="Slow Afternoon" artist="The Demo Band" loop /></div></div>;
}

function Washing({ settings, small }: Demo) {
  return (
    <div className="demo-washing" data-small={small}>
      <Clothesline {...settings} {...(small && { gap: 24, sag: 14 })}>
        {LANDS.map((photo, i) => (
          <figure key={photo.alt} className="demo-print" style={{ '--tall': i % 3 === 1 ? 1.25 : 0.8 } as React.CSSProperties}>
            <img src={photo.src} alt={photo.alt} draggable={false} />
          </figure>
        ))}
      </Clothesline>
    </div>
  );
}

function Marbles({ settings, small }: Demo) {
  const [step] = useCycle(4, 1500);
  if (small) return <div className="demo-center" inert><MarbleSwitch {...settings} size={62} aria-label="Quiet hours" checked={step % 2 === 1} onCheckedChange={() => {}} /></div>;
  return (
    <div className="demo-center">
      <div className="demo-switches">
        {[['Quiet hours', true], ['Share my location', false], ['Update on Wi-Fi only', true]].map(([label, on]) => (
          <div key={label as string}><MarbleSwitch {...settings} label={label as string} defaultChecked={on as boolean} /></div>
        ))}
      </div>
    </div>
  );
}

const PACKING = [
  { id: 'passport', label: 'Passport', note: 'Top drawer' },
  { id: 'charger', label: 'Phone charger' },
  { id: 'plants', label: 'Water the plants', note: 'Before 9:00' },
  { id: 'keys', label: 'Leave a key with Noor' },
  { id: 'snacks', label: 'Snacks for the train' }
];

function Packing({ settings, small }: Demo) {
  const [step, setStep] = useCycle(5, 1200);
  const list = useRef<HTMLDivElement>(null);
  // Ticks the boxes itself in the small card, so the paper dots fall there too.
  useEffect(() => {
    if (small) list.current?.querySelectorAll('input')[step % 3]?.click();
  }, [small, step]);
  if (small) return <div className="demo-center"><div ref={list} className="demo-form" data-small inert><HolePunch {...settings} label="Before we go" items={PACKING.slice(0, 3).map(({ id, label }) => ({ id, label }))} /></div></div>;
  return <div className="demo-center" onClick={() => setStep(0)}><div className="demo-form"><HolePunch {...settings} label="Before we go" items={PACKING} defaultValue={['passport']} /></div></div>;
}

const TOOLS = [
  { label: 'Copy the link', icon: <Copy /> },
  { label: 'Preview as a visitor', icon: <Eye /> },
  { label: 'Send to your phone', icon: <Phone /> },
  { label: 'Dim the lights', icon: <Moon /> },
  { label: 'Get the code', icon: <CodeIcon /> }
];

function Kites({ settings, small }: Demo) {
  const [step] = useCycle(3, 1900);
  return (
    <div className="demo-center">
      <div className="demo-tools" inert={small}>
        {TOOLS.slice(0, small ? 3 : 5).map((tool, i) => (
          <KiteTip key={tool.label} {...settings} tip={tool.label} {...(small && { inline: true, open: step === i })}>
            <button type="button" className="button square" aria-label={tool.label}>{tool.icon}</button>
          </KiteTip>
        ))}
      </div>
    </div>
  );
}

const PAGES = ['Work', 'Studio', 'Journal', 'Contact'];

function Menu({ settings, small }: Demo) {
  const [step] = useCycle(4, 1100);
  return (
    <div className="demo-center">
      <nav className="demo-roll" aria-label="Example" inert={small} data-small={small}>
        {PAGES.slice(0, small ? 3 : 4).map((page, i) => (
          <a key={page} href="#top" onClick={event => event.preventDefault()}><RollCall {...settings} {...(small && { active: step === i })}>{page}</RollCall></a>
        ))}
      </nav>
    </div>
  );
}

const STORY = 'We started in a kitchen with one press, two crates of oranges and no plan. People came back the next morning, so we did too. Eleven years later the kitchen is bigger, the crates arrive by truck, and we still squeeze everything the day you drink it.';

function Story({ settings, small }: Demo) {
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (!small) return;
    const timer = setInterval(() => setAt(value => (value > 1.25 ? 0 : value + 0.02)), 90);
    return () => clearInterval(timer);
  }, [small]);
  if (small) return <div className="demo-center"><ReadAlong {...settings} edge={70} progress={Math.min(1, at)} className="demo-copy demo-aloud">We squeeze everything the day you drink it.</ReadAlong></div>;
  return (
    <div className="demo-scroll" tabIndex={0} role="region" aria-label="Scrolling example">
      <p className="tip">Scroll down</p>
      <ReadAlong {...settings} className="demo-copy">{STORY}</ReadAlong>
    </div>
  );
}

/** Restarts the entrance in small cards, which nobody brushes with a pointer. */
function Shear({ settings, small }: Demo) {
  const [step] = useCycle(1000, 3200);
  return <div className="demo-center"><ShearType key={small ? step : 0} {...settings} className="demo-title demo-tight">{small ? 'Squeeze' : 'Freshly squeezed'}</ShearType></div>;
}

export const HARVEST: Entry[] = [
  {
    slug: 'awning',
    category: 'components',
    name: 'Awning',
    about: 'A select menu that rolls out like the awning over a shop, with a striped edge that flaps as it lands.',
    tip: 'Open it, then use the arrow keys, or type the first letters of a room.',
    draws: 'HTML and SVG',
    idle: 'Sleeps when the edge hangs still',
    reduced: 'Opens and closes at once',
    props: [
      plain('label', 'string', 'required', 'What is being chosen.'),
      plain('options', '{ value, label, hint, icon, disabled }[]', 'required', 'The choices. Only value and label are needed.'),
      plain('value, defaultValue', 'string', "''", 'The chosen value.'),
      plain('onValueChange', '(value: string) => void', '', 'Called when a choice is made.'),
      plain('open, onOpenChange', 'boolean, (open) => void', '', 'Whether the menu is out, when you control it.'),
      plain('placeholder', 'string', "'Choose one'", 'Text while nothing is chosen.'),
      plain('name', 'string', '', 'Sends the value along with a form.'),
      plain('color', 'string', "'var(--primary)'", 'Color of every other stripe.'),
      number('height', 'Tallest the menu gets before it scrolls, in pixels.', 264, 120, 420, 4),
      number('stripe', 'Width of one stripe in pixels.', 26, 12, 60, 2),
      number('flap', 'How much the edge flaps.', 1, 0, 2, 0.1),
      toggle('disabled', 'Stops the menu from opening.', false)
    ],
    usage: a => `import Awning from '@/components/juice/awning';\n\n<Awning${lines(a)}\n  label="Room"\n  name="room"\n  options={[\n    { value: 'garden', label: 'Garden room', hint: '$140' },\n    { value: 'harbor', label: 'Harbor view', hint: '$185' }\n  ]}\n  onValueChange={setRoom}\n/>`,
    Demo: Rooms
  },
  {
    slug: 'juice-bar',
    category: 'components',
    name: 'Juice Bar',
    about: 'A bar chart served in glasses. New numbers are poured in, and the juice sloshes when you brush past.',
    tip: 'Switch weeks to pour, or sweep your pointer across the glasses.',
    draws: 'Canvas 2D',
    idle: 'Sleeps when the juice is still and fizz is 0',
    reduced: 'Fills the glasses at once',
    props: [
      plain('items', '{ label, value, color }[]', 'required', 'One glass for each item. Labels must differ.'),
      plain('max', 'number', 'just above the largest', 'The value of a full glass.'),
      plain('format', '(value: number) => string', "toLocaleString('en-US')", 'Turns a value into the text above its glass.'),
      plain('colors', 'string[]', 'six juices', 'Colors to go through when an item has none of its own.'),
      number('height', 'Height of the glasses in pixels.', 240, 90, 340, 5),
      number('slosh', 'How much the juice sloshes.', 1, 0, 2, 0.1),
      number('fizz', 'Amount of bubbles.', 0.5, 0, 1, 0.05),
      toggle('garnish', 'Puts a slice of orange on the fullest glass.', true)
    ],
    usage: a => `import JuiceBar from '@/components/juice/juice-bar';\n\n<JuiceBar${lines(a)}\n  items={[\n    { label: 'Orange', value: 42 },\n    { label: 'Guava', value: 68 },\n    { label: 'Mango', value: 31 }\n  ]}\n/>`,
    Demo: Sales
  },
  {
    slug: 'paper-clock',
    category: 'components',
    name: 'Paper Clock',
    about: 'A countdown on paper pads. Every time a number changes, its sheet tears off and flutters away.',
    tip: 'Raise the flutter and watch the seconds go.',
    draws: 'HTML',
    idle: 'Wakes once a second',
    reduced: 'Changes the numbers without tearing',
    props: [
      plain('to', 'string | number | Date', 'required', "The moment to count down to, such as '2027-03-01T09:00:00Z'."),
      plain('onDone', '() => void', '', 'Called once when the time is up.'),
      plain('units', "('days' | 'hours' | 'minutes' | 'seconds')[]", 'all four', 'Which pads to show. The first one takes in everything above it.'),
      plain('labels', '{ days, hours, minutes, seconds }', 'English', 'Words under the pads, for other languages.'),
      plain('color', 'string', "'var(--primary)'", 'Color of the binding.'),
      number('size', 'Width of one pad in pixels. Pads shrink when there is less room.', 148, 60, 190, 2),
      number('flutter', 'How wildly the torn sheets fly.', 1, 0, 2, 0.1),
      number('duration', 'Milliseconds a sheet takes to tear off and fall.', 950, 400, 2400, 50)
    ],
    usage: a => `import PaperClock from '@/components/juice/paper-clock';\n\n<PaperClock${a} to="2027-03-01T09:00:00Z" onDone={openTheDoors} />`,
    Demo: Countdown
  },
  {
    slug: 'air-mail',
    category: 'components',
    name: 'Air Mail',
    about: 'A newsletter form written on a letter. Sign up and it slides into its envelope, which folds shut and gets a seal.',
    tip: 'Type any address and send it. This demo only pretends, so nothing leaves the page.',
    draws: 'HTML and SVG',
    idle: 'Nothing runs between steps',
    reduced: 'Closes the envelope at once',
    props: [
      plain('onSubmit', '(email: string) => void | Promise', 'required', 'Send the address to your list. The envelope waits for the promise, and the letter comes back up if it fails.'),
      plain('labels', '{ title, text, send, done, failed, … }', 'English', 'Every word it uses. Leave out the ones that are fine.'),
      plain('paper', 'string', "'#f3e9d7'", 'Color of the envelope. The letter is a lighter shade of it.'),
      plain('ink', 'string', "'#231a14'", 'Color of the writing on the letter.'),
      plain('stripe', 'string', "'#2f6fd0'", 'Color of the second stripe. The first one is your primary color.'),
      number('speed', 'How fast the envelope closes.', 1, 0.3, 2, 0.1)
    ],
    usage: a => `import AirMail from '@/components/juice/air-mail';\n\n<AirMail${lines(a)}\n  labels={{ title: 'Letters, not noise', send: 'Sign up' }}\n  onSubmit={async email => {\n    const reply = await fetch('/api/newsletter', { method: 'POST', body: JSON.stringify({ email }) });\n    if (!reply.ok) throw new Error('Not signed up');\n  }}\n/>`,
    Demo: Letter
  },
  {
    slug: 'needle-drop',
    category: 'components',
    name: 'Needle Drop',
    about: 'An audio player with a record on it. Pick up the arm and put the needle down where you want to listen.',
    tip: 'Press play, then drag the arm. Set it down beside the record to stop.',
    draws: 'SVG',
    idle: 'Sleeps when the record stands still',
    reduced: 'Plays without turning the record',
    props: [
      plain('src', 'string', 'required', 'Address of the audio file.'),
      plain('title, artist', 'string', '', 'What is playing. title is required.'),
      plain('cover', 'string', '', 'Square picture for the label of the record.'),
      plain('autoPlay, muted, loop', 'boolean', 'false', 'The same as on an audio element.'),
      plain('onEnded', '() => void', '', 'Called at the end of the track.'),
      plain('vinyl', 'string', "'#17161a'", 'Color of the record.'),
      plain('labels', '{ play, pause, seek }', 'English', 'Button names, for other languages.'),
      number('rpm', 'Turns of the record each minute.', 33, 8, 78, 1, 'Turns a minute'),
      number('motor', 'Seconds the motor takes to get up to speed. The pitch follows it.', 0.7, 0.1, 3, 0.1)
    ],
    usage: a => `import NeedleDrop from '@/components/juice/needle-drop';\n\n<NeedleDrop${lines(a)}\n  src="/episodes/12.mp3"\n  title="Slow Afternoon"\n  artist="The Demo Band"\n  cover="/covers/12.jpg"\n/>`,
    Demo: Record
  },
  {
    slug: 'clothesline',
    category: 'components',
    name: 'Clothesline',
    about: 'A moving row of photos or cards, pegged to a line. Stop it, and everything swings on.',
    tip: 'Point at the line to stop it, or grab it and pull.',
    draws: 'HTML and SVG',
    idle: 'Sleeps when the line stands still',
    reduced: 'Holds the line still',
    props: [
      plain('children', 'ReactNode', 'required', 'What hangs on the line: photos, cards or links. The pegs cover the top few pixels, so give logos some space above.'),
      number('speed', 'Pixels the line moves each second. Negative values run the other way.', 46, -200, 200, 2),
      number('gap', 'Space between two things, in pixels.', 40, 0, 120, 2),
      number('sag', 'How far the line hangs down in the middle, in pixels.', 30, 0, 90, 2),
      number('swing', 'How freely things swing.', 1, 0, 2, 0.1),
      toggle('pause', 'Stops the line while someone points at it or tabs into it.', true),
      plain('peg', 'string', "'#d9a566'", 'Color of the pegs.')
    ],
    usage: a => `import Clothesline from '@/components/juice/clothesline';\n\n<Clothesline${a}>\n  <img src="/photos/north.jpg" alt="Hills in the north" height={200} />\n  <img src="/photos/harbor.jpg" alt="The harbor at dawn" height={200} />\n  <img src="/photos/fern.jpg" alt="Ferns after rain" height={200} />\n</Clothesline>`,
    Demo: Washing
  },
  {
    slug: 'marble-switch',
    category: 'micro',
    name: 'Marble Switch',
    about: 'A switch that tips like a seesaw, so the glass marble inside rolls to the other end.',
    tip: 'Flip it again while the marble is still rolling.',
    draws: 'HTML and SVG',
    idle: 'Sleeps when the marble comes to rest',
    reduced: 'Moves the marble at once',
    props: [
      plain('label', 'string', '', 'Text next to the switch. Use aria-label when there is no room for it.'),
      plain('checked, defaultChecked', 'boolean', 'false', 'Whether it is on.'),
      plain('onCheckedChange', '(checked: boolean) => void', '', 'Called when it is switched.'),
      plain('name', 'string', '', 'Sends the switch along with a form.'),
      plain('color', 'string', "'var(--primary)'", 'Color of the track when it is on.'),
      number('size', 'Height of the switch in pixels.', 34, 18, 72, 2),
      number('tilt', 'How far the track tips, in degrees. Steeper is faster.', 13, 4, 30, 1),
      number('bounce', 'How much the marble bounces off the ends.', 0.42, 0, 0.9, 0.02)
    ],
    usage: a => `import MarbleSwitch from '@/components/juice/marble-switch';\n\n<MarbleSwitch${a} label="Quiet hours" name="quiet" defaultChecked />`,
    Demo: Marbles
  },
  {
    slug: 'hole-punch',
    category: 'micro',
    name: 'Hole Punch',
    about: 'A checklist on a punch card. Ticking an item punches a real hole, and the paper dot falls out.',
    tip: 'Tick a few, then untick one to put its dot back.',
    draws: 'HTML',
    idle: 'Nothing runs between punches',
    reduced: 'Punches without the falling dot',
    props: [
      plain('items', '{ id, label, note, disabled }[]', 'required', 'The list. Only id and label are needed.'),
      plain('label', 'string', 'required', 'Title above the list.'),
      plain('value, defaultValue', 'string[]', '[]', 'Ids of the punched items.'),
      plain('onValueChange', '(value: string[]) => void', '', 'Called with the punched ids after each change.'),
      plain('name', 'string', '', 'Sends the punched ids along with a form.'),
      number('hole', 'Diameter of a hole in pixels.', 22, 12, 34, 1),
      number('fall', 'How far the paper dots fall, in pixels.', 150, 20, 400, 10),
      toggle('dim', 'Dims the text of punched items.', true)
    ],
    usage: a => `import HolePunch from '@/components/juice/hole-punch';\n\n<HolePunch${lines(a)}\n  label="Before we go"\n  items={[\n    { id: 'passport', label: 'Passport', note: 'Top drawer' },\n    { id: 'plants', label: 'Water the plants' }\n  ]}\n  onValueChange={save}\n/>`,
    Demo: Packing
  },
  {
    slug: 'kite-tip',
    category: 'micro',
    name: 'Kite Tip',
    about: 'A tooltip that goes up like a kite. It hangs on a string, leans into your pointer and sways in the wind.',
    tip: 'Point at a button and move from side to side, or reach it with Tab.',
    draws: 'HTML and SVG',
    idle: 'Nothing runs while it is down',
    reduced: 'Shows the tip without the flight',
    props: [
      plain('tip', 'ReactNode', 'required', 'What the tooltip says. Keep it short.'),
      plain('children', 'ReactElement', 'required', 'One element that can take focus, such as a button or a link.'),
      number('string', 'Length of the string in pixels.', 46, 14, 110, 2),
      number('wind', 'How much the wind plays with it.', 1, 0, 2, 0.1),
      number('follow', 'How far it follows the pointer sideways.', 0.5, 0, 1, 0.05),
      number('delay', 'Milliseconds to wait before it goes up.', 90, 0, 800, 10),
      plain('open', 'boolean', '', 'Holds it up or down, when you control it.'),
      plain('inline', 'boolean', 'false', 'Stays inside its parent. Otherwise it flies above the whole page and is never cut off.')
    ],
    usage: a => `import KiteTip from '@/components/juice/kite-tip';\n\n<KiteTip${a} tip="Copy the link">\n  <button aria-label="Copy the link"><LinkIcon /></button>\n</KiteTip>`,
    Demo: Kites
  },
  {
    slug: 'shear-type',
    category: 'text',
    name: 'Shear Type',
    about: 'A headline cut into strips that slide into line. Brush across it and it shears like a deck of cards.',
    tip: 'Sweep your pointer through the letters, fast and slow.',
    draws: 'HTML',
    idle: 'Sleeps when the strips line up',
    reduced: 'Shows the finished headline',
    props: [
      plain('children', 'string', 'required', 'The text. It stays real text, so it can be selected and read aloud.'),
      number('slices', 'How many strips the text is cut into.', 9, 2, 24, 1),
      number('push', 'How far the pointer drags the strips along. 0 ignores it.', 1, 0, 2, 0.1),
      number('cling', 'How much each strip pulls on the ones next to it.', 0.5, 0, 1, 0.05),
      number('spring', 'How springy the strips are.', 0.55, 0, 1, 0.05),
      toggle('enter', 'Slides the strips into place the first time they are seen.', true),
      plain('tint', 'string', "'var(--primary)'", 'Color of the strips while they are out of place.')
    ],
    usage: a => `import ShearType from '@/components/juice/shear-type';\n\n<h1>\n  <ShearType${a}>Freshly squeezed</ShearType>\n</h1>`,
    Demo: Shear
  },
  {
    slug: 'roll-call',
    category: 'text',
    name: 'Roll Call',
    about: 'Link text whose letters roll over one by one, starting where your pointer came in.',
    tip: 'Come in from the left, the right, above and below. Tab works too.',
    draws: 'HTML and CSS',
    idle: 'Nothing runs between rolls',
    reduced: 'Changes color without rolling',
    props: [
      plain('children', 'string', 'required', 'The text of the link or button.'),
      number('stagger', 'Milliseconds between one letter and the next.', 24, 0, 100, 2),
      number('duration', 'Milliseconds one letter takes to roll over.', 460, 120, 1200, 20),
      number('overshoot', 'How far letters roll past their place.', 0.35, 0, 1, 0.05),
      plain('color', 'string', "'var(--primary)'", 'Color of the letters that roll in.'),
      plain('active', 'boolean', '', 'Holds the letters rolled over, when you control it.')
    ],
    usage: a => `import RollCall from '@/components/juice/roll-call';\n\n<a href="/work">\n  <RollCall${a}>Work</RollCall>\n</a>`,
    Demo: Menu
  },
  {
    slug: 'read-along',
    category: 'text',
    name: 'Read Along',
    about: 'A paragraph that inks itself in, line after line, as people scroll to it.',
    tip: 'Scroll inside the preview, slowly and then quickly.',
    draws: 'HTML and CSS',
    idle: 'Sleeps when nobody scrolls',
    reduced: 'Follows the scroll without trailing',
    props: [
      plain('children', 'string', 'required', 'The text of the paragraph.'),
      plain('progress', 'number', 'the scroll position', 'How far the ink has run, from 0 to 1, when you control it.'),
      number('start', 'Where on the screen the first line starts to fill. 1 is the bottom.', 0.85, 0.5, 1, 0.05),
      number('end', 'Where on the screen the last line is full. 0 is the top.', 0.45, 0, 0.8, 0.05),
      number('edge', 'Length of the warm edge in front of the ink, in pixels.', 130, 10, 400, 10),
      number('ghost', 'How visible the text is before the ink gets there.', 0.2, 0, 0.6, 0.02),
      number('pace', 'How closely the ink follows. Lower values trail behind.', 0.6, 0, 1, 0.05),
      plain('hot', 'string', "'var(--primary)'", 'Color of the edge.')
    ],
    usage: a => `import ReadAlong from '@/components/juice/read-along';\n\n<ReadAlong${a} className="text-4xl">\n  We started in a kitchen with one press and no plan.\n</ReadAlong>`,
    Demo: Story
  },
  {
    slug: 'pinwheels',
    category: 'backgrounds',
    name: 'Pinwheels',
    about: 'A field of paper pinwheels. Gusts run across it, and every wheel you pass picks up speed and color.',
    tip: 'Sweep your pointer across the field. The faster you go, the harder it blows.',
    draws: 'Canvas 2D',
    idle: 'Stops when off screen',
    reduced: 'Draws one still frame',
    props: [
      number('size', 'Space for one pinwheel in pixels.', 58, 26, 140, 2),
      number('breeze', 'Strength of the gusts that cross the field. 0 is a still day.', 0.5, 0, 1, 0.05),
      number('reach', 'How far your pointer’s wind reaches, in pixels.', 130, 0, 320, 10),
      number('glide', 'How long the wheels keep turning.', 0.55, 0, 1, 0.05),
      plain('paper', 'string', 'a tint of the background', 'Color of the paper at rest.'),
      plain('fold', 'string', 'a darker tint', 'Color of the folded side at rest.'),
      plain('accent', 'string', "'var(--primary)'", 'Color of the wheels while they spin.')
    ],
    usage: a => `import Pinwheels from '@/components/juice/pinwheels';\n\n<Pinwheels${a} style={{ height: 520 }}>\n  <h1>Your headline</h1>\n</Pinwheels>`,
    Demo: ({ settings, small }) => <Pinwheels {...settings} {...(small && { size: 44 })} className="demo-fill" />
  },
  {
    slug: 'wet-paper',
    category: 'backgrounds',
    name: 'Wet Paper',
    about: 'Watercolor that blooms on wet paper, dries with a dark edge and makes room for the next drop.',
    tip: 'Drag your pointer through the wash, then try it in light mode.',
    draws: 'WebGL 2',
    idle: 'Stops when off screen',
    reduced: 'Draws one still frame',
    props: [
      number('speed', 'How fast drops land, spread and dry.', 1, 0, 4, 0.1),
      number('scale', 'Size of the sheet. Larger values fit more drops.', 1, 0.5, 2.5, 0.05),
      number('intensity', 'How much pigment is in the water.', 1, 0.2, 2, 0.05),
      toggle('interactive', 'Lets the pointer drag the wash along.', true),
      toggle('paused', 'Stops the paint where it is.', false),
      plain('tint', 'string', "'var(--primary)'", 'The first pigment. The others are mixed from it.')
    ],
    usage: a => `import WetPaper from '@/components/juice/wet-paper';\n\n<WetPaper${a} style={{ height: 520 }}>\n  <h1>Your headline</h1>\n</WetPaper>`,
    Demo: ({ settings }) => <WetPaper {...settings} className="demo-fill" />
  },
  {
    slug: 'night-shift',
    category: 'backgrounds',
    name: 'Night Shift',
    about: 'A skyline for the bottom of a section, where people keep switching their lights on and off.',
    tip: 'Pass your pointer over the buildings to wake people up. A train comes by now and then.',
    draws: 'Canvas 2D',
    idle: 'Stops when off screen',
    reduced: 'Draws one still frame',
    props: [
      number('rise', 'Height of the tallest buildings, as a share of the section.', 0.62, 0.2, 1, 0.02),
      number('awake', 'Share of the windows that are lit.', 0.3, 0, 1, 0.02),
      number('bustle', 'How often lights go on and off.', 1, 0, 6, 0.2),
      number('reach', 'How far your pointer switches lights on, in pixels.', 90, 0, 260, 10),
      number('seed', 'Another number builds another city.', 4, 1, 60, 1, 'City'),
      toggle('train', 'Sends a train across the city now and then.', true),
      plain('light', 'string', "'#ffc870'", 'Color of the windows.'),
      plain('glow', 'string', "'var(--primary)'", 'Color of the glow behind the buildings.')
    ],
    usage: a => `import NightShift from '@/components/juice/night-shift';\n\n<NightShift${a} style={{ height: 560 }}>\n  <h1>Open all night</h1>\n</NightShift>`,
    Demo: ({ settings }) => <NightShift {...settings} className="demo-fill" />
  }
];
