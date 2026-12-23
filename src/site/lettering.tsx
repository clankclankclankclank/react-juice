import { useState } from 'react';
import MagnetWords from '@/components/juice/magnet-words';
import PressProof from '@/components/juice/press-proof';
import SwellType from '@/components/juice/swell-type';
import Sundial from '@/components/juice/sundial';
import TideLine from '@/components/juice/tide-line';
import Typebars from '@/components/juice/typebars';
import { number, plain, toggle, type Entry, type Settings } from './entry';
import { useCycle } from './text';

const LETTER = 'Dear landlord,\nthe tap still drips. I have named the drip. We are friends now.';

function Tide({ settings, small }: { settings: Settings; small?: boolean }) {
  const [step] = useCycle(4, 2400);
  const [raised, setRaised] = useState(6200);
  if (small) return <div className="demo-center"><TideLine {...settings} level={[0.3, 0.55, 0.8, 0.5][step]} className="demo-title">High tide</TideLine></div>;
  return (
    <div className="demo-center">
      <div className="demo-control">
        <TideLine {...settings} level={(settings.level as number) * (raised / 6200)} className="demo-title">High tide</TideLine>
        <p className="demo-score">${raised.toLocaleString('en-US')} raised for the harbour wall</p>
        <button type="button" className="button" disabled={raised >= 11000} onClick={() => setRaised(n => n + 1200)}>Give $1,200</button>
      </div>
    </div>
  );
}

// The small cards start over every few seconds, so there is always something to see.
function Proof({ settings, small }: { settings: Settings; small?: boolean }) {
  const [step] = useCycle(small ? 2 : 1, 3600);
  return <div className="demo-center"><PressProof key={step} {...settings} className="demo-title">{small ? 'Fresh ink' : 'Hot off the press'}</PressProof></div>;
}

function Letter({ settings, small }: { settings: Settings; small?: boolean }) {
  const [step] = useCycle(small ? 2 : 1, 6500);
  return <div className="demo-center"><p className="demo-letter"><Typebars key={step} {...settings}>{small ? 'Dear landlord,\nthe tap still drips.' : LETTER}</Typebars></p></div>;
}

const Swell = ({ settings }: { settings: Settings }) => (
  <div className="demo-center"><SwellType {...settings} className="demo-title demo-swell">in motion.</SwellType></div>
);

