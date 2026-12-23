import { useEffect, useRef, useState } from 'react';
import FlipGuard from '@/components/juice/flip-guard';
import LabelMaker from '@/components/juice/label-maker';
import StringLights from '@/components/juice/string-lights';
import TallyWheel from '@/components/juice/tally-wheel';
import ZipLine from '@/components/juice/zip-line';
import { number, plain, toggle, type Entry, type Settings } from './entry';
import { useCycle } from './text';

type Demo = { settings: Settings; small?: boolean };
const lines = (attributes: string) => attributes.replaceAll(/ (\w)/g, '\n  $1');

function Guard({ settings, small }: Demo) {
  const [gone, setGone] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  // Lifts its own cover in the small card, and lets it fall shut again.
  useEffect(() => {
    if (!small) return;
    const timer = setInterval(() => root.current?.querySelector('button')?.click(), 3200);
    return () => clearInterval(timer);
  }, [small]);
  if (small) return <div ref={root} className="demo-center" inert><FlipGuard {...settings} open={1.5} onConfirm={() => {}}>Delete project</FlipGuard></div>;
  return (
    <div className="demo-center">
      <div className="demo-control">
        <FlipGuard {...settings} onConfirm={() => setGone(n => n + 1)}>Delete project</FlipGuard>
        <p className="tip" role="status">{gone ? `Deleted ${gone === 1 ? 'once' : `${gone} times`}. Nothing real was harmed.` : 'Press it once, then once more.'}</p>
      </div>
    </div>
  );
}

function Tally({ settings, small }: Demo) {
  const [adults, setAdults] = useState(2);
  const [bags, setBags] = useState(118);
  const [step] = useCycle(4, 1200);
  if (small) return <div className="demo-center" inert><TallyWheel {...settings} label="Tickets" value={[8, 9, 10, 21][step]} /></div>;
  const total = `$${(adults * 24 + bags * 3).toLocaleString('en-US')}`;
  return (
    <div className="demo-center">
      <div className="demo-order">
        <div><span>Tickets</span><TallyWheel {...settings} label="Tickets" value={adults} onValueChange={setAdults} /></div>
        <div><span>Stickers</span><TallyWheel {...settings} label="Stickers" max={500} value={bags} onValueChange={setBags} /></div>
        <div><span>Total</span><strong>{total}</strong></div>
      </div>
    </div>
  );
}

const WORDS = ['', 'Not for us', 'It was fine', 'Good', 'Very good', 'We are moving in'];

function Rating({ settings, small }: Demo) {
  const [value, setValue] = useState(3);
  const [step] = useCycle(6, 1100);
  if (small) return <div className="demo-center" inert><StringLights {...settings} label="Your stay" value={step} /></div>;
  return (
    <div className="demo-center">
      <div className="demo-control">
        <StringLights {...settings} label="Your stay" value={value} onValueChange={setValue} />
        <p className="demo-verdict" role="status">{WORDS[value]}</p>
        <div className="demo-score"><StringLights label="Average rating" readOnly value={4.3} size={20} /><span>4.3 from 212 guests</span></div>
      </div>
    </div>
  );
}

const TOPICS = ['Bread', 'Jam', 'Sunday baking', 'Pickles'];

function Labels({ settings, small }: Demo) {
  const [labels, setLabels] = useState(['Bread', 'Jam']);
  const [step] = useCycle(5, 1500);
  return (
    <div className="demo-center">
      <div className="demo-form" data-small={small} inert={small}>
        <LabelMaker {...settings} label="Topics" value={small ? TOPICS.slice(0, step) : labels} onValueChange={setLabels} />
        {!small && <p className="tip">Try pasting: figs, plums, quince</p>}
      </div>
    </div>
  );
}

function Zip({ settings, small }: Demo) {
  const [value, setValue] = useState(0.18);
  const [run, setRun] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setValue(v => (v >= 1 ? (small ? 0 : 1) : Math.min(1, v + 0.05 + Math.random() * 0.09))), 620);
    return () => clearInterval(timer);
  }, [small, run]);
  return (
    <div className="demo-center">
      <div className="demo-form demo-zips" data-small={small}>
        <ZipLine {...settings} label="Packing photos" value={value} />
        {!small && <ZipLine {...settings} label="Looking for a printer" />}
        {!small && <button type="button" className="button" onClick={() => { setValue(0); setRun(n => n + 1); }}>Unzip and start over</button>}
      </div>
    </div>
  );
}

