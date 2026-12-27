import { useEffect, useState, type CSSProperties } from 'react';
import BottleShelf from '@/components/juice/bottle-shelf';
import FizzType from '@/components/juice/fizz-type';
import FruitCrate from '@/components/juice/fruit-crate';
import FruitSticker from '@/components/juice/fruit-sticker';
import LastPiece from '@/components/juice/last-piece';
import SliceWheel from '@/components/juice/slice-wheel';
import SplatFrame from '@/components/juice/splat-frame';
import StampCard from '@/components/juice/stamp-card';
import { number, plain, toggle, type Entry, type Settings } from './entry';
import { DAY } from './pictures';
import { useCycle } from './text';

type Demo = { settings: Settings; small?: boolean };
const lines = (attributes: string) => attributes.replaceAll(/ (\w)/g, '\n  $1');

function Loyalty({ settings, small }: Demo) {
  const [stamps, setStamps] = useState(3);
  const count = Number(settings.count);
  if (small) return <div className="demo-shrink"><div className="demo-stamps" data-small inert><StampCard {...settings} title="Ten juices" prize="Free" note="The tenth one is on us" value={6} /></div></div>;
  return (
    <div className="demo-center">
      <div className="demo-stamps">
        <StampCard {...settings} title={`Buy ${count - 1} juices`} note={`Number ${count} is on us`} value={Math.min(stamps, count)} onValueChange={setStamps} />
        <button type="button" className="button" disabled={stamps < count} onClick={() => setStamps(0)}>{stamps < count ? 'Press the next place' : 'Start a new card'}</button>
      </div>
    </div>
  );
}

const PRIZES = ['Free lid', 'Half price', 'Tote bag', 'Try again', 'Large cup', 'Stickers', 'A kiss of mint', 'Mystery'];

function Prizes({ settings, small }: Demo) {
  const [won, setWon] = useState('');
  return (
    <div className="demo-center">
      <div className="demo-wheel" data-small={small} inert={small}>
        <SliceWheel {...settings} items={PRIZES} onStop={index => setWon(PRIZES[index])} />
        {!small && <p>{won ? `You got: ${won}` : 'Flick it, or press Spin'}</p>}
      </div>
    </div>
  );
}

/** An orange to put stickers on. */
const Orange = () => (
  <svg viewBox="0 0 400 380" aria-hidden>
    <defs>
      <radialGradient id="orange" cx=".36" cy=".28" r=".8"><stop stopColor="#ffc24d" /><stop offset=".45" stopColor="#ff8f1f" /><stop offset="1" stopColor="#c94700" /></radialGradient>
      <linearGradient id="leaf" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#8fdc5a" /><stop offset="1" stopColor="#1f7a35" /></linearGradient>
      <pattern id="pores" width="17" height="15" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1.3" fill="#7a2a00" opacity=".22" /><circle cx="12" cy="11" r="1" fill="#7a2a00" opacity=".16" /></pattern>
    </defs>
    <ellipse cx="200" cy="358" rx="138" ry="16" fill="#000" opacity=".5" />
    <circle cx="200" cy="198" r="164" fill="url(#orange)" />
    <circle cx="200" cy="198" r="164" fill="url(#pores)" />
    <ellipse cx="138" cy="112" rx="50" ry="26" fill="#fff" opacity=".32" transform="rotate(-38 138 112)" />
    <path d="M196 48q-4-22 8-38" stroke="#5b3a1c" strokeWidth="9" strokeLinecap="round" fill="none" />
    <path d="M204 34C236-6 306-2 336 34 300 66 236 68 204 34Z" fill="url(#leaf)" />
    <path d="M206 34q60-8 126 0" stroke="#fff" strokeOpacity=".35" strokeWidth="3" fill="none" />
  </svg>
);

function Ripe({ settings, small }: Demo) {
  const [run, again] = useState(0);
  const [off, setOff] = useState(false);
  useEffect(() => {
    if (!off || small) return;
    const timer = setTimeout(() => { setOff(false); again(value => value + 1); }, 1500);
    return () => clearTimeout(timer);
  }, [off, small]);
  return (
    <div className="demo-center">
      <div className="demo-orange" data-small={small}>
        <Orange />
        <FruitSticker key={run} {...settings} onPeel={() => setOff(true)} color="#1c7c3f">
          <span className="demo-sticker"><small>Squeeze Farm</small><b>Ripe now</b><small>No. 4011</small></span>
        </FruitSticker>
      </div>
    </div>
  );
}

function Splash({ settings, small }: Demo) {
  const [step] = useCycle(1000, 3600);
  return (
    <div className="demo-center">
      <SplatFrame key={small ? step : 0} {...settings} className="demo-splat" data-small={small}>
        <img src={DAY.src} alt={DAY.alt} draggable={false} />
      </SplatFrame>
    </div>
  );
}

