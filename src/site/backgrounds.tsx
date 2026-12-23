import CutPaper from '@/components/juice/cut-paper';
import Murmuration from '@/components/juice/murmuration';
import PoolFloor from '@/components/juice/pool-floor';
import RainWindow from '@/components/juice/rain-window';
import TallGrass from '@/components/juice/tall-grass';
import { number, plain, toggle, type Entry } from './entry';

const usage = (name: string, slug: string, title: string) => (a: string) =>
  `import ${name} from '@/components/juice/${slug}';\n\n<${name}${a} className="hero">\n  <h1>${title}</h1>\n</${name}>`;

export const BACKGROUNDS: Entry[] = [
  {
    slug: 'pool-floor',
    category: 'backgrounds',
    name: 'Pool Floor',
    about: 'Sunlight playing over a tiled pool, worked out from the curve of every wave.',
    tip: 'Move across the water, or click to drop a stone in.',
    draws: 'WebGL 2',
    idle: 'Stops when off screen',
    reduced: 'Draws one still frame',
    props: [
      number('depth', 'Depth of the water. Deeper water bends the light more.', 0.62, 0.1, 1.5, 0.02),
      number('scale', 'Size of the waves in pixels.', 54, 30, 220, 2),
      number('tile', 'Size of the floor tiles in pixels. 0 leaves a smooth floor.', 64, 0, 200, 4),
      number('speed', 'Speed of the water. 0 holds it still.', 1, 0, 3, 0.1),
      number('light', 'Strength of the sunlight.', 0.8, 0, 1, 0.05),
      toggle('ripples', 'Lets the pointer make ripples.', true),
      plain('color', 'string', "'var(--primary)'", 'Color of the water.')
    ],
    usage: usage('PoolFloor', 'pool-floor', 'Come on in'),
    Demo: ({ settings, small }) => <PoolFloor {...settings} {...(small && { scale: 36, tile: 42 })} className="demo-fill" />
  },
  {
    slug: 'rain-window',
    category: 'backgrounds',
    name: 'Rain Window',
    about: 'A misted window at night, where every drop shows the street lights upside down.',
    tip: 'Wipe the glass with your pointer.',
    draws: 'WebGL 2',
    idle: 'Stops when off screen',
    reduced: 'Draws one still frame',
    props: [
      number('rain', 'How hard it rains.', 0.7, 0, 1, 0.05),
      number('drops', 'Size of the drops.', 1, 0.4, 3, 0.1, 'Drop size'),
      number('speed', 'How fast drops run down the glass.', 1, 0, 4, 0.1),
      number('mist', 'How misted up the glass is.', 0.8, 0, 1, 0.05),
      number('lights', 'How many lights are on outside.', 0.7, 0, 1, 0.05),
      toggle('wipe', 'Lets the pointer wipe the glass clear.', true),
      plain('color', 'string', "'var(--primary)'", 'Color of most of the lights.')
    ],
    usage: usage('RainWindow', 'rain-window', 'Stay in tonight'),
    Demo: ({ settings, small }) => <RainWindow {...settings} {...(small && { drops: 0.7 })} className="demo-fill" />
  },
  {
    slug: 'cut-paper',
    category: 'backgrounds',
    name: 'Cut Paper',
    about: 'Sheets of paper cut away in layers, from your card color down to your primary color.',
    tip: 'Move your pointer to look past the edges.',
    draws: 'WebGL 2',
    idle: 'Stops when off screen',
    reduced: 'Draws one still frame',
    props: [
      number('layers', 'Number of sheets.', 6, 2, 10, 1),
      number('scale', 'Size of the shapes in pixels.', 420, 120, 1000, 10),
      number('depth', 'Space between the sheets. More space gives longer shadows.', 26, 2, 80, 2),
      number('speed', 'How fast the cuts change shape. 0 holds them still.', 0.35, 0, 2, 0.05),
      number('parallax', 'How far the sheets shift with the pointer.', 0.5, 0, 1, 0.05),
      number('grain', 'Paper texture.', 0.6, 0, 1, 0.05),
      plain('color', 'string', "'var(--primary)'", 'Color of the deepest sheet.'),
      plain('paper', 'string', "'var(--card)'", 'Color of the top sheet.')
    ],
    usage: usage('CutPaper', 'cut-paper', 'Made in layers'),
    Demo: ({ settings, small }) => <CutPaper {...settings} {...(small && { scale: 230, depth: 16 })} className="demo-fill" />
  },
  {
    slug: 'tall-grass',
    category: 'backgrounds',
    name: 'Tall Grass',
    about: 'A meadow along the bottom of a section that sways in gusts and parts as you pass.',
    tip: 'Run your pointer through it.',
    draws: 'Canvas 2D',
    idle: 'Stops when off screen',
    reduced: 'Draws one still frame',
    props: [
      number('height', 'Height of the grass in pixels.', 230, 40, 520, 10),
      number('density', 'Amount of grass.', 1, 0.2, 2, 0.1),
      number('wind', 'Strength of the wind. 0 is a still day.', 1, 0, 2, 0.1),
      toggle('pointer', 'Lets the pointer part the grass.', true),
      toggle('fireflies', 'Fireflies between the blades, on dark pages.', true),
      plain('color', 'string', "'var(--primary)'", 'Color of the grass.')
    ],
    usage: usage('TallGrass', 'tall-grass', 'Go outside'),
    Demo: ({ settings, small }) => <TallGrass {...settings} {...(small && { height: 150 })} className="demo-fill" />
  },
  {
    slug: 'murmuration',
    category: 'backgrounds',
    name: 'Murmuration',
    about: 'A flock of starlings where each bird only watches its neighbours.',
    tip: 'Your pointer is the hawk.',
    draws: 'Canvas 2D',
    idle: 'Stops when off screen',
    reduced: 'Draws one still frame',
    props: [
      number('birds', 'Number of birds. Small sections use fewer.', 1100, 100, 3000, 50),
      number('size', 'Size of the nearest birds in pixels.', 6, 2, 14, 0.5),
      number('speed', 'How fast they fly.', 1, 0, 2.5, 0.1),
      number('cohesion', 'How tightly the flock holds together.', 0.5, 0, 1, 0.05),
      toggle('hawk', 'Makes the pointer a hawk that the flock splits around.', true),
      plain('color', 'string', "'var(--foreground)'", 'Color of the birds.')
    ],
    usage: usage('Murmuration', 'murmuration', 'Better together'),
    Demo: ({ settings, small }) => <Murmuration {...settings} {...(small && { size: 4.5 })} className="demo-fill" />
  }
];
