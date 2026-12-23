import FirstSnow from '@/components/juice/first-snow';
import LeafShade from '@/components/juice/leaf-shade';
import Loom from '@/components/juice/loom';
import RakedSand from '@/components/juice/raked-sand';
import SoapFilm from '@/components/juice/soap-film';
import { number, plain, toggle, type Entry } from './entry';
import { useCycle } from './text';

const usage = (name: string, slug: string, title: string) => (a: string) =>
  `import ${name} from '@/components/juice/${slug}';\n\n<${name}${a} className="hero">\n  <h1>${title}</h1>\n</${name}>`;

export const SCENES: Entry[] = [
  {
    slug: 'leaf-shade',
    category: 'backgrounds',
    name: 'Leaf Shade',
    about: 'Window light on a wall, with leaf shadows moving in the wind. Calm enough for text.',
    tip: 'Move your pointer to stir up a breeze.',
    draws: 'WebGL 2',
    idle: 'Stops when off screen',
    reduced: 'Draws one still frame',
    props: [
      number('light', 'How strong the light is. Keep it low behind long text.', 0.6, 0, 1, 0.05),
      number('leaves', 'How many leaves hang in front of the window.', 0.6, 0, 1, 0.05),
      number('wind', 'How hard the wind blows. 0 holds the leaves still.', 0.6, 0, 3, 0.1),
      number('soft', 'How soft the edges of the shadows are.', 0.45, 0, 1, 0.05),
      number('scale', 'Width of one window in pixels.', 420, 160, 900, 10),
      toggle('stir', 'Lets the pointer stir the leaves.', true),
      plain('color', 'string', "'var(--primary)'", 'Color of the light.')
    ],
    usage: usage('LeafShade', 'leaf-shade', 'Slow mornings'),
    Demo: ({ settings, small }) => <LeafShade {...settings} {...(small && { scale: 210 })} className="demo-fill" />
  },
  {
    slug: 'raked-sand',
    category: 'backgrounds',
    name: 'Raked Sand',
    about: 'A raked sand garden, where the lines flow around the stones and around your pointer.',
    tip: 'Move slowly across the sand.',
    draws: 'Canvas 2D',
    idle: 'Stops when off screen, or with wander off',
    reduced: 'Draws one still garden that parts for the pointer',
    props: [
      number('gap', 'Space between two lines in pixels.', 13, 6, 40, 1),
      number('depth', 'How deep the grooves look.', 0.65, 0, 1, 0.05),
      number('reach', 'Size of the space the pointer parts in the lines, in pixels. 0 ignores it.', 46, 0, 160, 2),
      toggle('wander', 'Lets an unseen hand wander over the sand while there is no pointer.', true),
      plain('stones', 'RakedSandStone[]', 'three stones', 'Where the stones lie, with x and y from 0 to 1 and a size in pixels.'),
      plain('sand', 'string', "'var(--card)'", 'Color of the sand.'),
      plain('stone', 'string', "'var(--muted)'", 'Color of the stones.')
    ],
    usage: usage('RakedSand', 'raked-sand', 'Take your time'),
    Demo: ({ settings, small }) => <RakedSand {...settings} {...(small && { gap: 10, reach: 32 })} className="demo-fill" />
  },
  {
    slug: 'first-snow',
    category: 'backgrounds',
    name: 'First Snow',
    about: 'Snow that settles on top of your buttons and cards, and can be swept off again.',
    tip: 'Wait for it to pile up, then brush along the top of the card.',
    draws: 'Canvas 2D',
    idle: 'Stops when off screen',
    reduced: 'Draws one still scene with snow already settled',
    props: [
      number('amount', 'How hard it snows.', 0.6, 0, 1, 0.05),
      number('size', 'Size of the nearest flakes in pixels.', 6, 2, 14, 0.5),
      number('speed', 'How fast the flakes fall.', 1, 0.2, 4, 0.1),
      number('wind', 'Wind from the left, or from the right when negative.', 0.2, -3, 3, 0.1),
      number('depth', 'Deepest the snow gets, in pixels.', 16, 0, 50, 1),
      toggle('sweep', 'Lets the pointer sweep the snow away.', true),
      plain('settleOn', 'string', "'button, a, img, [data-snow]'", 'Which elements inside catch snow on top.'),
      plain('color', 'string', 'nearly white', 'Color of the snow.')
    ],
    usage: a => `import FirstSnow from '@/components/juice/first-snow';\n\n<FirstSnow${a} className="hero">\n  <div className="card" data-snow>Open all winter</div>\n  <button>Book a table</button>\n</FirstSnow>`,
    Demo: ({ settings, small }) => (
      <FirstSnow {...settings} {...(small && { size: 4, depth: 11, amount: 0.8 })} className="demo-fill">
        <div className="demo-center"><div className="demo-winter" data-small={small}><div data-snow><strong>Open all winter</strong>{!small && <span>Soup from noon. The stove is on.</span>}</div>{!small && <button type="button" className="button">Book a table</button>}</div></div>
      </FirstSnow>
    )
  },
  {
    slug: 'soap-film',
    category: 'backgrounds',
    name: 'Soap Film',
    about: 'A sheet of soap film, with colors worked out from how thick it is at every point.',
    tip: 'Drag your pointer across to twist the film.',
    draws: 'WebGL 2',
    idle: 'Stops when off screen',
    reduced: 'Draws one still frame',
    props: [
      number('strength', 'How strong the colors are. Keep it low behind long text.', 0.7, 0, 1, 0.05),
      number('tint', 'How much of your primary color goes in.', 0.5, 0, 1, 0.05),
      number('thickness', 'Thin film is dark and silver, thick film is pink and green.', 0.8, 0.1, 2, 0.05),
      number('scale', 'Size of the swirls in pixels.', 420, 120, 1000, 10),
      number('speed', 'How fast it flows. 0 holds it still.', 1, 0, 4, 0.1),
      toggle('swirl', 'Lets the pointer swirl the film.', true),
      plain('color', 'string', "'var(--primary)'", 'The color that gets mixed in.')
    ],
    usage: usage('SoapFilm', 'soap-film', 'Handle with care'),
    Demo: ({ settings, small }) => <SoapFilm {...settings} {...(small && { scale: 240 })} className="demo-fill" />
  },
  {
    slug: 'loom',
    category: 'backgrounds',
    name: 'Loom',
    about: 'Cloth that weaves itself row by row in your colors, then lies perfectly still.',
    tip: 'Press the restart button to weave it again. Change the size of the thread as it works.',
    draws: 'Canvas 2D',
    idle: 'Nothing runs once the cloth is finished',
    reduced: 'Shows the finished cloth',
    props: [
      plain('weave', "'plain' | 'twill' | 'herringbone' | 'diamond'", "'herringbone'", 'The pattern.'),
      number('thread', 'Width of one thread in pixels.', 9, 4, 30, 1),
      number('speed', 'Rows woven each second. 0 shows finished cloth.', 26, 0, 120, 2),
      number('every', 'Rows between one stripe and the next. 0 leaves the stripes out.', 24, 0, 60, 1),
      number('relief', 'How round the threads look.', 0.5, 0, 1, 0.05),
      plain('warp', 'string', "'var(--card)'", 'Color of the threads that run down.'),
      plain('weft', 'string', "'var(--muted)'", 'Color of the threads that run across.'),
      plain('stripe', 'string', "'var(--primary)'", 'Color of the stripes.')
    ],
    usage: usage('Loom', 'loom', 'Made by hand'),
    Demo: function Demo({ settings, small }) {
      const [step] = useCycle(small ? 4 : 1, 5200);
      return <Loom key={step} {...settings} {...(small && { thread: 7, speed: 14, every: 16, weave: (['herringbone', 'diamond', 'twill', 'plain'] as const)[step] })} className="demo-fill" />;
    }
  }
];
