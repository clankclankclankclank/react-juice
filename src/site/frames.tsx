import PinMatrix from '@/components/juice/pin-matrix';
import { useRef, useState } from 'react';
import AfterimageMenu from '@/components/juice/afterimage-menu';
import BackstagePass from '@/components/juice/backstage-pass';
import PrismReel from '@/components/juice/prism-reel';
import { number, plain, toggle, type Entry, type Settings } from './entry';

export const scenes = [
  {
    title: 'Altitude',
    subtitle: 'Hida, Japan',
    src: '/frames/summit.webp',
    alt: 'A climber in red looking across a snowy ridge.'
  },
  {
    title: 'Umbra',
    subtitle: 'AlUla, Saudi Arabia',
    src: '/frames/umbra.webp',
    alt: 'A silhouetted figure beneath a circular opening at sunset.'
  },
  {
    title: 'Undertow',
    subtitle: 'Nazaré, Portugal',
    src: '/frames/undertow.webp',
    alt: 'A surfer riding a turquoise wave.'
  },
  {
    title: 'Velocity',
    subtitle: 'Bonneville, Utah',
    src: '/frames/velocity.webp',
    alt: 'A silver racing car crossing lavender salt flats.'
  }
];
const projects = [scenes[1], scenes[3], scenes[0], scenes[2]].map((item, i) => ({
  ...item,
  subtitle: ['Art direction', 'Campaign', 'Editorial', 'Film'][i]
}));

