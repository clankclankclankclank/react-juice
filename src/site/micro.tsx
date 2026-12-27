import { useEffect, useState } from 'react';
import CarbonCopy from '@/components/juice/carbon-copy';
import Huddle from '@/components/juice/huddle';
import LockPins from '@/components/juice/lock-pins';
import PullCord from '@/components/juice/pull-cord';
import SandTimer from '@/components/juice/sand-timer';
import { number, plain, toggle, type Entry, type Settings } from './entry';

const PEOPLE = ['Amara', 'Ben', 'Chidi', 'Daniela', 'Emre', 'Freya', 'Goran', 'Hana', 'Ines', 'Jun', 'Kofi', 'Leila', 'Mateo', 'Noor'].map(name => ({ name }));

function Lamp({ settings, small }: { settings: Settings; small?: boolean }) {
  const [on, setOn] = useState(true);
  return (
    <div className="demo-lamp" data-on={on} data-small={small}>
      <svg aria-hidden viewBox="0 0 240 110"><path d="M118 0h4v30h-4z" fill="var(--muted-foreground)" /><path d="M78 30h84l54 72H24z" fill="var(--muted)" /><path className="demo-lamp-rim" d="M24 98h192v6H24z" /></svg>
      <PullCord {...settings} {...(small && { length: 60 })} label="Lamp" on={on} onChange={setOn} />
    </div>
  );
}

function Password({ settings, small }: { settings: Settings; small?: boolean }) {
  const [value, setValue] = useState(small ? 'Tidewater' : 'Tide');
  // Types a password by itself in the small card, so there is something to see.
  useEffect(() => {
    if (!small) return;
    const words = 'Tidewater-88 ok';
    let at = 0;
    const timer = setInterval(() => {
      at = (at + 1) % (words.length + 10);
      setValue(words.slice(0, at));
    }, 240);
    return () => clearInterval(timer);
  }, [small]);
  return (
    <div className={small ? 'demo-shrink' : 'demo-center'}>
      <div className="demo-lock" data-small={small}><form className="demo-form" onSubmit={event => event.preventDefault()}>
        <LockPins {...settings} label="New password" value={value} onValueChange={setValue} />
      </form></div>
    </div>
  );
}

function Timers({ settings, small }: { settings: Settings; small?: boolean }) {
  const [part, setPart] = useState(0.35);
  if (small) return <div className="demo-center"><SandTimer {...settings} size={148} /></div>;
  return (
    <div className="demo-center">
      <div className="demo-timers">
        <SandTimer {...settings} />
        <div>
          <SandTimer size={96} label="Upload" progress={part} />
          <label>Upload progress<input type="range" min={0} max={1} step={0.01} value={part} onChange={e => setPart(e.target.valueAsNumber)} /></label>
        </div>
      </div>
    </div>
  );
}

const lines = (a: string) => a.replaceAll(/ (\w)/g, '\n  $1');

