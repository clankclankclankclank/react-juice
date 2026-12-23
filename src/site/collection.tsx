import { number, plain, toggle, type Entry } from './entry';
import BookSpine from '@/components/juice/book-spine';
import NeonRelay from '@/components/juice/neon-relay';
import TypeBuoy from '@/components/juice/type-buoy';
import EchoPrint from '@/components/juice/echo-print';
import ElasticType from '@/components/juice/elastic-type';
import SpectralFold from '@/components/juice/spectral-fold';
import MercuryBath from '@/components/juice/mercury-bath';
import EventHorizon from '@/components/juice/event-horizon';
import PolarVeil from '@/components/juice/polar-veil';
import CrystalReef from '@/components/juice/crystal-reef';
import CoverArc from '@/components/juice/cover-arc';
import { ALBUMS } from './albums';
import TraceLens from '@/components/juice/trace-lens';
import ActionHalo from '@/components/juice/action-halo';
import { useState } from 'react';
import type { Settings } from './entry';
import { Sun, Moon, Search, Check, Copy, Restart } from './icons';
import ShuffleQueue from '@/components/juice/shuffle-queue';
import FocusRail from '@/components/juice/focus-rail';
import LiquidTabs from '@/components/juice/liquid-tabs';
import HoldGate from '@/components/juice/hold-gate';
import PrismPress from '@/components/juice/prism-press';
import CopyFlight from '@/components/juice/copy-flight';
import ReactionTide from '@/components/juice/reaction-tide';
function PressDemo({ settings }: { settings: Settings }) {
  const [active, setActive] = useState(false);
  return (
    <PrismPress {...settings} aria-pressed={active} onClick={() => setActive(!active)}>
      {active ? '✓ Following' : '＋ Follow'}
    </PrismPress>
  );
}
function HaloDemo({ settings }: { settings: Settings }) {
  const [choice, pick] = useState('');
  return (
    <div className="demo-center" style={{ position: 'relative' }}>
      <ActionHalo
        {...settings}
        defaultOpen
        actions={[Sun, Moon, Search, Check, Copy, Restart].map((Icon, i) => {
          const label = ['Sun', 'Moon', 'Search', 'Check', 'Copy', 'Restart'][i];
          return { label, icon: <Icon />, run: () => pick(label) };
        })}
      />
      <span role="status" style={{ position: 'absolute', top: '68%' }}>
        {choice && choice + ' selected'}
      </span>
    </div>
  );
}
function RailDemo({ settings }: { settings: Settings }) {
  const [tone, setTone] = useState('warm'),
    [light, setLight] = useState('dusk');
  const field = (a: string, b: string, v: string, change: (v: string) => void) => (
    <div className="segments labelled">
      {[a, b].map((x) => (
        <button key={x} aria-pressed={x === v} onClick={() => change(x)}>
          {x}
        </button>
      ))}
    </div>
  );
  return (
    <div className="demo-center">
      <FocusRail
        {...settings}
        steps={[
          { title: 'Choose a palette', content: field('warm', 'cool', tone, setTone) },
          { title: 'Choose the light', content: field('dawn', 'dusk', light, setLight) },
          {
            title: tone + ' / ' + light,
            content: (
              <div
                style={{
                  height: 38,
                  borderRadius: 12,
                  background:
                    'linear-gradient(100deg,' +
                    (tone === 'warm' ? '#fc7755' : '#3eaad9') +
                    ',' +
                    (light === 'dusk' ? '#3d2787' : '#ffeaba') +
                    ')'
                }}
              />
            )
          }
        ]}
      />
    </div>
  );
}
export const COLLECTION: Entry[] = [
  {
    slug: 'book-spine',
    category: 'text',
    name: 'Book Spine',
    about: 'Each letter pivots on its left edge like a clothbound cover.',
    tip: 'Hover over a letter to hold the effect there.',
    draws: 'DOM',
    idle: 'Stops when off screen',
    reduced: 'Keeps the lettering still',
    props: [
      plain('children', 'string', 'required', 'The lettering.'),
      number('speed', 'Playback rate.', 1, 0.1, 3, 0.1),
      number('strength', 'Amount of emphasis.', 1, 0.1, 1, 0.05)
    ],
    usage: (a) => `import BookSpine from '@/components/juice/book-spine';\n\n<BookSpine${a}>Folio</BookSpine>`,
    Demo: ({ settings }) => (
      <div className="demo-center">
        <BookSpine className="demo-title" {...settings}>
          Folio
        </BookSpine>
      </div>
    )
  },
  {
    slug: 'neon-relay',
    category: 'text',
    name: 'Neon Relay',
    about: 'A bright pulse runs through the lettering, trailing a soft halo.',
    tip: 'Hover over a letter to hold the effect there.',
    draws: 'DOM',
    idle: 'Stops when off screen',
    reduced: 'Keeps the lettering still',
    props: [
      plain('children', 'string', 'required', 'The lettering.'),
      number('speed', 'Playback rate.', 1, 0.1, 3, 0.1),
      number('strength', 'Amount of emphasis.', 1, 0.1, 1, 0.05)
    ],
    usage: (a) => `import NeonRelay from '@/components/juice/neon-relay';\n\n<NeonRelay${a}>Signal</NeonRelay>`,
    Demo: ({ settings }) => (
      <div className="demo-center">
        <NeonRelay className="demo-title" {...settings}>
          Signal
        </NeonRelay>
      </div>
    )
  },
  {
    slug: 'type-buoy',
    category: 'text',
    name: 'Type Buoy',
    about: 'Glyphs bob and tilt in a passing swell.',
    tip: 'Hover over a letter to hold the effect there.',
    draws: 'DOM',
    idle: 'Stops when off screen',
    reduced: 'Keeps the lettering still',
    props: [
      plain('children', 'string', 'required', 'The lettering.'),
      number('speed', 'Playback rate.', 1, 0.1, 3, 0.1),
      number('strength', 'Amount of emphasis.', 1, 0.1, 1, 0.05)
    ],
    usage: (a) => `import TypeBuoy from '@/components/juice/type-buoy';\n\n<TypeBuoy${a}>Adrift</TypeBuoy>`,
    Demo: ({ settings }) => (
      <div className="demo-center">
        <TypeBuoy className="demo-title" {...settings}>
          Adrift
        </TypeBuoy>
      </div>
    )
  },
  {
    slug: 'echo-print',
    category: 'text',
    name: 'Echo Print',
    about: 'A moving stack of ink impressions lifts letters off the page.',
    tip: 'Hover over a letter to hold the effect there.',
    draws: 'DOM',
    idle: 'Stops when off screen',
    reduced: 'Keeps the lettering still',
    props: [
      plain('children', 'string', 'required', 'The lettering.'),
      number('speed', 'Playback rate.', 1, 0.1, 3, 0.1),
      number('strength', 'Amount of emphasis.', 1, 0.1, 1, 0.05)
    ],
    usage: (a) => `import EchoPrint from '@/components/juice/echo-print';\n\n<EchoPrint${a}>Offset</EchoPrint>`,
    Demo: ({ settings }) => (
      <div className="demo-center">
        <EchoPrint className="demo-title" {...settings}>
          Offset
        </EchoPrint>
      </div>
    )
  },
  {
    slug: 'elastic-type',
    category: 'text',
    name: 'Elastic Type',
    about: 'A traveling squeeze stretches each glyph from the baseline.',
    tip: 'Hover over a letter to hold the effect there.',
    draws: 'DOM',
    idle: 'Stops when off screen',
    reduced: 'Keeps the lettering still',
    props: [
      plain('children', 'string', 'required', 'The lettering.'),
      number('speed', 'Playback rate.', 1, 0.1, 3, 0.1),
      number('strength', 'Amount of emphasis.', 1, 0.1, 1, 0.05)
    ],
    usage: (a) =>
      `import ElasticType from '@/components/juice/elastic-type';\n\n<ElasticType${a}>Bounce</ElasticType>`,
    Demo: ({ settings }) => (
      <div className="demo-center">
        <ElasticType className="demo-title" {...settings}>
          Bounce
        </ElasticType>
      </div>
    )
  },
  {
    slug: 'spectral-fold',
    name: 'Spectral Fold',
    category: 'backgrounds',
    about: 'Translucent sheets of light turn over each other like the edges of a glass sculpture.',
    tip: 'Move your pointer across the preview to shift the light.',
    draws: 'WebGL 2',
    idle: 'Stops when off screen',
    reduced: 'Holds a still composition',
    props: [
      number('speed', 'Playback rate.', 1, 0.1, 2, 0.05),
      number('scale', 'Spatial frequency.', 1, 0.5, 2, 0.05),
      number('intensity', 'Light output.', 1, 0.2, 2, 0.05),
      toggle('interactive', 'Track the pointer.', true),
      toggle('paused', 'Freeze animation.', false),
      plain('tint', 'string', 'var(--primary)', 'CSS light color.'),
      plain('children', 'ReactNode', '—', 'Content above the surface.')
    ],
    usage: (a) =>
      `import SpectralFold from '@/components/juice/spectral-fold';\n\n<SpectralFold${a} style={{height:420}}/>`,
    Demo: ({ settings }) => <SpectralFold {...settings} style={{ width: '100%', height: '100%' }} />
  },
  {
    slug: 'mercury-bath',
    name: 'Mercury Bath',
    category: 'backgrounds',
    about: 'A polished liquid surface bends a moving studio light around your pointer.',
    tip: 'Move your pointer across the preview to shift the light.',
    draws: 'WebGL 2',
    idle: 'Stops when off screen',
    reduced: 'Holds a still composition',
    props: [
      number('speed', 'Playback rate.', 1, 0.1, 2, 0.05),
      number('scale', 'Spatial frequency.', 1, 0.5, 2, 0.05),
      number('intensity', 'Light output.', 1, 0.2, 2, 0.05),
      toggle('interactive', 'Track the pointer.', true),
      toggle('paused', 'Freeze animation.', false),
      plain('tint', 'string', 'var(--primary)', 'CSS light color.'),
      plain('children', 'ReactNode', '—', 'Content above the surface.')
    ],
    usage: (a) =>
      `import MercuryBath from '@/components/juice/mercury-bath';\n\n<MercuryBath${a} style={{height:420}}/>`,
    Demo: ({ settings }) => <MercuryBath {...settings} style={{ width: '100%', height: '100%' }} />
  },
  {
    slug: 'event-horizon',
    name: 'Event Horizon',
    category: 'backgrounds',
    about: 'A lens draws a rotating dust ring and its star field into a dark core.',
    tip: 'Move your pointer across the preview to shift the light.',
    draws: 'WebGL 2',
    idle: 'Stops when off screen',
    reduced: 'Holds a still composition',
    props: [
      number('speed', 'Playback rate.', 1, 0.1, 2, 0.05),
      number('scale', 'Spatial frequency.', 1, 0.5, 2, 0.05),
      number('intensity', 'Light output.', 1, 0.2, 2, 0.05),
      toggle('interactive', 'Track the pointer.', true),
      toggle('paused', 'Freeze animation.', false),
      plain('tint', 'string', 'var(--primary)', 'CSS light color.'),
      plain('children', 'ReactNode', '—', 'Content above the surface.')
    ],
    usage: (a) =>
      `import EventHorizon from '@/components/juice/event-horizon';\n\n<EventHorizon${a} style={{height:420}}/>`,
    Demo: ({ settings }) => <EventHorizon {...settings} style={{ width: '100%', height: '100%' }} />
  },
  {
    slug: 'polar-veil',
    name: 'Polar Veil',
    category: 'backgrounds',
    about: 'Curtains of light drift in layers above a fine field of stars.',
    tip: 'Move your pointer across the preview to shift the light.',
    draws: 'WebGL 2',
    idle: 'Stops when off screen',
    reduced: 'Holds a still composition',
    props: [
      number('speed', 'Playback rate.', 1, 0.1, 2, 0.05),
      number('scale', 'Spatial frequency.', 1, 0.5, 2, 0.05),
      number('intensity', 'Light output.', 1, 0.2, 2, 0.05),
      toggle('interactive', 'Track the pointer.', true),
      toggle('paused', 'Freeze animation.', false),
      plain('tint', 'string', 'var(--primary)', 'CSS light color.'),
      plain('children', 'ReactNode', '—', 'Content above the surface.')
    ],
    usage: (a) => `import PolarVeil from '@/components/juice/polar-veil';\n\n<PolarVeil${a} style={{height:420}}/>`,
    Demo: ({ settings }) => <PolarVeil {...settings} style={{ width: '100%', height: '100%' }} />
  },
  {
    slug: 'crystal-reef',
    name: 'Crystal Reef',
    category: 'backgrounds',
    about: 'Light pools between moving crystal cells that deform around the cursor.',
    tip: 'Move your pointer across the preview to shift the light.',
    draws: 'WebGL 2',
    idle: 'Stops when off screen',
    reduced: 'Holds a still composition',
    props: [
      number('speed', 'Playback rate.', 1, 0.1, 2, 0.05),
      number('scale', 'Spatial frequency.', 1, 0.5, 2, 0.05),
      number('intensity', 'Light output.', 1, 0.2, 2, 0.05),
      toggle('interactive', 'Track the pointer.', true),
      toggle('paused', 'Freeze animation.', false),
      plain('tint', 'string', 'var(--primary)', 'CSS light color.'),
      plain('children', 'ReactNode', '—', 'Content above the surface.')
    ],
    usage: (a) =>
      `import CrystalReef from '@/components/juice/crystal-reef';\n\n<CrystalReef${a} style={{height:420}}/>`,
    Demo: ({ settings }) => <CrystalReef {...settings} style={{ width: '100%', height: '100%' }} />
  },
  {
    slug: 'cover-arc',
    name: 'Cover Arc',
    category: 'components',
    about: 'A draggable cover browser with a curved focal plane, momentum and snapping.',
    tip: 'Swipe the covers, select a side cover or use the arrow keys.',
    draws: 'DOM',
    idle: 'Stops when off screen',
    reduced: 'Moves directly to the selection',
    props: [
      number('bend', 'Rotation of the side covers in degrees.', 32, 0, 68, 1),
      plain('items', 'Cover[]', 'required', 'Cover title, src and optional subtitle.'),
      plain('index', 'number', '—', 'Controlled index.'),
      plain('onIndexChange', '(index:number)=>void', '—', 'Called after selection.')
    ],
    usage: (a) =>
      `import CoverArc from '@/components/juice/cover-arc';\n\n<CoverArc${a} items={[{title:"Dunes",src:"/dunes.jpg"},{title:"Fjord",src:"/fjord.jpg"}]}/>`,
    Demo: ({ settings }) => (
      <div className="demo-center" style={{ containerType: 'size' }}>
        <CoverArc {...settings} items={ALBUMS} />
      </div>
    )
  },
  {
    slug: 'trace-lens',
    name: 'Trace Lens',
    category: 'components',
    about: 'A responsive area chart with a spring crosshair, interpolated readings and a pinned comparison.',
    tip: 'Scrub the series. Click to pin a reference, then move to compare. Arrow keys and Space work too.',
    draws: 'SVG',
    idle: 'Stops when off screen',
    reduced: 'Moves directly to the selection',
    props: [
      toggle('smooth', 'Interpolate samples with cubic curves.', true),
      plain('values', 'number[]', 'required', 'Ordered readings.'),
      plain('label', 'string', 'Visitors', 'Metric name.'),
      plain('unit', 'string', '—', 'Suffix for readings.'),
      plain('onInspect', '(index:number)=>void', '—', 'Receives the inspected sample.')
    ],
    usage: (a) =>
      `import TraceLens from '@/components/juice/trace-lens';\n\n<TraceLens${a} values={[128,146,133,174,162,179,171,210,198,230,188,206,193,224,240,228]}/>`,
    Demo: ({ settings }) => (
      <div className="demo-center">
        <TraceLens
          {...settings}
          values={[128, 146, 133, 174, 162, 179, 171, 210, 198, 230, 188, 206, 193, 224, 240, 228]}
        />
      </div>
    )
  },
  {
    slug: 'action-halo',
    name: 'Action Halo',
    category: 'components',
    about: 'A compact action launcher that unfolds around its trigger. Arrow keys move between actions.',
    tip: 'Open the halo, then hover or focus an action. Escape folds it away.',
    draws: 'DOM',
    idle: 'Stops when off screen',
    reduced: 'Moves directly to the selection',
    props: [
      number('radius', 'Distance from the trigger.', 83, 66, 96, 1),
      plain('actions', 'HaloAction[]', 'required', 'Two to eight actions with label, icon and run callback.'),
      plain('defaultOpen', 'boolean', 'false', 'Start expanded.')
    ],
    usage: (a) =>
      `import ActionHalo from '@/components/juice/action-halo';\n\n<ActionHalo${a} actions={[{label:"Undo",icon:"↶",run:()=>history.back()},{label:"Print",icon:"⎙",run:()=>window.print()}]}/>`,
    Demo: ({ settings }) => <HaloDemo settings={settings} />
  },
  {
    slug: 'shuffle-queue',
    name: 'Shuffle Queue',
    category: 'components',
    about:
      'A reorderable priority list. Lift a row, cross its neighbors and watch the remaining rows settle into place.',
    tip: 'Drag a grip or use the up and down arrows on a focused row.',
    draws: 'DOM',
    idle: 'Stops when off screen',
    reduced: 'Moves directly to the selection',
    props: [
      number('spacing', 'Row pitch in pixels.', 52, 44, 56, 1),
      plain('items', 'string[]', 'required', 'Unique, nonempty row labels.'),
      plain('onReorder', '(items:string[])=>void', '—', 'Receives the new order after drop.')
    ],
    usage: (a) =>
      `import ShuffleQueue from '@/components/juice/shuffle-queue';\n\n<ShuffleQueue${a} items={["Field recordings","Percussion","Bass line","Lead vocal"]}/>`,
    Demo: ({ settings }) => (
      <div className="demo-center">
        <ShuffleQueue {...settings} items={['Field recordings', 'Percussion', 'Bass line', 'Lead vocal']} />
      </div>
    )
  },
  {
    slug: 'focus-rail',
    name: 'Focus Rail',
    category: 'components',
    about:
      'A guided sequence with a traveling progress marker, directional transitions and a persistent panel for each step.',
    tip: 'Move through the steps. Return to an earlier panel to edit your picks.',
    draws: 'DOM',
    idle: 'Stops when off screen',
    reduced: 'Moves directly to the selection',
    props: [
      number('travel', 'Slide distance in percent.', 28, 0, 100, 2),
      plain('steps', '{title:string;content:ReactNode}[]', 'required', 'Panels stay mounted to preserve form data.'),
      plain('onFinish', '()=>void', '—', 'Called before returning to the first step.')
    ],
    usage: (a) =>
      `import FocusRail from '@/components/juice/focus-rail';\n\n<FocusRail${a} steps={[{title:"Account",content:<input aria-label="Name"/>},{title:"Review",content:"Ready to save?"}]}/>`,
    Demo: ({ settings }) => <RailDemo settings={settings} />
  },
  {
    slug: 'liquid-tabs',
    name: 'Liquid Tabs',
    category: 'micro',
    about: 'A single elastic surface stretches across uneven labels and catches up with the selected tab.',
    tip: 'Select a view or move with the arrow keys.',
    draws: 'DOM',
    idle: 'Stops when off screen',
    reduced: 'Moves directly to the selection',
    props: [
      number('stretch', 'Extra speed for the leading edge.', 18, 0, 45, 1),
      plain('items', 'string[]', 'required', 'Labels.'),
      plain('index', 'number', '—', 'Controlled view.'),
      plain('onChange', '(i:number)=>void', '—', 'Receives the selected index.')
    ],
    usage: (a) =>
      `import LiquidTabs from '@/components/juice/liquid-tabs';\n\n<LiquidTabs${a} items={["Day","Week","Month","Year"]}/>`,
    Demo: ({ settings }) => (
      <div className="demo-center">
        <LiquidTabs {...settings} items={['Day', 'Week', 'Month', 'Year']} />
      </div>
    )
  },
  {
    slug: 'hold-gate',
    name: 'Hold Gate',
    category: 'micro',
    about: 'A confirmation button with a reversible fill, release cancellation and a completion lock.',
    tip: 'Hold with a pointer or Space. Release early to cancel.',
    draws: 'DOM',
    idle: 'Stops when off screen',
    reduced: 'Shows a numeric countdown without motion',
    props: [
      number('duration', 'Hold duration in milliseconds.', 1200, 500, 3000, 100),
      plain('label', 'string', 'Hold to archive', 'Initial label.'),
      plain('onConfirm', '()=>void', '—', 'Fires once after the required hold.')
    ],
    usage: (a) =>
      `import HoldGate from '@/components/juice/hold-gate';\n\n<HoldGate${a} onConfirm={()=>console.log("Confirmed")}/>`,
    Demo: ({ settings }) => (
      <div className="demo-center">
        <HoldGate {...settings} />
      </div>
    )
  },
  {
    slug: 'prism-press',
    name: 'Prism Press',
    category: 'micro',
    about: 'A light source tracks the pointer across a beveled button and spills over its edge.',
    tip: 'Move across the surface, then press to send a light wave outward.',
    draws: 'DOM',
    idle: 'Stops when off screen',
    reduced: 'Updates without animation',
    props: [
      number('tilt', 'Maximum rotation range.', 12, 0, 36, 1),
      plain('children', 'ReactNode', 'required', 'Button content.'),
      plain('onClick', 'MouseEventHandler', '—', 'Native click handler.')
    ],
    usage: (a) =>
      `import PrismPress from '@/components/juice/prism-press';\n\n<PrismPress${a}>Launch preview ↗</PrismPress>`,
    Demo: ({ settings }) => (
      <div className="demo-center">
        <PressDemo settings={settings} />
      </div>
    )
  },
  {
    slug: 'copy-flight',
    name: 'Copy Flight',
    category: 'micro',
    about: 'A copy button sends a duplicate sheet into a checkmark after the clipboard write succeeds.',
    tip: 'Click to copy the token. A blocked clipboard reveals selectable text.',
    draws: 'DOM',
    idle: 'Stops when off screen',
    reduced: 'Updates without animation',
    props: [
      number('reset', 'Success duration in milliseconds.', 2200, 800, 4000, 100),
      plain('text', 'string', 'required', 'Clipboard content.'),
      plain('label', 'string', 'Copy link', 'Button content.')
    ],
    usage: (a) =>
      `import CopyFlight from '@/components/juice/copy-flight';\n\n<CopyFlight${a} text="#527cff" label="Copy #527cff"/>`,
    Demo: ({ settings }) => (
      <div className="demo-center">
        <CopyFlight {...settings} text="#527cff" label="Copy #527cff" />
      </div>
    )
  },
  {
    slug: 'reaction-tide',
    name: 'Reaction Tide',
    category: 'micro',
    about: 'A proximity-sensitive reaction picker with a spring wave and a rising echo of the chosen symbol.',
    tip: 'Sweep across the reactions or tab between them. Select again to clear.',
    draws: 'DOM',
    idle: 'Stops when off screen',
    reduced: 'Updates without animation',
    props: [
      number('lift', 'Rise on focus in pixels.', 22, 0, 40, 1),
      plain('items', 'string[]', 'emoji', 'Short reaction symbols.'),
      plain('onChange', '(reaction:string|null)=>void', '—', 'Selected symbol or null.')
    ],
    usage: (a) =>
      `import ReactionTide from '@/components/juice/reaction-tide';\n\n<ReactionTide${a} onChange={console.log}/>`,
    Demo: ({ settings }) => (
      <div className="demo-center">
        <ReactionTide {...settings} />
      </div>
    )
  }
];
