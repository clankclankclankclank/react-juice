import FanDeck from '@/components/juice/fan-deck';
import FreshTag from '@/components/juice/fresh-tag';
import JuicePour from '@/components/juice/juice-pour';
import PulpType from '@/components/juice/pulp-type';
import ScreenWall from '@/components/juice/screen-wall';
import { number, plain, toggle, type Entry } from './entry';
import { poster, WALL } from './posters';

const stay = (event: React.MouseEvent) => event.preventDefault();
const shelf = (title: string, value: number, note: string, slugs: string[]) => ({ title, value, note, href: '#', images: slugs.map(poster) });
const SHELVES = [
  shelf('Lighting', 24, 'Lamps, spots and glows', ['one-light', 'follow-spot', 'daybreak', 'leaf-shade']),
  shelf('Motion', 18, 'Reels and galleries', ['prism-reel', 'cover-arc', 'light-table', 'afterimage-menu']),
  shelf('Type', 31, 'Words that move', ['press-proof', 'sundial', 'tide-line', 'echo-print'])
];

export const JUICE: Entry[] = [
  {
    slug: 'juice-pour',
    name: 'Juice Pour',
    category: 'backgrounds',
    about: 'Thick, glossy liquid that fills a section, rocks when you move and changes flavor on the fly.',
    tip: 'Sweep the pointer across to make it slosh. Lower the fill to see the surface, then raise it again.',
    draws: 'WebGL 2',
    idle: 'Sleeps offscreen',
    reduced: 'Draws one still frame at the right level',
    props: [
      plain('deep', 'string', "'#3a0312'", 'Color in the shadows of the folds.'),
      plain('juice', 'string', "'var(--primary)'", 'Body color of the liquid.'),
      plain('shine', 'string', "'#ffd79a'", 'Color on the crests and along the surface.'),
      number('fill', 'How full the section is. Above 1 covers it completely.', 0.8, 0.1, 1.2, 0.01),
      number('swell', 'Height of the waves on the surface.', 1, 0, 3, 0.1),
      number('folds', 'How many folds the liquid has.', 2, 0.6, 4, 0.1),
      number('gloss', 'Strength of the wet highlights.', 0.7, 0, 1.5, 0.05),
      number('lightAngle', 'Direction the light comes from, in degrees.', 120, 0, 360, 5, 'light angle'),
      number('speed', 'Speed of the folds and waves.', 1, 0, 3, 0.1),
      number('fizz', 'Amount of rising bubbles.', 0.5, 0, 1, 0.05),
      toggle('interactive', 'Lets the pointer press into the liquid.', true)
    ],
    usage: a => `import JuicePour from '@/components/juice/juice-pour';

<JuicePour
  deep="#3a0312"
  juice="#ff4a2b"
  shine="#ffd79a"${a}
  style={{ height: 520 }}
>
  <h1>Your headline</h1>
</JuicePour>`,
    Demo: ({ settings }) => <JuicePour {...settings} className="demo-fill" />
  },
  {
    slug: 'pulp-type',
    name: 'Pulp Type',
    category: 'text',
    about: 'Oversized lettering made of thousands of drops, filled with juice up to a level you set.',
    tip: 'Move the pointer through the letters. The drops swell, lean and pull the juice up with them.',
    draws: 'Canvas 2D',
    idle: 'Sleeps offscreen',
    reduced: 'Draws one still frame',
    props: [
      plain('text', 'string', 'required', 'The word or short phrase to print. One line works best.'),
      plain('colors', 'string[]', 'yuzu to guava', 'Colors of the juice from the top of the letters to the bottom.'),
      number('cell', 'Size of one drop in pixels.', 11, 6, 22, 1),
      number('fill', 'How far the letters are filled.', 0.72, 0, 1.1, 0.01),
      number('reach', 'Reach of the pointer in pixels.', 130, 30, 300, 10),
      number('speed', 'Speed of the current.', 1, 0, 3, 0.1),
      number('crop', 'Cuts off the feet of the letters, as in a page footer.', 0, 0, 0.6, 0.05)
    ],
    usage: a => `import PulpType from '@/components/juice/pulp-type';

<PulpType text="Your name"${a} style={{ height: 300 }} />`,
    Demo: ({ settings, small }) => (
      <PulpType text={small ? 'Pulp' : 'Fresh'} {...settings} cell={small ? 7 : Number(settings.cell)} style={{ height: '100%', fontFamily: "'Funnel Display Variable', sans-serif" }} />
    )
  },
  {
    slug: 'fresh-tag',
    name: 'Fresh Tag',
    category: 'micro',
    about: 'A “New” link that rolls through your latest releases, with a badge that fills up as each one waits.',
    tip: 'Point at it to pause on a release, then click to open it. The width follows the text.',
    draws: 'HTML and CSS',
    idle: 'No script while it waits',
    reduced: 'Holds the first release',
    props: [
      plain('items', '{ label, href }[]', 'required', 'The releases to show, newest first.'),
      plain('badge', 'string', "'New'", 'Text in the badge.'),
      plain('juice', 'string', 'orange to pink', 'Any CSS background for the rising fill.'),
      number('interval', 'Milliseconds each release stays up.', 3200, 1200, 8000, 100)
    ],
    usage: a => `import FreshTag from '@/components/juice/fresh-tag';

<FreshTag${a} items={[
  { label: 'Version 2.0', href: '/changelog/2' },
  { label: 'Team accounts', href: '/teams' }
]} />`,
    Demo: ({ settings }) => (
      <div className="demo-center">
        <FreshTag {...settings} onClick={stay} items={['Juice Pour', 'Team accounts', 'Dark mode', 'Version 2.0'].map(label => ({ label, href: '#' }))} />
      </div>
    )
  },
  {
    slug: 'fan-deck',
    name: 'Fan Deck',
    category: 'components',
    about: 'Shelves of picture cards that fan out like a hand of cards when you reach for one.',
    tip: 'Point at a shelf, or move between them with Tab. On a touch screen, tap once to fan and again to open.',
    draws: 'HTML and CSS',
    idle: 'No script while still',
    reduced: 'Opens without the movement',
    props: [
      plain('shelves', 'FanShelf[]', 'required', 'Each shelf has a title, value, href, images and an optional note.'),
      number('spread', 'Degrees between two cards when a shelf is open.', 11, 3, 20, 1),
      number('dim', 'How much the closed shelves fade.', 0.7, 0, 1, 0.05),
      plain('onNavigate', '(shelf, event) => void', '—', 'Runs on click, for client-side routing.')
    ],
    usage: a => `import FanDeck from '@/components/juice/fan-deck';

<FanDeck${a} shelves={[
  { title: 'Prints', value: 24, href: '/prints', images: ['/a.jpg', '/b.jpg', '/c.jpg', '/d.jpg'] },
  { title: 'Posters', value: 18, href: '/posters', images: ['/e.jpg', '/f.jpg', '/g.jpg', '/h.jpg'] }
]} />`,
    Demo: ({ settings, small }) => (
      <div className="demo-center">
        <div className="demo-fan" data-small={small}>
          <FanDeck {...settings} shelves={small ? SHELVES.slice(0, 2) : SHELVES} onNavigate={(_, event) => stay(event)} />
        </div>
      </div>
    )
  },
  {
    slug: 'screen-wall',
    name: 'Screen Wall',
    category: 'components',
    about: 'A curved wall of screens that turns around your headline, lit by the pointer.',
    tip: 'Move the pointer like a flashlight. The wall leans with you and the rows turn against each other.',
    draws: 'CSS 3D',
    idle: 'Sleeps offscreen',
    reduced: 'Holds the wall still',
    props: [
      plain('images', 'string[]', 'required', 'Screenshots or photos. They repeat to fill the wall.'),
      number('rows', 'Rows of screens.', 3, 1, 5, 1),
      number('speed', 'Degrees the wall turns each second.', 1.6, 0, 12, 0.2),
      number('tilt', 'Leans the wall toward or away from you.', -5, -25, 25, 1),
      number('dim', 'Darkness of the screens outside the light.', 0.72, 0, 1, 0.02),
      number('light', 'Radius of the light in pixels.', 300, 80, 700, 10)
    ],
    usage: a => `import ScreenWall from '@/components/juice/screen-wall';

<ScreenWall images={screenshots}${a} style={{ height: 640 }}>
  <h1>Everything you made</h1>
</ScreenWall>`,
    Demo: ({ settings }) => <ScreenWall images={WALL} {...settings} className="demo-fill" />
  }
];