const CRATE = [
  ['Orange', '#ff8a1e'], ['Blood orange', '#f0432f'], ['Lime', '#9bd13c'], ['Pink grapefruit', '#ff7d86'], ['Lemon', '#ffd83d'], ['Passion fruit', '#8d5cd6'],
  ['Mango', '#ffb02e'], ['Kiwi', '#7cc04b'], ['Guava', '#ff5f7e'], ['Yuzu', '#f6e14b'], ['Plum', '#a24bb0'], ['Ginger', '#e7c58c']
] as const;

function Crate({ settings, small }: Demo) {
  const [picked, setPicked] = useState<string[]>(['Orange']);
  return (
    <div className="demo-center">
      <div className="demo-crate" data-small={small}>
        <FruitCrate {...settings} {...(small && { height: 176 })}>
          {CRATE.slice(0, small ? 8 : 12).map(([name, color]) => (
            <button key={name} type="button" className="demo-chip" aria-pressed={picked.includes(name)} style={{ '--chip': color } as CSSProperties} onClick={() => setPicked(all => (all.includes(name) ? all.filter(each => each !== name) : [...all, name]))}>
              {name}
            </button>
          ))}
        </FruitCrate>
        {!small && <p>{picked.length ? `In your glass: ${picked.join(', ')}` : 'Press a fruit to add it to your glass'}</p>}
      </div>
    </div>
  );
}

function Jigsaw({ settings, small }: Demo) {
  const [value, setValue] = useState(46);
  const [step] = useCycle(8, 900);
  const shown = small ? [20, 34, 48, 62, 76, 90, 100, 100][step] : value;
  return (
    <div className="demo-center">
      <div className="demo-jigsaw" data-small={small}>
        <LastPiece {...settings} src={DAY.src} alt="Uploading the cottage" value={shown} />
        {!small && (
          <div>
            <button type="button" className="button" disabled={value >= 100} onClick={() => setValue(Math.min(100, value + 9))}>Add pieces</button>
            <button type="button" className="button" disabled={value >= 100} onClick={() => setValue(100)}>Finish it</button>
            <button type="button" className="button" disabled={!value} onClick={() => setValue(0)}>Start over</button>
          </div>
        )}
      </div>
    </div>
  );
}

const Fizz = ({ settings, small }: Demo) => (
  <div className="demo-center">
    <FizzType {...settings} bubble="var(--foreground)" className="demo-title demo-fizz">{small ? 'Fizz' : 'Sparkling'}</FizzType>
  </div>
);