export const CONTROLS: Entry[] = [
  {
    slug: 'flip-guard',
    category: 'micro',
    name: 'Flip Guard',
    about: 'A button for things you can’t take back. Lift the safety cover first, then press.',
    tip: 'Press once to lift the cover. Wait, tab away or press Escape and it falls shut.',
    draws: 'HTML',
    idle: 'Nothing runs while the cover is down',
    reduced: 'Opens and closes the cover at once',
    props: [
      plain('children', 'string', 'required', 'What the button does, such as Delete project.'),
      plain('onConfirm', '() => void', 'required', 'Called on the second press, never the first.'),
      number('open', 'Seconds the cover stays up before it falls shut. 0 leaves it up.', 4, 0, 10, 1),
      number('bounce', 'How bouncy the hinge is.', 0.5, 0, 1, 0.05),
      plain('ready', 'string', "'Press again to confirm'", 'Text once the cover is up.'),
      plain('color', 'string', "'#d92d35'", 'Color of the button under the cover.'),
      plain('disabled', 'boolean', 'false', 'Turns the button off.')
    ],
    usage: a => `import FlipGuard from '@/components/juice/flip-guard';\n\n<FlipGuard${a} onConfirm={deleteProject}>Delete project</FlipGuard>`,
    Demo: Guard
  },
  {
    slug: 'tally-wheel',
    category: 'micro',
    name: 'Tally Wheel',
    about: 'A quantity picker with number wheels that carry over like an old mileage counter.',
    tip: 'Press the buttons, drag the wheels, or click them and type a number.',
    draws: 'HTML',
    idle: 'Nothing runs while the wheels are still',
    reduced: 'Changes the number at once',
    props: [
      plain('label', 'string', 'required', 'What is being counted.'),
      number('size', 'Height of one digit in pixels.', 40, 24, 80, 2),
      number('curve', 'How round the wheels look.', 0.7, 0, 1, 0.05),
      number('step', 'How much each press adds or takes away.', 1, 1, 10, 1),
      plain('min', 'number', '0', 'Lowest number.'),
      plain('max', 'number', '99', 'Highest number. It also sets how many wheels there are.'),
      plain('value', 'number', 'none', 'The number, when you control it.'),
      plain('onValueChange', '(value) => void', 'none', 'Called with each new number.'),
      plain('name', 'string', 'none', 'Sends the number along with a form.')
    ],
    usage: a => `import TallyWheel from '@/components/juice/tally-wheel';\n\n<TallyWheel${a} label="Tickets" name="tickets" defaultValue={2} max={20} />`,
    Demo: Tally
  },
  {
    slug: 'string-lights',
    category: 'micro',
    name: 'String Lights',
    about: 'A star rating made of light bulbs on a wire, which swings when you light one.',
    tip: 'Brush along the wire, then pick a bulb. The small string underneath only shows a score.',
    draws: 'SVG',
    idle: 'Nothing runs once the wire is still',
    reduced: 'Lights bulbs at once, with no swing',
    props: [
      plain('label', 'string', 'required', 'What is being rated.'),
      number('size', 'Size of one bulb in pixels.', 44, 20, 80, 2),
      number('sag', 'How far the wire hangs down.', 0.5, 0, 1.5, 0.05),
      number('bulbs', 'Number of bulbs.', 5, 3, 7, 1),
      plain('value', 'number', 'none', 'The rating, when you control it. 0 means not rated.'),
      plain('onValueChange', '(value) => void', 'none', 'Called when someone picks a bulb.'),
      plain('readOnly', 'boolean', 'false', 'Only shows a rating. Fractions such as 4.3 light part of a bulb.'),
      plain('color', 'string', "'#ffc24a'", 'Color of the light.'),
      plain('name', 'string', 'none', 'Sends the rating along with a form.')
    ],
    usage: a => `import StringLights from '@/components/juice/string-lights';\n\n<StringLights${a} label="Your stay" name="rating" />\n\n// To show an average:\n<StringLights label="Average rating" readOnly value={4.3} size={20} />`,
    Demo: Rating
  },
  {
    slug: 'label-maker',
    category: 'micro',
    name: 'Label Maker',
    about: 'A tag field that punches each tag out on embossed label tape, one letter at a time.',
    tip: 'Type a topic and press Enter. Backspace peels off the last one.',
    draws: 'HTML',
    idle: 'Nothing runs between labels',
    reduced: 'Shows and removes labels at once',
    props: [
      plain('label', 'string', 'required', 'Name of the field.'),
      number('punch', 'Milliseconds to punch one letter.', 42, 10, 150, 2),
      number('max', 'Most labels allowed.', 12, 1, 30, 1),
      number('longest', 'Longest label allowed, in letters.', 24, 5, 60, 1),
      toggle('capitals', 'Prints in capitals, like the real thing. The value keeps the letters as typed.', true),
      plain('value', 'string[]', 'none', 'The labels, when you control them.'),
      plain('onValueChange', '(labels) => void', 'none', 'Called when labels are added or removed.'),
      plain('tape', 'string', "'var(--primary)'", 'Color of the tape.'),
      plain('name', 'string', 'none', 'Sends every label along with a form.')
    ],
    usage: a => `import LabelMaker from '@/components/juice/label-maker';\n\n<LabelMaker${lines(a)}\n  label="Topics"\n  name="topics"\n  defaultValue={['Bread', 'Jam']}\n/>`,
    Demo: Labels
  },
  {
    slug: 'zip-line',
    category: 'micro',
    name: 'Zip Line',
    about: 'A progress bar that zips shut, with a pull that swings as it goes.',
    tip: 'The second one doesn’t know how long it will take, so it runs back and forth.',
    draws: 'Canvas 2D',
    idle: 'Nothing runs while the value holds still',
    reduced: 'Moves the zip at once, with no swing',
    props: [
      plain('label', 'string', 'required', 'What is under way.'),
      plain('value', 'number', 'none', 'How far along it is, from 0 to 1. Leave it out while you don’t know.'),
      number('tooth', 'Size of one tooth in pixels.', 9, 5, 18, 1),
      number('spread', 'How far the open end spreads apart, in pixels.', 15, 0, 40, 1),
      toggle('showLabel', 'Shows the label and the percentage above.', true, 'Label'),
      plain('color', 'string', "'var(--primary)'", 'Color of the closed teeth.'),
      plain('track', 'string', "'var(--muted-foreground)'", 'Color of the open teeth.')
    ],
    usage: a => `import ZipLine from '@/components/juice/zip-line';\n\n<ZipLine${a} label="Uploading photos" value={sent / total} />`,
    Demo: Zip
  }
];
