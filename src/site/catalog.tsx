import { FRAMES } from './frames';
import { HARVEST } from './harvest';
import { JUICE } from './juice';
import { STUDIO } from "./studio";
import { EDITIONS } from './editions';
import { COLLECTION } from './collection';
import LocalSky from '@/components/juice/local-sky';
import { Lit, OneLight } from '@/components/juice/one-light';
import PlumbSlider from '@/components/juice/plumb-slider';
import Slipstream from '@/components/juice/slipstream';
import SubpixelText from '@/components/juice/subpixel-text';
import { CATEGORIES, number, plain, toggle, type Entry, type Settings } from './entry';
import { BACKGROUNDS } from './backgrounds';
import { CONTROLS } from './controls';
import { LETTERING } from './lettering';
import { SCENES } from './scenes';
import { MICRO } from './micro';
import { PARTS } from './parts';
import { TEXT } from './text';

const time = (hour: number) => `${String(Math.floor(hour) % 24).padStart(2, '0')}:${String(Math.round((hour % 1) * 60)).padStart(2, '0')}`;

const FIRST: Entry[] = [
  {
    slug: 'subpixel-text',
    category: 'text',
    name: 'Subpixel Text',
    about: 'A magnifier that shows the red, green and blue stripes your letters are really made of.',
    tip: 'Point at the text to move the magnifier.',
    draws: 'WebGL 2',
    idle: 'Stops when off screen',
    reduced: 'Holds the magnifier still',
    props: [
      plain('children', 'string', 'required', 'The text. It stays real text, so it can be selected and read aloud.'),
      number('radius', 'Largest radius of the magnifier in pixels. It shrinks to fit short text.', 36, 16, 200, 2),
      number('zoom', 'How far the magnifier zooms in.', 3, 1.5, 10, 0.5),
      number('pixelSize', 'Size of one screen pixel before zooming.', 3, 1.5, 10, 0.5, 'Pixel size'),
      toggle('drift', 'Moves across the text until someone points at it. When off, it only shows under the cursor.', true)
    ],
    usage: a => `import SubpixelText from '@/components/juice/subpixel-text';\n\n<h1>\n  <SubpixelText${a}>Look closer</SubpixelText>\n</h1>`,
    Demo: ({ settings, small }) => (
      <div className="demo-center">
        <SubpixelText {...settings} radius={small ? 24 : (settings.radius as number)} className="demo-title">
          Look closer
        </SubpixelText>
      </div>
    )
  },
  {
    slug: 'slipstream',
    category: 'backgrounds',
    name: 'Slipstream',
    about: 'A current that knows where your content is and flows around it.',
    tip: 'Drag the card, or put your pointer in the current.',
    draws: 'Canvas 2D',
    idle: 'Stops when off screen',
    reduced: 'Draws one still frame',
    props: [
      plain('data-obstacle', 'attribute', '', 'Add it to anything inside that the current should flow around.'),
      number('angle', 'Direction of the current in degrees. 0 flows right.', 0, 0, 360, 5),
      number('speed', 'Speed of the current in pixels per second.', 90, 10, 260, 5),
      number('density', 'How many streaks to draw.', 1, 0.2, 2.5, 0.1),
      number('turbulence', 'How much the current wanders on its own.', 0.5, 0, 1, 0.05),
      number('trail', 'Length of each streak.', 0.7, 0.1, 1, 0.05),
      number('clearance', 'Space kept around each obstacle, in pixels.', 60, 15, 160, 5),
      toggle('pointer', 'Lets the pointer part the current too.', true),
      plain('color', 'string', "'var(--muted-foreground)'", 'Main streak color.'),
      plain('accent', 'string', "'var(--primary)'", 'Color of streaks squeezed past an obstacle.')
    ],
    usage: a => `import Slipstream from '@/components/juice/slipstream';\n\n<Slipstream${a}>\n  <div data-obstacle>The current goes around me</div>\n</Slipstream>`,
    Demo: ({ settings, small }) => (
      <Slipstream {...settings} className="demo-fill">
        <Rock small={small} />
      </Slipstream>
    )
  },
  {
    slug: 'local-sky',
    category: 'backgrounds',
    name: 'Local Sky',
    about: "A sky set to your visitor's clock, from first light to a night full of stars.",
    tip: 'Slide Hour to move the sun.',
    draws: 'WebGL 2',
    idle: 'Stops when off screen',
    reduced: 'Draws one still frame',
    props: [
      { ...number('hour', "Hour to show, from 0 to 24. Leave it out to follow the visitor's clock.", 18, 0, 24, 0.05), default: "visitor's clock" },
      number('clouds', 'Cloud cover.', 0.45, 0, 1, 0.05),
      number('wind', 'Wind speed. 0 holds the clouds still.', 1, 0, 6, 0.25),
      number('sunrise', 'Hour the sun comes up.', 6.5, 4, 9, 0.25),
      number('sunset', 'Hour the sun goes down.', 18.5, 16, 22, 0.25),
      toggle('stars', 'Shows stars after dark.', true)
    ],
    usage: a => `import LocalSky from '@/components/juice/local-sky';\n\n<LocalSky${a}>\n  <h1>Good evening</h1>\n</LocalSky>`,
    Demo: ({ settings, small }) => (
      <LocalSky {...settings} hour={small ? undefined : (settings.hour as number)} className="demo-fill demo-center">
        <p className="demo-clock">{time(small ? new Date().getHours() + new Date().getMinutes() / 60 : (settings.hour as number))}</p>
      </LocalSky>
    )
  },
  {
    slug: 'one-light',
    category: 'components',
    name: 'One Light',
    about: 'One lamp lights every card around it, with soft shadows that stretch as it moves.',
    tip: 'Drag the lamp, or focus it and use the arrow keys.',
    draws: 'WebGL 2',
    idle: 'Sleeps when the lamp is still',
    reduced: 'Turns off the sway',
    props: [
      number('reach', 'How far the light travels, in pixels.', 760, 200, 1200, 20),
      number('brightness', 'How bright the lamp is.', 0.8, 0.1, 1, 0.05),
      number('shadow', 'Length of the shadows, in pixels.', 260, 20, 700, 10),
      number('softness', 'Size of the lamp. Bigger lamps give softer shadows.', 26, 2, 90, 2),
      toggle('follow', 'Moves the lamp with the pointer.', false, 'Follow pointer'),
      toggle('sway', 'Sways gently until someone moves the lamp.', true),
      plain('color', 'string', "'var(--primary)'", 'Light color.')
    ],
    usage: a => `import { Lit, OneLight } from '@/components/juice/one-light';\n\n<OneLight${a}>\n  <Lit>A lit card</Lit>\n  <Lit>Another one</Lit>\n</OneLight>`,
    Demo: ({ settings, small }) => <LightDemo settings={settings} small={small} />
  },
  {
    slug: 'plumb-slider',
    category: 'micro',
    name: 'Plumb Slider',
    about: 'A slider whose value hangs on a cord and swings when you move it.',
    tip: 'Drag quickly, then let go.',
    draws: 'HTML and SVG',
    idle: 'Sleeps when the tag settles',
    reduced: 'Moves without the swing',
    props: [
      plain('label', 'string', 'required', 'Name read out by screen readers.'),
      plain('value', 'number', '', 'Current value, when you control it.'),
      plain('defaultValue', 'number', 'min', "Starting value, when you don't."),
      plain('onValueChange', '(value: number) => void', '', 'Called whenever the value changes.'),
      plain('format', '(value: number) => string', 'String', 'Turns the value into the text on the tag.'),
      plain('min, max, step', 'number', '0, 100, 1', 'Range and increments.'),
      number('cord', 'Length of the cord in pixels.', 38, 16, 120, 2),
      number('swing', 'How hard movement throws the tag.', 1, 0, 2, 0.1),
      number('gravity', 'Pull of gravity. Lower values swing slower and wider.', 1, 0.15, 3, 0.05),
      toggle('disabled', 'Stops the slider from being moved.', false)
    ],
    usage: a => `import PlumbSlider from '@/components/juice/plumb-slider';\n\n<PlumbSlider\n  label="Tip"\n  defaultValue={18}\n  max={40}\n  format={value => \`\${value}%\`}${a.replaceAll(/ (\w)/g, '\n  $1')}\n/>`,
    Demo: ({ settings, small }) => (
      <div className="demo-center">
        <div className="demo-slider">
          <PlumbSlider {...settings} label="Tip" defaultValue={18} max={40} format={value => `${value}%`} />
          {!small && <PlumbSlider {...settings} label="Budget" defaultValue={2400} max={5000} step={50} format={value => `$${value.toLocaleString('en-US')}`} />}
        </div>
      </div>
    )
  }
];

