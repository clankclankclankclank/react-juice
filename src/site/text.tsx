import { useEffect, useState } from 'react';
import DustCover from '@/components/juice/dust-cover';
import FlipDots from '@/components/juice/flip-dots';
import InkMark from '@/components/juice/ink-mark';
import KeptLetters from '@/components/juice/kept-letters';
import SatinStitch from '@/components/juice/satin-stitch';
import { number, plain, toggle, type Entry } from './entry';

/** Steps through a list on a timer, so small previews have something to show. */
export function useCycle(length: number, every: number) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setStep(s => (s + 1) % length), every);
    return () => clearInterval(timer);
  }, [length, every]);
  return [step, setStep] as const;
}

const WORDS = ['Sign', 'Design', 'Redesign', 'Redesigned', 'Resigned', 'Signed'];
const BOARD = ['Gate 14\nBoarding', 'Gate 27\nOn time', 'Gate 03\nLast call'];

export const TEXT: Entry[] = [
  {
    slug: 'kept-letters',
    category: 'text',
    name: 'Kept Letters',
    about: 'Text that changes by sliding the letters it can keep and swapping only the rest.',
    tip: 'It moves on by itself. Click the word to hurry it, even halfway through a change.',
    draws: 'HTML',
    idle: 'Nothing runs between changes',
    reduced: 'Swaps the text at once',
    props: [
      plain('children', 'string', 'required', 'One line of text. Change it to start the animation.'),
      number('duration', 'Length of the change in milliseconds.', 620, 200, 2000, 20),
      number('stagger', 'Delay between one new letter and the next, in milliseconds.', 22, 0, 120, 2),
      number('travel', 'How far letters travel in and out, as a share of the font size.', 0.55, 0, 1.5, 0.05),
      toggle('tint', 'New letters arrive in the primary color and cool down to the text color.', true)
    ],
    usage: a => `import KeptLetters from '@/components/juice/kept-letters';\n\n<button>\n  <KeptLetters${a}>{saved ? 'Saved' : 'Save changes'}</KeptLetters>\n</button>`,
    Demo: function Demo({ settings }) {
      const [step, setStep] = useCycle(WORDS.length, 2200);
      return (
        <div className="demo-center" onClick={() => setStep(s => (s + 1) % WORDS.length)}>
          <KeptLetters {...settings} className="demo-title">{WORDS[step]}</KeptLetters>
        </div>
      );
    }
  },
  {
    slug: 'ink-mark',
    category: 'text',
    name: 'Ink Mark',
    about: 'Highlights, underlines, circles and strikes drawn over your copy with a real pen wobble.',
    tip: 'Switch to phone width. The ink follows the new line breaks.',
    draws: 'SVG',
    idle: 'Nothing runs once it is drawn',
    reduced: 'Shows the finished mark',
    props: [
      plain('kind', "'highlight' | 'underline' | 'circle' | 'strike'", "'highlight'", 'What the pen does.'),
      number('weight', 'Thickness of the pen, where 1 is the usual size.', 1, 0.4, 2, 0.1),
      number('wobble', 'How shaky the hand is.', 0.5, 0, 1, 0.05),
      number('duration', 'Time to draw one line, in milliseconds.', 520, 100, 1600, 20),
      number('seed', 'Each number gives a slightly different mark.', 1, 1, 40, 1),
      plain('delay', 'number', '0', 'Wait before drawing, in milliseconds.'),
      plain('show', 'boolean', 'when in view', 'Shows or hides the mark. Leave it out to draw on scroll.'),
      plain('color', 'string', "'var(--primary)'", 'Ink color.')
    ],
    usage: a => `import InkMark from '@/components/juice/ink-mark';\n\n<p>\n  Ship it <InkMark${a}>before lunch</InkMark>, not{' '}\n  <InkMark kind="strike"${a}>next quarter</InkMark>.\n</p>`,
    Demo: ({ settings, small }) => (
      <div className="demo-center">
        {small ? (
          <p className="demo-copy">Ship it <InkMark {...settings}>before lunch</InkMark>, not <InkMark {...settings} kind="strike" delay={900}>next quarter</InkMark>.</p>
        ) : (
          <p className="demo-copy">
            The first version was <InkMark {...settings} kind="strike" delay={300}>perfect</InkMark> small. We <InkMark {...settings} delay={900}>kept only the parts people used twice</InkMark>, gave them <InkMark {...settings} kind="circle" delay={2200}>one name</InkMark>, and shipped it <InkMark {...settings} kind="underline" delay={2900}>before lunch</InkMark>.
          </p>
        )}
      </div>
    )
  },
  {
    slug: 'flip-dots',
    category: 'text',
    name: 'Flip Dots',
    about: 'A departures board where every pixel is a disc that turns over.',
    tip: 'Brush your pointer across the board.',
    draws: 'Canvas 2D',
    idle: 'Sleeps when every dot has landed',
    reduced: 'Shows the new message at once',
    props: [
      plain('children', 'string', 'required', 'Letters, numbers and common signs. Use \\n for more lines.'),
      number('columns', 'Fewest columns on the board. It grows to fit the message.', 0, 0, 120, 2),
      number('margin', 'Empty dots around the message.', 2, 0, 8, 1),
      number('dot', 'Size of each dot compared to its slot.', 0.84, 0.3, 1, 0.02),
      number('flip', 'Time one dot takes to turn over, in milliseconds.', 320, 60, 1200, 20),
      number('stagger', 'Wait between one column and the next, in milliseconds.', 16, 0, 60, 1),
      toggle('pointer', 'Lets the pointer brush dots over.', true),
      plain('color', 'string', "'var(--primary)'", 'Color of a dot that is on.'),
      plain('off', 'string', "'var(--muted)'", 'Color of a dot that is off.')
    ],
    usage: a => `import FlipDots from '@/components/juice/flip-dots';\n\n<FlipDots${a}>{\`Gate 14\\nBoarding\`}</FlipDots>`,
    Demo: function Demo({ settings, small }) {
      const [step] = useCycle(BOARD.length, 3600);
      return (
        <div className="demo-center">
          <FlipDots {...settings} columns={Math.max(settings.columns as number, 52)} style={{ width: small ? '88%' : 'min(860px, 88%)' }}>{BOARD[step]}</FlipDots>
        </div>
      );
    }
  },
  {
    slug: 'satin-stitch',
    category: 'text',
    name: 'Satin Stitch',
    about: 'Embroiders your text one stitch at a time, with thread that shines as you pass.',
    tip: 'Move across the text to shift the light. Restart to watch it sew.',
    draws: 'Canvas 2D',
    idle: 'Sleeps when sewn',
    reduced: 'Shows it finished',
    props: [
      plain('children', 'string', 'required', 'The text. It stays real text, so it can be selected and read aloud.'),
      number('thread', 'Thickness of the thread in pixels.', 2.4, 1.2, 6, 0.2),
      number('angle', 'Direction of the stitches in degrees.', -58, -90, 90, 2),
      number('stitch', 'Longest stitch in pixels.', 34, 8, 90, 2, 'Stitch length'),
      number('sheen', 'How much the thread shines.', 0.7, 0, 1, 0.05),
      number('duration', 'Time to sew the whole text, in seconds.', 2.4, 0, 8, 0.2),
      plain('color', 'string', "'var(--primary)'", 'Thread color.')
    ],
    usage: a => `import SatinStitch from '@/components/juice/satin-stitch';\n\n<h1>\n  <SatinStitch${a}>Handmade</SatinStitch>\n</h1>`,
    Demo: ({ settings, small }) => (
      <div className="demo-center">
        <SatinStitch {...settings} thread={small ? 1.8 : (settings.thread as number)} className="demo-title">Handmade</SatinStitch>
      </div>
    )
  },
  {
    slug: 'dust-cover',
    category: 'text',
    name: 'Dust Cover',
    about: 'Hides a spoiler under drifting dust that blows away from your click.',
    tip: 'Click the dust. Click the text to cover it again.',
    draws: 'Canvas 2D',
    idle: 'Stops when off screen or uncovered',
    reduced: 'Holds the dust still and swaps at once',
    props: [
      plain('children', 'ReactNode', 'required', 'What to hide. It can wrap over several lines.'),
      plain('open, defaultOpen', 'boolean', 'false', 'Whether the text is showing.'),
      plain('onOpenChange', '(open: boolean) => void', '', 'Called when someone uncovers or covers it.'),
      plain('label', 'string', "'Hidden text'", 'Name of the button for screen readers.'),
      number('density', 'Amount of dust.', 1, 0.2, 2.5, 0.1),
      number('grain', 'Size of each grain in pixels.', 1.4, 0.6, 4, 0.1),
      number('drift', 'How restless the dust is while it waits.', 1, 0, 4, 0.1),
      number('force', 'How hard a click blows the dust away.', 1, 0.2, 3, 0.1),
      toggle('recover', 'Lets people cover the text again.', true)
    ],
    usage: a => `import DustCover from '@/components/juice/dust-cover';\n\n<p>\n  In the last chapter, <DustCover${a}>the lighthouse keeper wrote the letters</DustCover>.\n</p>`,
    Demo: ({ settings }) => (
      <div className="demo-center">
        <p className="demo-copy">In the last chapter we learn that <DustCover {...settings}>the lighthouse keeper wrote every one of the letters</DustCover>.</p>
      </div>
    )
  }
];