export const MICRO: Entry[] = [
  {
    slug: 'pull-cord',
    category: 'micro',
    name: 'Pull Cord',
    about: 'A light switch on a beaded cord. Pull it down until it clicks.',
    tip: 'Pull the cord and let go, or give it a sideways swing.',
    draws: 'HTML and SVG',
    idle: 'Sleeps when the cord hangs still',
    reduced: 'Switches without the swing',
    props: [
      plain('label', 'string', 'required', 'Name read out by screen readers.'),
      plain('on', 'boolean', '', 'Whether it is on, when you control it.'),
      plain('defaultOn', 'boolean', 'false', "Starting state, when you don't."),
      plain('onChange', '(on: boolean) => void', '', 'Called each time it clicks.'),
      number('length', 'Length of the cord in pixels.', 110, 30, 260, 5),
      number('pull', 'How far to pull before it clicks, in pixels.', 26, 8, 50, 1),
      number('swing', 'How long the cord keeps swinging.', 1, 0.2, 4, 0.1),
      toggle('disabled', 'Stops the cord from being pulled.', false)
    ],
    usage: a => `import PullCord from '@/components/juice/pull-cord';\n\n<PullCord\n  label="Dark mode"\n  on={dark}\n  onChange={setDark}${lines(a)}\n/>`,
    Demo: ({ settings, small }) => <Lamp settings={settings} small={small} />
  },
  {
    slug: 'carbon-copy',
    category: 'micro',
    name: 'Carbon Copy',
    about: 'A copy button that slides out a carbon copy of what it copied.',
    tip: 'Press it a few times. Each sheet lands a little differently.',
    draws: 'HTML',
    idle: 'Nothing runs between copies',
    reduced: 'Changes the label only',
    props: [
      plain('text', 'string', 'required', 'The text to copy.'),
      plain('children', 'ReactNode', "'Copy'", 'Button label.'),
      plain('copied', 'string', "'Copied'", 'Shown after copying.'),
      plain('failed', 'string', "\"Couldn't copy\"", 'Shown when the browser refuses.'),
      plain('onCopied', '(text: string) => void', '', 'Called after the text is on the clipboard.'),
      number('hold', 'How long the sheet stays up, in milliseconds.', 1100, 200, 4000, 100),
      number('rise', 'How far the sheet slides out.', 1, 0.5, 2, 0.05),
      number('tilt', 'How crooked the sheet lands, in degrees.', 4, 0, 16, 0.5)
    ],
    usage: a => `import CarbonCopy from '@/components/juice/carbon-copy';\n\n<CarbonCopy text="hello@example.com"${a}>Copy email</CarbonCopy>`,
    Demo: ({ settings, small }) => (
      <div className="demo-center">
        <div className="demo-row">
          <CarbonCopy {...settings} text="hello@example.com">Copy email</CarbonCopy>
          {!small && <CarbonCopy {...settings} text="npm create vite@latest">Copy command</CarbonCopy>}
        </div>
      </div>
    )
  },
  {
    slug: 'lock-pins',
    category: 'micro',
    name: 'Lock Pins',
    about: 'A password field where each rule lifts a pin, and the last one snaps the lock shut.',
    tip: 'Type a password. The first pin climbs with every letter.',
    draws: 'HTML and SVG',
    idle: 'Nothing runs between key presses',
    reduced: 'Moves the pins without the jolt',
    props: [
      plain('label', 'string', 'required', 'Label above the field.'),
      plain('value, defaultValue', 'string', "''", 'The password.'),
      plain('onValueChange', '(value: string) => void', '', 'Called on every key press.'),
      plain('onLockedChange', '(locked: boolean) => void', '', 'Called when every rule is met, or stops being met.'),
      plain('rules', '{ label, test }[]', '4 common rules', 'One pin for each. test returns true, false, or 0 to 1 for part of the way.'),
      plain('...input props', '', '', 'Anything else goes to the input, such as name and required.'),
      number('pins', 'Height of the pins in pixels.', 40, 14, 120, 2),
      number('bounce', 'How much the pins bounce.', 0.6, 0, 1, 0.05),
      toggle('disabled', 'Turns the field off.', false)
    ],
    usage: a => `import LockPins from '@/components/juice/lock-pins';\n\n<LockPins\n  label="New password"\n  name="password"\n  onLockedChange={setReady}${lines(a)}\n/>`,
    Demo: Password
  },
  {
    slug: 'huddle',
    category: 'micro',
    name: 'Huddle',
    about: 'An avatar group that acts like a crowd. Point at someone and the rest shuffle round.',
    tip: 'Move through the crowd, or tab from person to person.',
    draws: 'HTML',
    idle: 'Sleeps when everyone has settled',
    reduced: 'Rearranges at once',
    props: [
      plain('people', '{ name, src }[]', 'required', 'Who is here. Without src, a pixel portrait is made from the name.'),
      plain('label', 'string', 'required', 'Name of the group for screen readers.'),
      plain('onSelect', '(person) => void', '', 'Called when someone is pressed.'),
      number('size', 'Size of each avatar in pixels. It shrinks when there is no room.', 60, 24, 120, 2),
      number('grow', 'How much the one you point at grows.', 1.7, 1, 2.6, 0.05),
      number('gap', 'Space between avatars in pixels.', 6, 0, 30, 1),
      number('pull', 'How tightly they pull together.', 1, 0.2, 3, 0.1)
    ],
    usage: a => `import Huddle from '@/components/juice/huddle';\n\n<Huddle\n  label="In this room"\n  people={[{ name: 'Amara', src: '/amara.jpg' }, { name: 'Ben' }]}\n  onSelect={person => open(person)}${lines(a)}\n/>`,
    Demo: ({ settings, small }) => <div className="demo-center"><Huddle {...settings} people={small ? PEOPLE.slice(0, 9) : PEOPLE} label="In this room" style={small ? { height: 220 } : { height: 400, maxWidth: 560 }} /></div>
  },
  {
    slug: 'sand-timer',
    category: 'micro',
    name: 'Sand Timer',
    about: 'A pixel hourglass for loading and progress, where every grain falls and piles up.',
    tip: 'Drag the upload slider. The sand catches up with it.',
    draws: 'Canvas 2D',
    idle: 'Sleeps when the sand has run out',
    reduced: 'Shows the right amount of sand, held still',
    props: [
      plain('label', 'string', "'Loading'", 'Name read out by screen readers.'),
      number('size', 'Height in pixels.', 240, 24, 420, 4),
      number('duration', 'Time for the sand to run out, in seconds.', 6, 1, 60, 1),
      toggle('loop', 'Turns over and starts again when it runs out.', true),
      plain('progress', 'number', '', 'Real progress from 0 to 1. The sand keeps up with it instead of the clock.'),
      plain('onDone', '() => void', '', 'Called when the last grain lands.'),
      plain('color', 'string', "'var(--primary)'", 'Sand color.'),
      plain('glass', 'string', "'var(--muted-foreground)'", 'Glass color.')
    ],
    usage: a => `import SandTimer from '@/components/juice/sand-timer';\n\n<SandTimer${a} />\n\n<SandTimer label="Upload" progress={uploaded / total} />`,
    Demo: ({ settings, small }) => <Timers settings={settings} small={small} />
  }
];
