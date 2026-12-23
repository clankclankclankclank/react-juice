import { number, toggle, plain, type Entry } from './entry';
import PhotonLoop from '@/components/juice/photon-loop';
import SaltFlats from '@/components/juice/salt-flats';
import VectorRush from '@/components/juice/vector-rush';
import VelvetOrbs from '@/components/juice/velvet-orbs';
import ContourDrift from '@/components/juice/contour-drift';
import GlassFocus from '@/components/juice/glass-focus';
import RibbonType from '@/components/juice/ribbon-type';
import PrismSplit from '@/components/juice/prism-split';
import InkGauge from '@/components/juice/ink-gauge';
import SignalDecode from '@/components/juice/signal-decode';
import StarDust from '@/components/juice/star-dust';
import UndoWindow from '@/components/juice/undo-window';
import PullTag from '@/components/juice/pull-tag';
import { useState } from 'react';
import type { Settings } from './entry';
import ElasticLink from '@/components/juice/elastic-link';
import QuietMeter from '@/components/juice/quiet-meter';
import Daybreak from '@/components/juice/daybreak';
import HueFoundry from '@/components/juice/hue-foundry';
import NestedPaths from '@/components/juice/nested-paths';
import { LANDS } from './pictures';
import SlidingFrames from '@/components/juice/sliding-frames';
import OrbitBreakdown from '@/components/juice/orbit-breakdown';
function ArchiveDemo({ settings }: { settings: Settings }) {
  const [archived, complete] = useState(false);
  return archived ? (
    <button className="button" onClick={() => complete(false)}>
      Archived · Restore
    </button>
  ) : (
    <UndoWindow {...settings} onCommit={() => complete(true)} />
  );
}
function TagDemo({ settings }: { settings: Settings }) {
  const [removed, set] = useState(false);
  return (
    <div className="demo-center">
      {removed ? (
        <button className="button" onClick={() => set(false)}>
          ↶ Restore tag
        </button>
      ) : (
        <PullTag {...settings} label="Design" onRemove={() => set(true)} />
      )}
    </div>
  );
}
export const EDITIONS: Entry[] = [
  {
    slug: 'photon-loop',
    name: 'Photon Loop',
    category: 'backgrounds',
    about: 'A twisting halo splits into iridescent filaments as it turns toward your pointer.',
    tip: 'Move across the surface to influence the scene.',
    draws: 'WebGL 2',
    idle: 'Stops when off screen',
    reduced: 'Holds a still composition',
    props: [
      number('speed', 'Playback rate.', 1, 0.05, 3, 0.05),
      number('scale', 'Scale of the viewing area.', 1, 0.5, 2, 0.05),
      number('intensity', 'Light output.', 1, 0.2, 2, 0.05),
      toggle('interactive', 'Track the pointer.', true),
      toggle('paused', 'Hold the current frame.', false),
      plain('tint', 'string', 'var(--primary)', 'CSS light color.'),
      plain('children', 'ReactNode', '—', 'Content above the surface.')
    ],
    usage: (a) => `import PhotonLoop from '@/components/juice/photon-loop';\n\n<PhotonLoop${a} style={{height:420}}/>`,
    Demo: ({ settings }) => <PhotonLoop {...settings} style={{ width: '100%', height: '100%' }} />
  },
  {
    slug: 'salt-flats',
    name: 'Salt Flats',
    category: 'backgrounds',
    about: 'Layered ridges drift in parallax under a softly eclipsed sun.',
    tip: 'Move across the surface to influence the scene.',
    draws: 'WebGL 2',
    idle: 'Stops when off screen',
    reduced: 'Holds a still composition',
    props: [
      number('speed', 'Playback rate.', 1, 0.05, 3, 0.05),
      number('scale', 'Scale of the viewing area.', 1, 0.5, 2, 0.05),
      number('intensity', 'Light output.', 1, 0.2, 2, 0.05),
      toggle('interactive', 'Track the pointer.', true),
      toggle('paused', 'Hold the current frame.', false),
      plain('tint', 'string', 'var(--primary)', 'CSS light color.'),
      plain('children', 'ReactNode', '—', 'Content above the surface.')
    ],
    usage: (a) => `import SaltFlats from '@/components/juice/salt-flats';\n\n<SaltFlats${a} style={{height:420}}/>`,
    Demo: ({ settings }) => <SaltFlats {...settings} style={{ width: '100%', height: '100%' }} />
  },
  {
    slug: 'vector-rush',
    name: 'Vector Rush',
    category: 'backgrounds',
    about: 'Tapered lanes of light race past a steerable vanishing point.',
    tip: 'Move across the surface to influence the scene.',
    draws: 'WebGL 2',
    idle: 'Stops when off screen',
    reduced: 'Holds a still composition',
    props: [
      number('speed', 'Playback rate.', 1, 0.05, 3, 0.05),
      number('scale', 'Scale of the viewing area.', 1, 0.5, 2, 0.05),
      number('intensity', 'Light output.', 1, 0.2, 2, 0.05),
      toggle('interactive', 'Track the pointer.', true),
      toggle('paused', 'Hold the current frame.', false),
      plain('tint', 'string', 'var(--primary)', 'CSS light color.'),
      plain('children', 'ReactNode', '—', 'Content above the surface.')
    ],
    usage: (a) => `import VectorRush from '@/components/juice/vector-rush';\n\n<VectorRush${a} style={{height:420}}/>`,
    Demo: ({ settings }) => <VectorRush {...settings} style={{ width: '100%', height: '100%' }} />
  },
  {
    slug: 'velvet-orbs',
    name: 'Velvet Orbs',
    category: 'backgrounds',
    about: 'Overlapping glass bubbles refract their surroundings as they rise through a soft light field.',
    tip: 'Move across the surface to influence the scene.',
    draws: 'WebGL 2',
    idle: 'Stops when off screen',
    reduced: 'Holds a still composition',
    props: [
      number('speed', 'Playback rate.', 1, 0.05, 3, 0.05),
      number('scale', 'Scale of the viewing area.', 1, 0.5, 2, 0.05),
      number('intensity', 'Light output.', 1, 0.2, 2, 0.05),
      toggle('interactive', 'Track the pointer.', true),
      toggle('paused', 'Hold the current frame.', false),
      plain('tint', 'string', 'var(--primary)', 'CSS light color.'),
      plain('children', 'ReactNode', '—', 'Content above the surface.')
    ],
    usage: (a) => `import VelvetOrbs from '@/components/juice/velvet-orbs';\n\n<VelvetOrbs${a} style={{height:420}}/>`,
    Demo: ({ settings }) => <VelvetOrbs {...settings} style={{ width: '100%', height: '100%' }} />
  },
  {
    slug: 'contour-drift',
    name: 'Contour Drift',
    category: 'backgrounds',
    about: 'Living elevation lines bend around a moving peak, with a brighter contour every fifth level.',
    tip: 'Move across the surface to influence the scene.',
    draws: 'WebGL 2',
    idle: 'Stops when off screen',
    reduced: 'Holds a still composition',
    props: [
      number('speed', 'Playback rate.', 1, 0.05, 3, 0.05),
      number('scale', 'Scale of the viewing area.', 1, 0.5, 2, 0.05),
      number('intensity', 'Light output.', 1, 0.2, 2, 0.05),
      toggle('interactive', 'Track the pointer.', true),
      toggle('paused', 'Hold the current frame.', false),
      plain('tint', 'string', 'var(--primary)', 'CSS light color.'),
      plain('children', 'ReactNode', '—', 'Content above the surface.')
    ],
    usage: (a) =>
      `import ContourDrift from '@/components/juice/contour-drift';\n\n<ContourDrift${a} style={{height:420}}/>`,
    Demo: ({ settings }) => <ContourDrift {...settings} style={{ width: '100%', height: '100%' }} />
  },
  {
    slug: 'glass-focus',
    name: 'Glass Focus',
    category: 'text',
    about: 'A rack focus moves through a word, bringing each letter forward as the rest recede.',
    tip: 'Hover over a letter to steer the effect.',
    draws: 'DOM',
    idle: 'Stops when off screen',
    reduced: 'Keeps the original lettering still',
    props: [
      plain('children', 'string', 'required', 'Text, including spaces and emoji.'),
      number('speed', 'Playback speed.', 1, 0.2, 3, 0.1),
      number('amount', 'Strength of the effect.', 1, 0.1, 1, 0.05)
    ],
    usage: (a) => `import GlassFocus from '@/components/juice/glass-focus';\n\n<GlassFocus${a}>Clarity</GlassFocus>`,
    Demo: ({ settings }) => (
      <div className="demo-center">
        <GlassFocus className="demo-title" {...settings}>
          Clarity
        </GlassFocus>
      </div>
    )
  },
  {
    slug: 'ribbon-type',
    name: 'Ribbon Type',
    category: 'text',
    about: 'Type turns edge on, then opens from alternating sides like a folded ribbon.',
    tip: 'Hover over a letter to steer the effect.',
    draws: 'DOM',
    idle: 'Stops when off screen',
    reduced: 'Keeps the original lettering still',
    props: [
      plain('children', 'string', 'required', 'Text, including spaces and emoji.'),
      number('speed', 'Playback speed.', 1, 0.2, 3, 0.1),
      number('amount', 'Strength of the effect.', 1, 0.1, 1, 0.05)
    ],
    usage: (a) => `import RibbonType from '@/components/juice/ribbon-type';\n\n<RibbonType${a}>Unfold</RibbonType>`,
    Demo: ({ settings }) => (
      <div className="demo-center">
        <RibbonType className="demo-title" {...settings}>
          Unfold
        </RibbonType>
      </div>
    )
  },
  {
    slug: 'prism-split',
    name: 'Prism Split',
    category: 'text',
    about: 'Two colored impressions separate and recombine as a pulse crosses the line.',
    tip: 'Hover over a letter to steer the effect.',
    draws: 'DOM',
    idle: 'Stops when off screen',
    reduced: 'Keeps the original lettering still',
    props: [
      plain('children', 'string', 'required', 'Text, including spaces and emoji.'),
      number('speed', 'Playback speed.', 1, 0.2, 3, 0.1),
      number('amount', 'Strength of the effect.', 1, 0.1, 1, 0.05)
    ],
    usage: (a) => `import PrismSplit from '@/components/juice/prism-split';\n\n<PrismSplit${a}>Stereo</PrismSplit>`,
    Demo: ({ settings }) => (
      <div className="demo-center">
        <PrismSplit className="demo-title" {...settings}>
          Stereo
        </PrismSplit>
      </div>
    )
  },
  {
    slug: 'ink-gauge',
    name: 'Ink Gauge',
    category: 'text',
    about: 'A liquid accent rises through hollow letterforms in a rolling wave.',
    tip: 'Hover over a letter to steer the effect.',
    draws: 'DOM',
    idle: 'Stops when off screen',
    reduced: 'Keeps the original lettering still',
    props: [
      plain('children', 'string', 'required', 'Text, including spaces and emoji.'),
      number('speed', 'Playback speed.', 1, 0.2, 3, 0.1),
      number('amount', 'Strength of the effect.', 1, 0.1, 1, 0.05)
    ],
    usage: (a) => `import InkGauge from '@/components/juice/ink-gauge';\n\n<InkGauge${a}>Refill</InkGauge>`,
    Demo: ({ settings }) => (
      <div className="demo-center">
        <InkGauge className="demo-title" {...settings}>
          Refill
        </InkGauge>
      </div>
    )
  },
  {
    slug: 'signal-decode',
    name: 'Signal Decode',
    category: 'text',
    about: 'A moving strip of symbols resolves into the original phrase without shifting its spacing.',
    tip: 'Hover over a letter to steer the effect.',
    draws: 'DOM',
    idle: 'Stops when off screen',
    reduced: 'Keeps the original lettering still',
    props: [
      plain('children', 'string', 'required', 'Text, including spaces and emoji.'),
      number('speed', 'Playback speed.', 1, 0.2, 3, 0.1),
      number('amount', 'Strength of the effect.', 1, 0.1, 1, 0.05)
    ],
    usage: (a) =>
      `import SignalDecode from '@/components/juice/signal-decode';\n\n<SignalDecode${a}>Resolve</SignalDecode>`,
    Demo: ({ settings }) => (
      <div className="demo-center">
        <SignalDecode className="demo-title" {...settings}>
          Resolve
        </SignalDecode>
      </div>
    )
  },
  {
    slug: 'star-dust',
    name: 'Star Dust',
    category: 'micro',
    about: 'A rating input with a traveling highlight and a spray of sparks at the selected star.',
    tip: 'Slide across the stars, then click to rate. Arrow keys adjust the rating.',
    draws: 'SVG',
    idle: 'Stops when off screen',
    reduced: 'Changes state immediately',
    props: [
      number('sparks', 'Particles per selection.', 12, 0, 32, 1),
      plain('defaultValue', 'number', '3', 'Initial rating from one to five.'),
      plain('onChange', '(rating:number)=>void', '—', 'Receives the selected score.')
    ],
    usage: (a) => `import StarDust from '@/components/juice/star-dust';\n\n<StarDust${a} onChange={console.log}/>`,
    Demo: ({ settings }) => (
      <div className="demo-center">
        <StarDust {...settings} />
      </div>
    )
  },
  {
    slug: 'undo-window',
    name: 'Undo Window',
    category: 'micro',
    about: 'An action folds into an undo prompt with a draining time ring. Returning focus pauses the countdown.',
    tip: 'Archive the item, then undo before the ring empties.',
    draws: 'DOM',
    idle: 'Stops when off screen',
    reduced: 'Changes state immediately',
    props: [
      number('seconds', 'Time before commit.', 5, 2, 12, 1),
      plain('label', 'string', 'Archive', 'Initial action.'),
      plain('onCommit', '()=>void', '—', 'Runs after the undo window expires.'),
      plain('onUndo', '()=>void', '—', 'Runs on cancellation.')
    ],
    usage: (a) =>
      `import UndoWindow from '@/components/juice/undo-window';\n\n<UndoWindow${a} onCommit={()=>console.log("Archived")}/>`,
    Demo: ({ settings }) => (
      <div className="demo-center">
        <ArchiveDemo settings={settings} />
      </div>
    )
  },
  {
    slug: 'pull-tag',
    name: 'Pull Tag',
    category: 'micro',
    about: 'A removable chip pulls against a spring, then collapses sideways after release.',
    tip: 'Drag sideways past the threshold, or press the close button.',
    draws: 'DOM',
    idle: 'Stops when off screen',
    reduced: 'Changes state immediately',
    props: [
      number('threshold', 'Drag distance needed to remove.', 65, 30, 100, 5),
      plain('label', 'string', 'required', 'Tag name.'),
      plain('onRemove', '()=>void', '—', 'Runs when the exit completes.')
    ],
    usage: (a) => `import PullTag from '@/components/juice/pull-tag';\n\n<PullTag${a} label="Design"/>`,
    Demo: ({ settings }) => <TagDemo settings={settings} />
  },
  {
    slug: 'elastic-link',
    name: 'Elastic Link',
    category: 'micro',
    about: 'A taut underline bends toward the pointer, then rings down like a plucked string.',
    tip: 'Move along the underline and leave it to release the spring.',
    draws: 'SVG',
    idle: 'Stops when off screen',
    reduced: 'Changes state immediately',
    props: [
      number('tension', 'Spring stiffness.', 320, 100, 700, 20),
      plain('href', 'string', '—', 'Link destination.'),
      plain('children', 'ReactNode', 'required', 'Link label.')
    ],
    usage: (a) =>
      `import ElasticLink from '@/components/juice/elastic-link';\n\n<ElasticLink${a} href="/components">Browse library ↗</ElasticLink>`,
    Demo: ({ settings }) => (
      <div className="demo-center">
        <ElasticLink {...settings} href="/components">
          Browse library ↗
        </ElasticLink>
      </div>
    )
  },
  {
    slug: 'quiet-meter',
    name: 'Quiet Meter',
    category: 'micro',
    about: 'A mute control whose animated waveform settles into a row of dots when sound is off.',
    tip: 'Toggle the button to mute the visual meter. The callback can control an audio player.',
    draws: 'DOM',
    idle: 'Stops when off screen',
    reduced: 'Changes state immediately',
    props: [
      number('bars', 'Waveform samples.', 17, 5, 29, 2),
      plain('defaultMuted', 'boolean', 'false', 'Initial mute state.'),
      plain('onMuteChange', '(muted:boolean)=>void', '—', 'Use this to mute your media element.')
    ],
    usage: (a) =>
      `import QuietMeter from '@/components/juice/quiet-meter';\n\n<QuietMeter${a} onMuteChange={console.log}/>`,
    Demo: ({ settings }) => (
      <div className="demo-center">
        <QuietMeter {...settings} />
      </div>
    )
  },
  {
    slug: 'daybreak',
    name: 'Daybreak',
    category: 'components',
    about: 'A time-range editor with two independent handles, snapping intervals and a moving daylight band.',
    tip: 'Move either time handle or focus it and use the arrow keys.',
    draws: 'SVG',
    idle: 'Stops when off screen',
    reduced: 'Changes state immediately',
    props: [
      number('step', 'Minutes per interval.', 15, 5, 30, 5),
      plain('initial', '[number,number]', '[540,1020]', 'Start and end in minutes after midnight.'),
      plain('onChange', '(range:[number,number])=>void', '—', 'Returns both endpoints.')
    ],
    usage: (a) => `import Daybreak from '@/components/juice/daybreak';\n\n<Daybreak${a} onChange={console.log}/>`,
    Demo: ({ settings }) => (
      <div className="demo-center">
        <Daybreak {...settings} />
      </div>
    )
  },
  {
    slug: 'hue-foundry',
    name: 'Hue Foundry',
    category: 'components',
    about: 'Build a five-color ramp with a rotating hue dial and copy any swatch as CSS.',
    tip: 'Drag around the dial or use the arrow keys. Choose a color to copy it.',
    draws: 'DOM',
    idle: 'Stops when off screen',
    reduced: 'Changes state immediately',
    props: [
      number('spread', 'Hue shift between colors.', 16, 0, 64, 1),
      plain('initialHue', 'number', '248', 'Starting angle in degrees.'),
      plain('onSelect', '(css:string)=>void', '—', 'Returns the chosen CSS color.')
    ],
    usage: (a) => `import HueFoundry from '@/components/juice/hue-foundry';\n\n<HueFoundry${a}/>`,
    Demo: ({ settings }) => (
      <div className="demo-center">
        <HueFoundry {...settings} />
      </div>
    )
  },
  {
    slug: 'nested-paths',
    name: 'Nested Paths',
    category: 'components',
    about: 'A compact file navigator with directional slides, a breadcrumb trail and keyboard return.',
    tip: 'Open a folder, choose a file, or press Escape to move up.',
    draws: 'DOM',
    idle: 'Stops when off screen',
    reduced: 'Changes state immediately',
    props: [
      number('distance', 'Entry distance in pixels.', 54, 0, 140, 2),
      plain('items', 'PathItem[]', 'required', 'Named nodes with optional children or detail.'),
      plain('onSelect', '(path:string[])=>void', '—', 'Full path of a chosen file.')
    ],
    usage: (a) =>
      `import NestedPaths from '@/components/juice/nested-paths';\n\n<NestedPaths${a} items={[{name:"Studio",children:[{name:"Samples",children:[{name:"Rain.wav",detail:"4 MB"}]},{name:"Cover.png",detail:"2 MB"}]},{name:"Notes",children:[{name:"Ideas.md"}]},{name:"Credits.txt",detail:"2 KB"}]}/>`,
    Demo: ({ settings }) => (
      <div className="demo-center">
        <NestedPaths
          {...settings}
          items={[
            {
              name: 'Studio',
              children: [
                { name: 'Samples', children: [{ name: 'Rain.wav', detail: '4 MB' }] },
                { name: 'Cover.png', detail: '2 MB' }
              ]
            },
            { name: 'Notes', children: [{ name: 'Ideas.md' }] },
            { name: 'Credits.txt', detail: '2 KB' }
          ]}
        />
      </div>
    )
  },
  {
    slug: 'sliding-frames',
    name: 'Sliding Frames',
    category: 'components',
    about: 'An expandable photo strip with spring-weighted widths, parallax crops and live captions.',
    tip: 'Choose a frame or use the arrow keys to move through the strip.',
    draws: 'DOM',
    idle: 'Stops when off screen',
    reduced: 'Changes state immediately',
    props: [
      number('expansion', 'Relative width of the active frame.', 6, 2, 12, 0.5),
      plain('images', 'Frame[]', 'required', 'Source URLs and accessible captions.'),
      plain('onChange', '(index:number)=>void', '—', 'Selected image index.')
    ],
    usage: (a) =>
      `import SlidingFrames from '@/components/juice/sliding-frames';\n\n<SlidingFrames${a} images={[{src:"/lake.jpg",alt:"Lake"},{src:"/ridge.jpg",alt:"Ridge"}]}/>`,
    Demo: ({ settings }) => (
      <div className="demo-center">
        <SlidingFrames {...settings} images={LANDS.slice(0, 5)} />
      </div>
    )
  },
  {
    slug: 'orbit-breakdown',
    name: 'Orbit Breakdown',
    category: 'components',
    about: 'An interactive donut chart with expanding sectors, linked legend and animated percentage readout.',
    tip: 'Hover or focus a row to inspect its share. Select it to keep the sector expanded.',
    draws: 'SVG',
    idle: 'Stops when off screen',
    reduced: 'Changes state immediately',
    props: [
      number('offset', 'Selected sector displacement.', 9, 0, 15, 1),
      plain('items', 'Slice[]', 'required', 'Labels, nonnegative values and optional colors.'),
      plain('onChange', '(item:Slice)=>void', '—', 'Receives the pinned sector.')
    ],
    usage: (a) =>
      `import OrbitBreakdown from '@/components/juice/orbit-breakdown';\n\n<OrbitBreakdown${a} items={[{label:"Direct",value:42},{label:"Search",value:31},{label:"Social",value:18},{label:"Other",value:9}]}/>`,
    Demo: ({ settings }) => (
      <div className="demo-center">
        <OrbitBreakdown
          {...settings}
          items={[
            { label: 'Direct', value: 42 },
            { label: 'Search', value: 31 },
            { label: 'Social', value: 18 },
            { label: 'Other', value: 9 }
          ]}
        />
      </div>
    )
  }
];
