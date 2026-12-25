import { useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router';
import MorphingCheckout from '@/components/juice/morphing-checkout';
import TallyWheel from '@/components/juice/tally-wheel';
import { CATALOG } from './catalog';
import { CopyButton } from './code';
import { CATEGORIES, installCommand, ORIGIN } from './entry';
import { ArrowRight, CATEGORY_ICONS } from './icons';
import { poster } from './posters';
import sizes from './sizes.json';
import { track } from './track';

type Category = keyof typeof CATEGORIES;
const PICTURES: Record<Category, string[]> = {
  components: ['backstage-pass', 'prism-reel', 'cover-arc'],
  micro: ['string-lights', 'sand-timer', 'morphing-checkout'],
  text: ['pulp-type', 'tide-line', 'sundial'],
  backgrounds: ['spectral-fold', 'glass-caustics', 'velvet-orbs']
};
const GROUPS = Object.keys(PICTURES) as Category[];

function Groups() {
  const [group, setGroup] = useState<Category>('components');
  return (
    <div className="groups">
      <ul style={{ '--at': GROUPS.indexOf(group) } as CSSProperties}>
        {GROUPS.map(id => {
          const Icon = CATEGORY_ICONS[id];
          return (
            <li key={id}>
              <Link to={`/components?category=${id}`} data-at={id === group} onPointerEnter={() => setGroup(id)} onFocus={() => setGroup(id)}>
                <Icon /> {CATEGORIES[id]} <small>{CATALOG.filter(entry => entry.category === id).length}</small>
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="groups-pictures" aria-hidden>
        {GROUPS.map(id => (
          <div key={id} data-on={id === group}>
            {PICTURES[id].map(slug => <img key={slug} src={poster(slug)} alt="" loading="lazy" width="720" height="450" />)}
          </div>
        ))}
      </div>
    </div>
  );
}

const COLORS = [['Juice', '#ff5a3d'], ['Violet', '#9a7bff'], ['Lime', '#9be04a'], ['Sky', '#3db8ff'], ['Butter', '#ffcf4a']];
const CORNERS = [['Square corners', '2px'], ['Soft corners', '12px'], ['Round corners', '26px']];

function Theme() {
  const [color, setColor] = useState(COLORS[0][1]);
  const [corner, setCorner] = useState(CORNERS[1][1]);
  const [tickets, setTickets] = useState(2);
  return (
    <div className="theme" style={{ '--primary': color, '--primary-foreground': '#140604', '--radius': corner } as CSSProperties}>
      <div className="theme-order">
        <TallyWheel label="Tickets" min={1} max={20} value={tickets} onValueChange={setTickets} />
        <div><MorphingCheckout label={`Pay $${tickets * 24}`} /></div>
      </div>
      <div className="theme-tools">
        <div role="group" aria-label="Color">
          {COLORS.map(([name, value]) => (
            <button key={value} type="button" className="swatch" aria-label={name} title={name} aria-pressed={value === color} style={{ background: value }} onClick={() => setColor(value)} />
          ))}
        </div>
        <div role="group" aria-label="Corners">
          {CORNERS.map(([name, value], i) => (
            <button key={value} type="button" className="corner" aria-label={name} title={name} aria-pressed={value === corner} onClick={() => setCorner(value)}>
              <svg aria-hidden viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d={['M4 17V4h13', 'M4 17V9a5 5 0 0 1 5-5h8', 'M4 17C4 9.8 9.8 4 17 4'][i]} /></svg>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

const RUNNERS = [['npm', 'npx shadcn@latest'], ['pnpm', 'pnpm dlx shadcn@latest'], ['yarn', 'yarn dlx shadcn@latest'], ['bun', 'bunx --bun shadcn@latest']];
const FILES = ['components/juice/one-light.tsx', 'hooks/use-onscreen-frame.ts', 'lib/pixel-shader.ts'];

function Install() {
  const [runner, setRunner] = useState(0);
  const command = `${RUNNERS[runner][1]} add ${ORIGIN}/r/one-light.json`;
  return (
    <div className="install">
      <header>
        <div role="group" aria-label="Package manager">
          {RUNNERS.map(([name], i) => <button key={name} type="button" aria-pressed={i === runner} onClick={() => setRunner(i)}>{name}</button>)}
        </div>
        <CopyButton text={command} onCopy={() => track('Copy install', { component: 'one-light' })} />
      </header>
      <pre tabIndex={0} aria-label="Install command"><code key={runner}>{command}</code></pre>
      <ul>{FILES.map(file => <li key={file}>{file}</li>)}</ul>
    </div>
  );
}

const BARS = CATALOG.map(({ slug, name }) => ({ name, kb: sizes[slug as keyof typeof sizes] })).sort((a, b) => a.kb - b.kb);
const MEDIAN = BARS[BARS.length >> 1];
const LARGEST = BARS[BARS.length - 1].kb;

function Sizes() {
  const [seen, setSeen] = useState(MEDIAN);
  return (
    <div className="sizes" onPointerLeave={() => setSeen(MEDIAN)}>
      <p><strong>{seen.kb.toFixed(1)}</strong> KB <span>{seen === MEDIAN ? 'or less, for half of them' : seen.name}</span></p>
      <div
        role="img"
        aria-label={`Sizes run from ${BARS[0].kb} to ${LARGEST} kilobytes`}
        onPointerMove={event => {
          const box = event.currentTarget.getBoundingClientRect();
          setSeen(BARS[Math.max(0, Math.min(BARS.length - 1, Math.floor(((event.clientX - box.left) / box.width) * BARS.length)))]);
        }}
      >
        {BARS.map(bar => <i key={bar.name} data-on={bar === seen} style={{ height: `${(bar.kb / LARGEST) * 100}%` }} />)}
      </div>
    </div>
  );
}

const PROMPT = `Add the One Light component from React Juice to this project. Install it with ${installCommand('one-light')}, then light the dashboard cards with it.`;

function Agent() {
  return (
    <div className="agent">
      <p>Add the One Light component from React Juice, then light the dashboard cards with it.</p>
      <CopyButton text={PROMPT} label="Copy for AI" className="button" onCopy={() => track('Copy prompt', { component: 'one-light' })} />
    </div>
  );
}

const CELLS: { title: string; about: string; to?: string; Visual: () => ReactNode }[] = [
  { title: `${CATALOG.length} components`, about: 'Pick a group and look through it. Every preview is live.', to: '/components', Visual: Groups },
  { title: 'Takes on your theme', about: 'Change the color or the corners. Components read both from your CSS.', to: '/installation', Visual: Theme },
  { title: 'One command', about: 'The source lands in your project, so every line is yours to edit.', to: '/installation', Visual: Install },
  { title: 'Small files', about: 'Minified and gzipped, with no packages to add.', to: '/components?sort=smallest', Visual: Sizes },
  { title: 'Ready for your agent', about: 'Each one has a prompt for Claude Code, Cursor or Codex.', Visual: Agent }
];

export default function Features() {
  return (
    <section className="features" aria-label="What you get">
      {CELLS.map(({ title, about, to, Visual }) => (
        <article key={title}>
          <div className="feature-visual"><Visual /></div>
          <h3>{to ? <Link to={to}>{title} <ArrowRight /></Link> : title}</h3>
          <p>{about}</p>
        </article>
      ))}
    </section>
  );
}