export const CATALOG: Entry[] = (Object.keys(CATEGORIES) as Entry['category'][]).flatMap(id => [...EDITIONS, ...COLLECTION, ...PARTS, ...CONTROLS, ...MICRO, ...FIRST, ...LETTERING, ...TEXT, ...SCENES, ...BACKGROUNDS,...STUDIO, ...FRAMES, ...JUICE, ...HARVEST].filter(entry => entry.category === id));

function Rock({ small }: { small?: boolean }) {
  const drag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (small || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const { style, dataset } = event.currentTarget;
    dataset.x = String(Number(dataset.x ?? 0) + event.movementX);
    dataset.y = String(Number(dataset.y ?? 0) + event.movementY);
    style.translate = `${dataset.x}px ${dataset.y}px`;
  };
  return (
    <div className="demo-fill demo-center">
      <div data-obstacle="" className="demo-rock" data-small={small} onPointerDown={e => !small && e.currentTarget.setPointerCapture(e.pointerId)} onPointerMove={drag}>
        {small ? 'Content' : 'Drag me upstream'}
      </div>
    </div>
  );
}

export function LightDemo({ settings, small }: { settings: Settings; small?: boolean }) {
  return (
    <OneLight {...settings} {...(small && { reach: 420, shadow: 150 })} className="demo-fill">
      {small ? (
        <div className="light-mini">
          <Lit /><Lit /><Lit /><Lit />
        </div>
      ) : (
        <div className="light-scene">
          <Lit className="light-card">
            <h3>Reading lamp</h3>
            <p>On until 23:30</p>
            <PlumbSlider label="Lamp brightness" defaultValue={64} format={value => `${value}%`} cord={26} />
          </Lit>
          <Lit className="light-card light-now">
            <h3>Living room</h3>
            <p className="light-big">21.5°</p>
            <p>Heating, holding steady</p>
          </Lit>
          <Lit className="light-pill">Lock the front door</Lit>
          <Lit className="light-pill">Goodnight</Lit>
        </div>
      )}
    </OneLight>
  );
}
