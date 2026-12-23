import { number, plain, toggle, type Entry } from './entry';
import { PRINTS } from './prints';
import { ALBUMS } from './albums';
import TopographicField from '@/components/juice/topographic-field';
import GlassCaustics from '@/components/juice/glass-caustics';
import VariablePulse from '@/components/juice/variable-pulse';
import EditorialReveal from '@/components/juice/editorial-reveal';
import DiffText from '@/components/juice/diff-text';
import KineticCaption from '@/components/juice/kinetic-caption';
import MorphingCheckout from '@/components/juice/morphing-checkout';
import ElasticDock from '@/components/juice/elastic-dock';
import StackedNotifications from '@/components/juice/stacked-notifications';
import FluidStepper from '@/components/juice/fluid-stepper';
import DragToConfirm from '@/components/juice/drag-to-confirm';
import SmartSkeleton from '@/components/juice/smart-skeleton';
import InfiniteCanvas from '@/components/juice/infinite-canvas';

const contactSheet = ALBUMS.flatMap(({ src, title }, i) => [{ src, alt: title }, PRINTS[i]]);

export const STUDIO: Entry[] = [
  {
    slug: 'topographic-field',
    name: 'Topographic Field',
    category: 'backgrounds',
    about: 'Stacked elevation bands with cut edges and moving ridge shadows.',
    tip: 'Move the pointer to raise the terrain.',
    draws: 'WebGL 2',
    idle: 'Stops off screen',
    reduced: 'Still frame',
    props: [
      toggle('interactive', 'Follow the pointer.', true),
      toggle('paused', 'Hold the current frame.', false),
      plain('tint', 'string', 'var(--primary)', 'Main light color, as a CSS color.'),
      number('scale', 'Spatial frequency. Higher values show finer details.', 1, 0.4, 3, 0.05),
      number('speed', 'Animation rate.', 1, 0, 3, 0.05),
      number('intensity', 'Blend with the page background.', 1, 0, 1, 0.05),
    ],
    usage: (a) =>
      `import TopographicField from '@/components/juice/topographic-field';\n\n<TopographicField${a} style={{height:360}} />`,
    Demo: ({ settings }) => <TopographicField {...settings} className="demo-fill" />,
  },
  {
    slug: 'glass-caustics',
    name: 'Glass Caustics',
    category: 'backgrounds',
    about: 'Refracted ribbons cross a deep pool of colored light.',
    tip: 'Move across the surface to bend the light.',
    draws: 'WebGL 2',
    idle: 'Stops off screen',
    reduced: 'Still frame',
    props: [
      toggle('interactive', 'Follow the pointer.', true),
      toggle('paused', 'Hold the current frame.', false),
      plain('tint', 'string', 'var(--primary)', 'Main light color, as a CSS color.'),
      number('scale', 'Spatial frequency. Higher values show finer details.', 1, 0.4, 3, 0.05),
      number('speed', 'Animation rate.', 1, 0, 3, 0.05),
      number('intensity', 'Blend with the page background.', 1, 0, 1, 0.05),
    ],
    usage: (a) =>
      `import GlassCaustics from '@/components/juice/glass-caustics';\n\n<GlassCaustics${a} style={{height:360}} />`,
    Demo: ({ settings }) => <GlassCaustics {...settings} className="demo-fill" />,
  },
  {
    slug: 'variable-pulse',
    name: 'Variable Pulse',
    category: 'text',
    about: 'A traveling pressure wave thickens individual letters.',
    tip: 'Trace the headline with your pointer.',
    draws: 'CSS',
    idle: 'Stops off screen',
    reduced: 'Holds the wave still',
    props: [
      toggle('drift', 'Sweep across the letters until the pointer takes over.', true),
      number('reach', 'Width of the pressure wave in letters.', 4, 1, 10, 0.5),
      plain('text', 'string', 'optional', 'Custom text.'),
    ],
    usage: (a) =>
      `import VariablePulse from '@/components/juice/variable-pulse';\n\n<VariablePulse${a} />`,
    Demo: ({ settings }) => (
      <div className="demo-center studio-preview">
        <VariablePulse {...settings} />
      </div>
    ),
  },
  {
    slug: 'editorial-reveal',
    name: 'Editorial Reveal',
    category: 'text',
    about: 'Lines of display type rise through individual masks.',
    tip: 'Click the cover to replay.',
    draws: 'CSS',
    idle: 'Event driven',
    reduced: 'Instant transitions',
    props: [
      number('delay', 'Delay between lines in milliseconds.', 100, 0, 300, 10),
      plain('lines', 'string[]', 'optional', 'One string per line, with the final line set in italics.'),
    ],
    usage: (a) =>
      `import EditorialReveal from '@/components/juice/editorial-reveal';\n\n<EditorialReveal${a} />`,
    Demo: ({ settings }) => (
      <div className="demo-center studio-preview">
        <EditorialReveal {...settings} />
      </div>
    ),
  },
  {
    slug: 'diff-text',
    name: 'Diff Text',
    category: 'text',
    about: 'Changed characters roll into place while matches stay anchored.',
    tip: 'Click the price to cycle values.',
    draws: 'CSS',
    idle: 'Event driven',
    reduced: 'Instant transitions',
    props: [
      number('duration', 'Roll time per character, in milliseconds.', 450, 100, 1200, 50),
      plain('values', 'string[]', 'optional', 'Values to cycle through, in order.'),
    ],
    usage: (a) => `import DiffText from '@/components/juice/diff-text';\n\n<DiffText${a} />`,
    Demo: ({ settings }) => (
      <div className="demo-center studio-preview">
        <DiffText {...settings} />
      </div>
    ),
  },
  {
    slug: 'kinetic-caption',
    name: 'Kinetic Caption',
    category: 'text',
    about: 'Word highlights follow a playback clock.',
    tip: 'Play the phrase or scrub to a word.',
    draws: 'CSS',
    idle: 'Event driven',
    reduced: 'Instant transitions',
    props: [
      number('bpm', 'Words played per minute.', 110, 60, 200, 5),
      plain('text', 'string', 'optional', 'Custom text.'),
      plain(
        'seconds',
        'number',
        'optional',
        'Supply a playback time to replace the built-in transport.',
      ),
    ],
    usage: (a) =>
      `import KineticCaption from '@/components/juice/kinetic-caption';\n\n<KineticCaption${a} />`,
    Demo: ({ settings }) => (
      <div className="demo-center studio-preview">
        <KineticCaption {...settings} />
      </div>
    ),
  },
  {
    slug: 'morphing-checkout',
    name: 'Morphing Checkout',
    category: 'micro',
    about: 'A payment button contracts into a spinner and opens into a checkmark.',
    tip: 'Simulate a purchase. No transaction is made.',
    draws: 'CSS',
    idle: 'Event driven',
    reduced: 'Instant transitions',
    props: [
      number(
        'duration',
        'Simulated processing time in milliseconds when onPay is omitted.',
        1500,
        500,
        4000,
        100,
      ),
      plain('label', 'string', 'optional', 'Button text before payment.'),
      plain(
        'onPay',
        '()=>Promise<void>',
        'optional',
        'Return a promise that resolves on success or rejects to show Retry.',
      ),
    ],
    usage: (a) =>
      `import MorphingCheckout from '@/components/juice/morphing-checkout';\n\n<MorphingCheckout${a} />`,
    Demo: ({ settings }) => (
      <div className="demo-center studio-preview">
        <MorphingCheckout {...settings} />
      </div>
    ),
  },
  {
    slug: 'elastic-dock',
    name: 'Elastic Dock',
    category: 'components',
    about: 'Enamel app tiles swell beneath the cursor.',
    tip: 'Hover or focus a tile to magnify nearby apps.',
    draws: 'CSS',
    idle: 'Event driven',
    reduced: 'Instant transitions',
    props: [
      number('zoom', 'Maximum magnification of the closest tile.', 1.6, 1, 2, 0.05),
      plain(
        'items',
        'string[]',
        'optional',
        'Short tile labels or symbols, ordered from left to right.',
      ),
      plain('onSelect', '(index:number)=>void', 'optional', 'Receives the activated tile index.'),
    ],
    usage: (a) => `import ElasticDock from '@/components/juice/elastic-dock';\n\n<ElasticDock${a} />`,
    Demo: ({ settings }) => (
      <div className="demo-center studio-preview">
        <ElasticDock {...settings} />
      </div>
    ),
  },
  {
    slug: 'stacked-notifications',
    name: 'Stacked Notifications',
    category: 'components',
    about: 'A compressed inbox fans open for individual dismissal.',
    tip: 'Expand the stack, then swipe a card or use its close button.',
    draws: 'CSS',
    idle: 'Event driven',
    reduced: 'Instant transitions',
    props: [
      number('gap', 'Vertical separation of the cards in pixels.', 10, 4, 18, 1),
      plain(
        'onDismiss',
        '(index: number) => void',
        'optional',
        'Receives the original index when a message is dismissed.',
      ),
      plain('messages', 'string[]', 'optional', 'Messages, starting with the top card.'),
    ],
    usage: (a) =>
      `import StackedNotifications from '@/components/juice/stacked-notifications';\n\n<StackedNotifications${a} />`,
    Demo: ({ settings }) => (
      <div className="demo-center studio-preview">
        <StackedNotifications {...settings} />
      </div>
    ),
  },
  {
    slug: 'fluid-stepper',
    name: 'Fluid Stepper',
    category: 'components',
    about: 'A sliding halo on a progress rail joins the steps of a flow.',
    tip: 'Choose a stage to advance or revisit it.',
    draws: 'CSS',
    idle: 'Event driven',
    reduced: 'Instant transitions',
    props: [
      number('duration', 'Travel time in milliseconds.', 480, 100, 1200, 20),
      plain('initial', 'number', '0', 'Zero-based starting step.'),
      plain('steps', 'string[]', 'optional', 'Stage labels in order.'),
      plain('onChange', '(index:number)=>void', 'optional', 'Runs when a stage is selected.'),
    ],
    usage: (a) =>
      `import FluidStepper from '@/components/juice/fluid-stepper';\n\n<FluidStepper initial={1}${a} />`,
    Demo: ({ settings }) => (
      <div className="demo-center studio-preview">
        <FluidStepper initial={1} {...settings} />
      </div>
    ),
  },
  {
    slug: 'drag-to-confirm',
    name: 'Drag to Confirm',
    category: 'micro',
    about: 'A sliding latch fills its track before releasing.',
    tip: 'Drag to the end or press End to confirm.',
    draws: 'CSS',
    idle: 'Event driven',
    reduced: 'Instant transitions',
    props: [
      number('threshold', 'Percentage of the track required before release.', 96, 80, 100, 1),
      plain('onConfirm', '()=>void', 'optional', 'Called once when the latch opens.'),
    ],
    usage: (a) =>
      `import DragToConfirm from '@/components/juice/drag-to-confirm';\n\n<DragToConfirm${a} />`,
    Demo: ({ settings }) => (
      <div className="demo-center studio-preview">
        <DragToConfirm {...settings} />
      </div>
    ),
  },
  {
    slug: 'smart-skeleton',
    name: 'Smart Skeleton',
    category: 'components',
    about: 'A light sweep resolves into the final layout without shifting it.',
    tip: 'Replay the loading sequence.',
    draws: 'CSS',
    idle: 'Event driven',
    reduced: 'Instant transitions',
    props: [
      number('duration', 'Time until the demo resolves, in milliseconds.', 1400, 300, 3500, 100),
      plain(
        'loading',
        'boolean',
        'optional',
        'Set explicitly to control loading and hide the replay button.',
      ),
      plain(
        'children',
        'React.ReactNode',
        'optional',
        'The final content, kept in the layout during loading.',
      ),
    ],
    usage: (a) =>
      `import SmartSkeleton from '@/components/juice/smart-skeleton';\n\n<SmartSkeleton${a} />`,
    Demo: ({ settings }) => (
      <div className="demo-center studio-preview">
        <SmartSkeleton {...settings} />
      </div>
    ),
  },
  {
    slug: 'infinite-canvas',
    name: 'Infinite Canvas',
    category: 'components',
    about: 'A repeating atlas of prints on a dotted worktable.',
    tip: 'Drag or use the arrow keys. Click the percentage to reset.',
    draws: 'CSS',
    idle: 'Event driven',
    reduced: 'Instant transitions',
    props: [
      number('size', 'Grid spacing at 100% zoom, in pixels.', 120, 80, 180, 5),
      plain('images', 'Slide[]', 'optional', 'Array of { src, alt } objects.'),
    ],
    usage: (a) =>
      `import InfiniteCanvas from '@/components/juice/infinite-canvas';\n\n<InfiniteCanvas${a} images={[{src:"/photo.jpg",alt:"Landscape"},{src:"/coast.jpg",alt:"Coast"}]} />`,
    Demo: ({ settings }) => (
      <div className="demo-center studio-preview">
        <InfiniteCanvas {...settings} images={contactSheet} />
      </div>
    ),
  },
];