export const LETTERING: Entry[] = [
  {
    slug: 'swell-type',
    category: 'text',
    name: 'Swell Type',
    about: 'Letters ride a slow wave while one band of color runs through all of them.',
    tip: 'Move across the word to lift the letters near you.',
    draws: 'HTML',
    idle: 'Stops when it leaves the screen',
    reduced: 'Shows the colored word, still',
    props: [
      plain('children', 'string', 'required', 'The text. Keep it to a few words on one line.'),
      number('swell', 'Height of the wave, as a share of the font size.', 0.05, 0, 0.3, 0.01),
      number('waves', 'How tightly the wave is packed.', 1, 0.2, 3, 0.1),
      number('speed', 'Speed of the wave and the color.', 1, 0, 4, 0.1),
      toggle('interactive', 'Lets the pointer lift the letters near it.', true),
      plain('colors', 'string[]', 'your text color, iris, pink, peach', 'Colors that run through the letters, in order.')
    ],
    usage: a => `import SwellType from '@/components/juice/swell-type';\n\n<h1>\n  Components <SwellType${a}>in motion.</SwellType>\n</h1>`,
    Demo: Swell
  },
  {
    slug: 'press-proof',
    category: 'text',
    name: 'Press Proof',
    about: 'A headline printed from three ink plates that slide into line.',
    tip: 'Brush across the words to knock the plates loose again.',
    draws: 'HTML',
    idle: 'Nothing runs once the plates line up',
    reduced: 'Shows the finished print',
    props: [
      plain('children', 'string', 'required', 'The text.'),
      number('spread', 'How far apart the plates start, as a share of the font size.', 0.22, 0, 0.6, 0.02),
      number('speed', 'How quickly the plates slide into line.', 1, 0.2, 3, 0.1),
      number('knock', 'How hard the pointer knocks them out of line. 0 leaves them alone.', 1, 0, 3, 0.1),
      plain('inks', '[string, string, string]', 'from the page', 'Three ink colors. By default they suit light and dark pages.')
    ],
    usage: a => `import PressProof from '@/components/juice/press-proof';\n\n<h1>\n  <PressProof${a}>Hot off the press</PressProof>\n</h1>`,
    Demo: Proof
  },
  {
    slug: 'typebars',
    category: 'text',
    name: 'Typebars',
    about: 'Text struck by a tired typewriter, with uneven letters and mistakes typed over.',
    tip: 'Press the restart button to type it again. Raise mistakes for a worse typist.',
    draws: 'HTML',
    idle: 'Nothing runs once it is typed',
    reduced: 'Shows the finished text',
    props: [
      plain('children', 'string', 'required', 'The text. Line breaks are kept.'),
      number('speed', 'Letters struck each second.', 13, 2, 40, 1),
      number('mistakes', 'How often a wrong key gets hit and typed over.', 0.25, 0, 1, 0.05),
      number('wear', 'How uneven the letters sit.', 0.6, 0, 1, 0.05),
      number('seed', 'Each number gives different mistakes and marks.', 1, 1, 40, 1),
      toggle('guide', 'Shows the metal guide where the next letter will land.', true),
      plain('delay', 'number', '0.2', 'Seconds to wait before the first key.'),
      plain('onDone', '() => void', 'none', 'Called after the last letter.')
    ],
    usage: a => `import Typebars from '@/components/juice/typebars';\n\n<p>\n  <Typebars${a}>Dear landlord, the tap still drips.</Typebars>\n</p>`,
    Demo: Letter
  },
  {
    slug: 'tide-line',
    category: 'text',
    name: 'Tide Line',
    about: 'Letters filled with real sloshing water. Use it for a goal, a download or a wave hello.',
    tip: 'Stir the water with your pointer, then give some money and watch the level rise.',
    draws: 'Canvas 2D',
    idle: 'Stops when off screen',
    reduced: 'Shows still water at the right level',
    props: [
      plain('children', 'string', 'required', 'The text.'),
      number('level', 'How full the letters are.', 0.55, 0, 1, 0.01),
      number('waves', 'Height of the waves that run by themselves.', 0.4, 0, 1, 0.05),
      number('splash', 'How much the water splashes when the pointer stirs it.', 0.6, 0, 1, 0.05),
      plain('color', 'string', "'var(--primary)'", 'Color of the water.'),
      plain('empty', 'string', 'faded text color', 'Color of the empty part of the letters.')
    ],
    usage: a => `import TideLine from '@/components/juice/tide-line';\n\n<h2>\n  <TideLine${a.replace(/ level=\S+/, '')} level={raised / goal}>High tide</TideLine>\n</h2>`,
    Demo: Tide
  },
  {
    slug: 'magnet-words',
    category: 'text',
    name: 'Magnet Words',
    about: 'A headline made of fridge magnets that people can pick up, throw and shove around.',
    tip: 'Drag a word into the others. They slide back into the sentence after a moment.',
    draws: 'HTML',
    idle: 'Nothing runs until a word moves',
    reduced: 'Words can be moved, and go back at once',
    props: [
      plain('children', 'string', 'required', 'The sentence. Each word becomes a magnet.'),
      number('tilt', 'How crookedly the words are stuck on, in degrees.', 2.5, 0, 12, 0.5),
      number('tidy', 'Seconds before moved words slide back. 0 leaves them where they land.', 3, 0, 15, 0.5),
      number('slide', 'How far a thrown word slides.', 0.5, 0, 1, 0.05),
      plain('color', 'string', "'var(--foreground)'", 'Color of the magnets.'),
      plain('ink', 'string', "'var(--background)'", 'Color of the words.')
    ],
    usage: a => `import MagnetWords from '@/components/juice/magnet-words';\n\n<h1>\n  <MagnetWords${a}>Please buy more oat milk</MagnetWords>\n</h1>`,
    Demo: ({ settings, small }) => <div className="demo-center"><MagnetWords {...settings} className="demo-magnets">{small ? 'we need more milk' : 'someone ate my moon cheese and I will find them'}</MagnetWords></div>
  },
  {
    slug: 'sundial',
    category: 'text',
    name: 'Sundial',
    about: 'Letters that stand up and cast a long shadow, with your pointer as the sun.',
    tip: 'Move your pointer around the word. Without one, the sun crosses the sky by itself.',
    draws: 'CSS',
    idle: 'Nothing runs while your pointer is still',
    reduced: 'Shows an afternoon shadow, and still follows the pointer',
    props: [
      plain('children', 'ReactNode', 'required', 'The text.'),
      number('length', 'Longest shadow, as a share of the font size.', 0.9, 0.1, 2, 0.05),
      number('speed', 'How fast the sun crosses the sky by itself. 0 holds it still.', 1, 0, 5, 0.1),
      toggle('follow', 'Lets the pointer be the sun.', true),
      plain('color', 'string', "'var(--primary)'", 'Color of the shadow where it leaves the letters.'),
      plain('ground', 'string', "'var(--background)'", 'Color behind the text, which the shadow fades into.')
    ],
    usage: a => `import Sundial from '@/components/juice/sundial';\n\n<h1>\n  <Sundial${a}>Long afternoon</Sundial>\n</h1>`,
    Demo: ({ settings, small }) => <div className="demo-center"><Sundial {...settings} {...(small && { follow: false, speed: 2.2 })} className="demo-title">{small ? 'Noon' : 'Afternoon'}</Sundial></div>
  }
];