export const ORCHARD: Entry[] = [
  {
    slug: 'stamp-card',
    category: 'components',
    name: 'Stamp Card',
    about: 'A loyalty card. Press the next place and a rubber stamp thumps down on it, never quite straight.',
    tip: 'Keep pressing. The last stamp lands the hardest.',
    draws: 'HTML and SVG',
    idle: 'Nothing runs between stamps',
    reduced: 'Prints the stamp at once',
    props: [
      plain('title', 'string', 'required', 'What the card is for.'),
      plain('note', 'ReactNode', '', 'Short line under the title.'),
      plain('prize', 'string', "'Free'", 'Printed on the last place.'),
      plain('value, defaultValue', 'number', '0', 'How many places are stamped.'),
      plain('onValueChange', '(value: number) => void', '', 'Called as each stamp lands.'),
      plain('ready', 'boolean', 'true', 'Whether the next stamp can be given now, such as once a day.'),
      number('count', 'Places on the card.', 10, 3, 15, 1),
      number('columns', 'Places next to each other.', 5, 3, 7, 1),
      number('force', 'How hard the stamp comes down.', 1, 0, 2, 0.1),
      number('skew', 'How crooked stamps land, in degrees.', 14, 0, 40, 1),
      plain('mark', 'ReactNode', 'a slice of orange', 'Your own stamp, drawn in a 100 by 100 box. It is printed in one color.'),
      plain('ink, paper', 'string', "'var(--primary)', '#fff1d2'", 'Colors of the stamp and the card.')
    ],
    usage: a => `import StampCard from '@/components/juice/stamp-card';\n\n<StampCard${lines(a)}\n  title="Seven days in a row"\n  note="Come back tomorrow for the next one"\n  value={days}\n  ready={!stampedToday}\n  onValueChange={saveDay}\n/>`,
    Demo: Loyalty
  },
  {
    slug: 'slice-wheel',
    category: 'components',
    name: 'Slice Wheel',
    about: 'A prize wheel cut from an orange. Flick it, and a leaf clicks over the seeds until it stops.',
    tip: 'Grab the slice and throw it around, or press Spin.',
    draws: 'Canvas 2D',
    idle: 'Sleeps when the wheel stands still',
    reduced: 'Goes straight to the result',
    props: [
      plain('items', 'string[]', 'required', 'One piece of fruit for each.'),
      plain('pick', '() => number', 'chance', 'Chooses where a spin ends, for example after asking your server.'),
      plain('onStop', '(index: number) => void', '', 'Called with the position of the piece it stops at.'),
      number('power', 'How hard the button spins it.', 1, 0.3, 2, 0.1),
      number('roll', 'How long it rolls before it stops.', 1, 0.3, 2.5, 0.1),
      toggle('disabled', 'Stops people from spinning it.', false),
      plain('action', 'string', "'Spin'", 'Text of the button in the middle.'),
      plain('flesh, peel', 'string', "'#ff8a1e', '#ff6a00'", 'Colors of the fruit. Try a lime or a grapefruit.')
    ],
    usage: a => `import SliceWheel from '@/components/juice/slice-wheel';\n\n<SliceWheel${lines(a)}\n  items={['Free shipping', '10% off', 'Stickers', 'Try again']}\n  onStop={index => claim(index)}\n  style={{ maxWidth: 420 }}\n/>`,
    Demo: Prizes
  },
  {
    slug: 'fruit-sticker',
    category: 'micro',
    name: 'Fruit Sticker',
    about: 'A badge like the stickers on fruit. Take it by the edge and peel it off to dismiss it.',
    tip: 'Pull the edge slowly across, then let go early to stick it back.',
    draws: 'HTML and CSS',
    idle: 'Sleeps when nobody touches it',
    reduced: 'Follows your finger, then disappears at once',
    props: [
      plain('children', 'ReactNode', 'required', 'What is printed on it.'),
      plain('onPeel', '() => void', '', 'Called when the sticker is off.'),
      plain('stuck', 'boolean', '', 'Whether it is stuck on, when you control it.'),
      plain('label', 'string', "'Peel off the sticker'", 'Name of the button that keyboards and screen readers use.'),
      number('lift', 'How far the edge lifts when someone points at it, in pixels.', 16, 0, 40, 1),
      number('grip', 'Share that has to be peeled before it lets go.', 0.5, 0.2, 1, 0.05),
      plain('radius', 'number | string', "'50%'", 'Rounds the corners. The default makes an oval.'),
      plain('color, back', 'string', "'var(--primary)', '#efe9dc'", 'Colors of the front and the sticky side.')
    ],
    usage: a => `import FruitSticker from '@/components/juice/fruit-sticker';\n\n<FruitSticker${a} onPeel={() => hideForever('spring-sale')}>\n  <span className="px-8 py-4">20% off</span>\n</FruitSticker>`,
    Demo: Ripe
  },
  {
    slug: 'splat-frame',
    category: 'components',
    name: 'Splat Frame',
    about: 'Puts a picture inside a splash of juice. It lands with a splat, wobbles when brushed and drips while you look.',
    tip: 'Brush along the rim, stay for the drips, then click it.',
    draws: 'HTML and SVG',
    idle: 'Sleeps when the juice is still',
    reduced: 'Shows the splash at rest',
    props: [
      plain('children', 'ReactNode', 'required', 'What is inside, such as a picture or a video. Give the frame a height.'),
      number('arms', 'How many arms the splash has.', 11, 5, 20, 1),
      number('mess', 'How uneven it is.', 0.5, 0, 1, 0.05),
      number('rim', 'Width of the juice around the picture, in pixels.', 13, 0, 40, 1),
      number('wobble', 'How much it wobbles.', 1, 0, 2, 0.1),
      number('drip', 'How far drips run down, in pixels.', 46, 0, 140, 2),
      number('seed', 'Another number makes another splash.', 3, 1, 40, 1, 'Splash'),
      plain('color', 'string', "'var(--primary)'", 'Color of the juice.')
    ],
    usage: a => `import SplatFrame from '@/components/juice/splat-frame';\n\n<SplatFrame${a} style={{ width: 420, height: 320 }}>\n  <img src="/team/noor.jpg" alt="Noor at the press" className="h-full w-full object-cover" />\n</SplatFrame>`,
    Demo: Splash
  },
  {
    slug: 'fruit-crate',
    category: 'components',
    name: 'Fruit Crate',
    about: 'Tags, links or chips that tumble into a crate and pile up. Pick one up and throw it.',
    tip: 'Throw a few around. A short press still works as a click.',
    draws: 'HTML',
    idle: 'Sleeps when the pile lies still',
    reduced: 'Lays everything out in rows',
    props: [
      plain('children', 'ReactNode', 'required', 'What goes in the crate, such as links or buttons. Round ends fit together best.'),
      number('height', 'Height of the crate in pixels.', 340, 160, 520, 10),
      number('weight', 'Strength of gravity.', 1, 0.1, 2.5, 0.1),
      number('bounce', 'How much things bounce.', 0.22, 0, 0.8, 0.02),
      number('grip', 'How rough things are. Rough ones pile up higher.', 0.5, 0, 1, 0.05),
      toggle('bare', 'Leaves out the crate, so only the pile is left.', false),
      plain('wood', 'string', "'#b9753c'", 'Color of the wood.')
    ],
    usage: a => `import FruitCrate from '@/components/juice/fruit-crate';\n\n<FruitCrate${a}>\n  {tags.map(tag => (\n    <a key={tag.slug} href={\`/tags/\${tag.slug}\`} className="rounded-full bg-orange-400 px-5 py-3">\n      {tag.name}\n    </a>\n  ))}\n</FruitCrate>`,
    Demo: Crate
  },
  {
    slug: 'last-piece',
    category: 'micro',
    name: 'Last Piece',
    about: 'Progress as a jigsaw. Pieces fly in and click into place until the picture is whole.',
    tip: 'Add a few pieces, finish the picture, then lift a piece with your pointer.',
    draws: 'SVG',
    idle: 'Nothing runs between pieces',
    reduced: 'Lays pieces down at once',
    props: [
      plain('value', 'number', 'required', 'Progress from 0 to 100. The last piece waits for 100.'),
      plain('src, alt', 'string', 'required', 'The picture, and what is in progress.'),
      number('columns', 'Pieces from left to right.', 7, 2, 12, 1),
      number('rows', 'Pieces from top to bottom.', 4, 2, 8, 1),
      number('ratio', 'Width divided by height.', 1.6, 0.8, 2.4, 0.1),
      number('toss', 'How far away pieces come from.', 1, 0, 2, 0.1),
      number('seed', 'Another number cuts and shuffles it another way.', 5, 1, 40, 1, 'Cut')
    ],
    usage: a => `import LastPiece from '@/components/juice/last-piece';\n\n<LastPiece${a} src="/covers/album.jpg" alt="Uploading your album" value={percent} />`,
    Demo: Jigsaw
  },
  {
    slug: 'fizz-type',
    category: 'text',
    name: 'Fizz Type',
    about: 'A headline in sparkling water. Bubbles gather on the letters, let go and race each other up.',
    tip: 'Stir with your pointer, then knock on the glass with a click.',
    draws: 'Canvas 2D over real text',
    idle: 'Stops when off screen',
    reduced: 'Draws bubbles that stay put',
    props: [
      plain('children', 'string', 'required', 'The text. It stays real text, so it can be selected and read aloud.'),
      number('amount', 'How many bubbles cling to a headline of 110 pixels. Larger text gets more.', 210, 0, 400, 10),
      number('size', 'Radius of the largest bubble in pixels, on a headline of 110 pixels.', 8, 2, 20, 0.5),
      number('speed', 'How fast bubbles grow and rise.', 1, 0.2, 3, 0.1),
      number('reach', 'How far the pointer stirs, in pixels.', 70, 0, 200, 5),
      plain('bubble', 'string', "'currentColor'", 'Color of the bubbles.')
    ],
    usage: a => `import FizzType from '@/components/juice/fizz-type';\n\n<h1>\n  <FizzType${a}>Sparkling</FizzType>\n</h1>`,
    Demo: Fizz
  },
  {
    slug: 'bottle-shelf',
    category: 'backgrounds',
    name: 'Bottle Shelf',
    about: 'Shelves of juice with a lamp behind them. The light follows the pointer, and bottles wobble when you brush past.',
    tip: 'Move slowly to look through the glass, sweep quickly to rattle it, and click to knock on a shelf.',
    draws: 'WebGL 2',
    idle: 'Stops when off screen',
    reduced: 'Draws one still frame',
    props: [
      number('size', 'Space for one bottle in pixels.', 92, 50, 180, 2),
      number('glow', 'Brightness of the lamp behind the shelves.', 1, 0, 2, 0.05),
      number('reach', 'How far the light reaches, in pixels.', 330, 120, 800, 10),
      number('tipsy', 'How easily bottles wobble.', 1, 0, 2, 0.1),
      number('fill', 'How full the bottles are.', 0.78, 0, 1, 0.02),
      plain('colors', 'string[]', 'eight juices', 'Up to eight juices.'),
      plain('wood, light', 'string', "'#9a5d2f', '#ffe2b0'", 'Colors of the shelves and the lamp.')
    ],
    usage: a => `import BottleShelf from '@/components/juice/bottle-shelf';\n\n<BottleShelf${a} style={{ height: 520 }}>\n  <h1>Your headline</h1>\n</BottleShelf>`,
    Demo: ({ settings, small }) => <BottleShelf {...settings} {...(small && { size: 58, reach: 210 })} className="demo-fill" />
  }
];
