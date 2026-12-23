/** Everything you need to change lives in this file. Times are in seconds. */

export const PERSON = {
  name: 'Noor Vance',
  about: 'Motion and interface designer in Lisbon.',
  email: 'hello@example.com',
  links: [
    { label: 'Instagram', href: 'https://example.com' },
    { label: 'Vimeo', href: 'https://example.com' },
    { label: 'Read.cv', href: 'https://example.com' }
  ]
};

export type SceneName = 'eclipse' | 'tramlines' | 'dough' | 'flock';
export type Cut = 'wipe' | 'iris' | 'push';

export interface Clip {
  id: string;
  /** Shown on the timeline. For a project, also the title on the stage. */
  name: string;
  seconds: number;
  /** Color of the clip on the timeline. */
  label: string;
  /** Background and text color of the stage while this clip is on. */
  stage: string;
  ink: string;
  /** How this clip replaces the one before it. */
  cut?: Cut;
  project?: {
    kind: string;
    year: string;
    href: string;
    scene: SceneName;
    /** Set to false when the scene already spells the name. */
    title?: boolean;
    /** Shown one after another. Each gets an equal share of the clip. */
    captions: string[];
  };
}

export const CLIPS: Clip[] = [
  { id: 'open', name: 'Open', seconds: 6, label: '#ffffff', stage: '#f3f4f1', ink: '#0c0d0c' },
  {
    id: 'umbra', name: 'Umbra', seconds: 11, label: '#ffb21c', stage: '#2a0f1c', ink: '#fff3e2', cut: 'wipe',
    project: {
      kind: 'Title sequence', year: '2026', href: 'https://example.com', scene: 'eclipse',
      captions: [
        'Main titles for a documentary about people who follow eclipses around the world.',
        'Every cut lands on the real timing of the August eclipse over Spain.',
        'The whole sequence is one drawing of light, so the edit could change until the last day.'
      ]
    }
  },
  {
    id: 'halden', name: 'Halden Lines', seconds: 11, label: '#5b7cff', stage: '#1431d8', ink: '#ffffff', cut: 'push',
    project: {
      kind: 'Identity and wayfinding', year: '2025', href: 'https://example.com', scene: 'tramlines',
      captions: [
        'A tram network that draws its own map.',
        'One rule for everything: a line may only turn by 45 degrees.',
        'The same drawing runs on the tickets, the platform screens and the trams.'
      ]
    }
  },
  {
    id: 'loaf', name: 'Good Loaf', seconds: 11, label: '#ffdf5e', stage: '#ffdf5e', ink: '#7a1206', cut: 'iris',
    project: {
      kind: 'Packaging and type', year: '2025', href: 'https://example.com', scene: 'dough', title: false,
      captions: [
        'A bakery whose name rises overnight.',
        'The letters swell with the hours printed on the bag.',
        'Regulars can tell a two-day dough from a four-day one across the street.'
      ]
    }
  },
  {
    id: 'murmur', name: 'Murmur', seconds: 11, label: '#9fd0ea', stage: '#cfe3ee', ink: '#10212c', cut: 'wipe',
    project: {
      kind: 'Installation', year: '2024', href: 'https://example.com', scene: 'flock',
      captions: [
        'Forty singers in one room, and a flock that follows them.',
        'Each voice steers sixty birds. Harmony pulls them together.',
        'It ran for nine nights in an old boat hall.'
      ]
    }
  },
  { id: 'about', name: 'About', seconds: 11, label: '#c7b3ff', stage: '#c7b3ff', ink: '#1c0f45', cut: 'push' },
  { id: 'contact', name: 'Contact', seconds: 7, label: '#ff6d4a', stage: '#0c0d0c', ink: '#0c0d0c', cut: 'iris' }
];

export const ABOUT =
  'I started out cutting trailers, so I still think in frames. Now I design identities and interfaces that move with a reason. I work alone or inside your team, from the first sketch to the code that ships.';

export const JOBS = [
  { name: 'Trailer editor, Northlight', from: 2015, to: 2018 },
  { name: 'Motion lead, Studio Halv', from: 2018, to: 2022 },
  { name: 'Independent', from: 2022, to: 2027 }
];
