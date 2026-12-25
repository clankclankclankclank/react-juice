import { CATALOG, type Listed } from './catalog';

/** Pro pieces that go with each kind of free component. Their pictures come from the Pro site. */
const PIECES = {
  components: [
    ['voice-orb', 'Voice Orb', 'A glass orb that listens, thinks and answers.'],
    ['agent-trail', 'Agent Trail', 'Shows what an AI agent is doing, step by step.'],
    ['bend-gallery', 'Bend Gallery', 'A curved wall of pictures you can throw.'],
    ['market-line', 'Market Line', 'A price chart that rolls from range to range.'],
    ['ask-bar', 'Ask Bar', 'A prompt box with light that gathers as you type.']
  ],
  micro: [
    ['lens-tabs', 'Lens Tabs', 'Tabs with a lens that magnifies as it moves.'],
    ['eclipse-toggle', 'Eclipse Toggle', 'A theme switch where the moon covers the sun.'],
    ['snap-cursor', 'Snap Cursor', 'A cursor that hugs whatever you point at.'],
    ['droplet-switch', 'Droplet Switch', 'A switch with a drop of milk for a thumb.']
  ],
  text: [
    ['wet-type', 'Wet Type', 'A headline that never quite dried.'],
    ['stream-type', 'Stream Type', 'AI answers that condense out of light.'],
    ['melt-type', 'Melt Type', 'One word melts and runs into the next.'],
    ['liquid-lens', 'Liquid Lens', 'A drop of glass that bends your headline.']
  ],
  backgrounds: [
    ['glass-knot', 'Glass Knot', 'Clear glass, tied in a knot and turning.'],
    ['cloud-sea', 'Cloud Sea', 'Clouds from above, with a sun you can move.'],
    ['live-ink', 'Live Ink', 'A real fluid simulation you can stir.'],
    ['reeded-glass', 'Reeded Glass', 'Soft light behind a pane of ribbed glass.']
  ]
};

export function proFor(entry: Listed) {
  const pieces = PIECES[entry.category], place = CATALOG.filter(each => each.category === entry.category).indexOf(entry);
  const [slug, name, about] = pieces[place % pieces.length];
  return { slug, name, about };
}