function Prints({ settings, small }: { settings: Settings; small?: boolean }) {
  const [project, set] = useState(projects[0]);
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <div className="demo-center">
      <div style={{ width: small ? 'min(84%, 302px)' : 'min(84%, 810px)' }}>
        <AfterimageMenu
          {...settings}
          items={projects}
          onSelect={(_, i) => {
            set(projects[i]);
            dialog.current?.showModal();
          }}
        />
      </div>
      <dialog
        ref={dialog}
        aria-label={project.title}
        style={{
          padding: 0,
          border: 0,
          background: 'var(--card)',
          color: 'var(--foreground)',
          borderRadius: 'var(--radius)',
          width: 'min(88vw, 900px)'
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <img
          src={project.src}
          alt={project.alt}
          style={{ display: 'block', width: '100%', maxHeight: '73vh', objectFit: 'cover' }}
        />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem' }}>
          <h2>
            {project.title} · {project.subtitle}
          </h2>
          <button className="button" type="button" onClick={() => dialog.current?.close()}>
            Close
          </button>
        </div>
      </dialog>
    </div>
  );
}

const signs = [
  { text: 'Heart', path: 'M12 21C10 19 2 14 2 8A5.5 5.5 0 0 1 12 5A5.5 5.5 0 0 1 22 8C22 14 14 19 12 21Z' },
  { text: 'Spark', path: 'M12 0 Q13 11 24 12 Q13 13 12 24 Q11 13 0 12 Q11 11 12 0Z' },
  { text: 'Smile', path: 'M12 1a11 11 0 1 0 .01 0ZM7 7h3v4H7ZM14 7h3v4h-3ZM5 14Q12 26 19 14H16Q12 20 8 14Z' }
];

function MatrixDemo({ settings, small }: { settings: Settings; small?: boolean }) {
  const [word, setWord] = useState('Pixels');
  const [icon, setIcon] = useState(-1);
  return (
    <div className="demo-center">
      <div style={{ width: small ? '93%' : 'min(92%, 920px)' }}>
        <PinMatrix
          {...settings}
          columns={small ? 58 : Number(settings.columns)}
          text={signs[icon]?.text ?? (word || 'Pixels')}
          path={signs[icon]?.path}
          onPress={small ? () => setIcon((i) => (i === signs.length - 1 ? -1 : i + 1)) : undefined}
        />
        {!small && (
          <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', marginTop: 22, gap: 6 }}>
            <input
              aria-label="Text on the pins"
              maxLength={14}
              className="button"
              style={{ width: '9em', background: 'var(--card)', color: 'var(--foreground)' }}
              value={word}
              placeholder="Type here"
              onFocus={() => setIcon(-1)}
              onChange={(e) => {
                setWord(e.target.value);
                setIcon(-1);
              }}
            />
            {signs.map((s, i) => (
              <button
                key={s.text}
                className={icon === i ? 'button primary' : 'button'}
                type="button"
                aria-label={s.text}
                aria-pressed={icon === i}
                onClick={() => setIcon(icon === i ? -1 : i)}
              >
                <svg
                  viewBox="0 0 24 24"
                  width="19"
                  height="19"
                  fill="currentColor"
                  fillRule="evenodd"
                  aria-hidden="true"
                >
                  <path d={s.path} />
                </svg>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export const FRAMES: Entry[] = [
  {
    slug: 'prism-reel',
    name: 'Prism Reel',
    category: 'components',
    about: 'Drag a ridge of fluted glass across a photo to bring the next frame into focus.',
    tip: 'Swipe either way, try a short flick, or select a thumbnail. Use the arrow keys while a control has focus.',
    draws: 'Canvas 2D',
    idle: 'Sleeps between transitions',
    reduced: 'Holds a still image until you release',
    props: [
      plain('items', 'ReelFrame[]', 'required', 'Each frame has a src, title, optional subtitle and image alt text.'),
      number('facets', 'Number of vertical glass flutes across the image.', 24, 4, 60, 1),
      number('refraction', 'How strongly each flute bends the image.', 1, 0, 2, 0.05),
      number('duration', 'Milliseconds for a complete transition.', 850, 200, 2000, 50),
      toggle('thumbnails', 'Show the contact strip between the arrows.', true),
      plain('onIndexChange', '(index: number) => void', '—', 'Called when you pick a different image.')
    ],
    usage: (a) => `import PrismReel from '@/components/juice/prism-reel';

const frames = [
  { title: 'Altitude', subtitle: 'Hida, Japan', src: '/ridge.jpg', alt: 'Snowy peaks' },
  { title: 'Undertow', subtitle: 'Nazaré, Portugal', src: '/sea.jpg', alt: 'A breaking wave' }
];

<div style={{ height: 480 }}>
  <PrismReel items={frames}${a} />
</div>`,
    Demo: ({ settings }) => (
      <div className="demo-fill">
        <PrismReel items={scenes} {...settings} />
      </div>
    )
  },
  {
    slug: 'backstage-pass',
    name: 'Backstage Pass',
    category: 'components',
    about: 'A two-sided event ticket with a shifting foil engraving and a perforated stub.',
    tip: 'Move your pointer or drag across the ticket to catch the light. Click or press Enter to flip it.',
    draws: 'SVG + CSS',
    idle: 'Stops when the pass settles',
    reduced: 'Keeps the pass flat and swaps faces immediately',
    props: [
      plain('title', 'string', 'required', 'Short event name, ideally one or two words.'),
      plain('venue', 'string', 'required', 'Location printed on the lower right.'),
      plain('date', 'string', 'required', 'Formatted date or time.'),
      plain('serial', 'string', 'required', 'Short ticket number. The stripes above it are decorative.'),
      plain('access', 'string', 'All access', 'Ticket class at the top.'),
      plain('details', 'string', 'title', 'A brief message on the reverse.'),
      number('foil', 'Intensity of the glint across the stock.', 0.8, 0, 1, 0.05),
      number('tilt', 'Maximum tilt in degrees.', 14, 0, 24, 1),
      toggle('perforated', 'Punch semicircular notches at the seam.', true),
      plain('onFlip', '(back: boolean) => void', '—', 'Fires when the ticket turns over.')
    ],
    usage: (a) => `import BackstagePass from '@/components/juice/backstage-pass';

<BackstagePass
  title="Phase Shift"
  date="06 JUN 2027"
  venue="Hall 04 · Tokyo"
  serial="PS-0481"
  details="East entrance. Doors at 19:30. Bring a photo ID."${a}
/>`,
    Demo: ({ settings, small }) => (
      <div
        className="demo-center"
        style={{ background: 'radial-gradient(ellipse at 45% 45%, var(--raised), var(--background) 78%)' }}
      >
        <div style={{ width: small ? 'min(80%, 338px)' : 'min(88%, 680px)', rotate: '-6deg' }}>
          <BackstagePass
            {...settings}
            title="Phase Shift"
            date="06 JUN 2027"
            venue="Hall 04 · Tokyo"
            serial="PS-0481"
            details="East entrance. Doors at 19:30. Bring a photo ID."
          />
        </div>
      </div>
    )
  },
  {
    slug: 'pin-matrix',
    name: 'Pin Matrix',
    category: 'components',
    about:
      'Thousands of spring-loaded metal pins rise to form a word or logo. Press the surface to send a ripple through it.',
    tip: 'Type your own word or choose a symbol. Brush the pins with your pointer, then click or press Enter to send a wave.',
    draws: 'Canvas 2D',
    idle: 'Stops when the springs settle',
    reduced: 'Shows a static relief for each design',
    props: [
      plain('text', 'string', 'required', 'Short word, or an accessible name when showing a path.'),
      plain('path', 'string', '—', 'Optional SVG path in a 24 × 24 viewBox. Replaces the word.'),
      number('columns', 'Pin columns. Higher values bring out more detail.', 96, 40, 148, 2),
      number('depth', 'How far the pins rise in grid units.', 2.6, 0, 4, 0.1),
      number('radius', 'Brush radius in pins.', 9, 2, 24, 1),
      plain('color', 'string', 'var(--primary)', 'Paint on the raised pins.'),
      plain('onPress', '() => void', '—', 'Called on pointer or keyboard activation.')
    ],
    usage: (a) => `import PinMatrix from '@/components/juice/pin-matrix';

<PinMatrix text="Pixels"${a} />`,
    Demo: MatrixDemo
  },
  {
    slug: 'afterimage-menu',
    name: 'Afterimage Menu',
    category: 'components',
    about:
      'A portfolio index with a loose stack of prints that trails your cursor and remembers the last projects you visited.',
    tip: 'Hover or use the up and down arrow keys to bring a print forward. Click or tap a title to open the image.',
    draws: 'HTML + CSS',
    idle: 'Sleeps once the prints settle',
    reduced: 'Keeps the stack still and changes the top print',
    props: [
      plain('items', 'Project[]', 'required', 'Each project has a title, image src and optional subtitle.'),
      plain(
        'onSelect',
        '(item: Project, index: number) => void',
        'required',
        'Open a project or navigate to its page.'
      ),
      plain('label', 'string', 'Selected work', 'Heading above the list.'),
      number('spread', 'How far the corners fan out.', 12, 0, 20, 1),
      number('follow', 'How closely the prints follow your pointer.', 0.7, 0, 1, 0.05),
      toggle('framed', 'Add paper borders and captions.', true)
    ],
    usage: (a) => `import AfterimageMenu from '@/components/juice/afterimage-menu';

const projects = [
  { title: 'Umbra', src: '/umbra.jpg', subtitle: 'Film', href: '/work/umbra' },
  { title: 'Velocity', src: '/velocity.jpg', subtitle: 'Campaign', href: '/work/velocity' }
];

<AfterimageMenu
  items={projects}
  onSelect={(_, i) => window.location.assign(projects[i].href)}${a}
/>`,
    Demo: Prints
  }
];
