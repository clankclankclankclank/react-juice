import { useEffect, useState, type CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router';
import FreshTag from '@/components/juice/fresh-tag';
import ScreenWall from '@/components/juice/screen-wall';
import SpectralFold from '@/components/juice/spectral-fold';
import SwellType from '@/components/juice/swell-type';
import { CATALOG } from './catalog';
import { pathOf } from './entry';
import Features from './features';
import { ArrowRight, GitHub } from './icons';
import { REPO } from './links';
import { poster } from './posters';
import Squeezed from './squeezed';
import { TemplateRows } from './template-rows';
import releases from './releases.json';
import visitors from './visitors.json';
import './home.css';

/** The best-looking pictures, ordered so neighbors never share a color. */
const WALL = [
  'prism-reel', 'photon-loop', 'glass-caustics', 'backstage-pass', 'one-light', 'velvet-orbs', 'slice-wheel', 'pulp-type', 'light-table',
  'spectral-fold', 'cover-arc', 'crystal-reef', 'splat-frame', 'swing-tags', 'sundial', 'pool-floor', 'daybreak', 'last-piece', 'patch-bay', 'tide-line', 'afterimage-menu'
].map(poster);
const fresh = releases[0].map(slug => CATALOG.find(entry => entry.slug === slug)!);

/** A real number from the site's own analytics, taken by scripts/visitors.mjs. After two weeks it is no longer recent, so the line stays empty. */
function Visitors() {
  const [recent, setRecent] = useState(false);
  useEffect(() => setRecent(Date.now() - Date.parse(visitors.on) < 14 * 86_400_000), []);
  return (
    <div className="hero-visitors" data-ready={recent} title={`Visitors in the seven days up to ${visitors.on}`}>
      {recent && <><i aria-hidden /><strong>{visitors.count.toLocaleString('en')}</strong> visitors active recently</>}
    </div>
  );
}

export default function Home() {
  const navigate = useNavigate();
  return (
    <main id="main" className="home">
      <SpectralFold className="hero" tint="var(--sky)" intensity={1.15} speed={0.76}>
        <FreshTag
          items={fresh.map(entry => ({ label: entry.name, href: pathOf(entry) }))}
          onClick={event => {
            if (event.metaKey || event.ctrlKey || event.shiftKey) return;
            event.preventDefault();
            navigate(event.currentTarget.getAttribute('href')!);
          }}
        />
        <h1 aria-label="React components in motion.">
          <span aria-hidden className="hero-line">
            {['React', 'components'].map((word, w) => (
              <span key={word}>{[...word].map((letter, i) => <i key={i} style={{ '--i': w * 5 + i } as CSSProperties}>{letter}</i>)}</span>
            ))}
          </span>
          <SwellType aria-hidden colors={['var(--foreground)', 'var(--sky)', 'var(--sky-warm)', 'var(--foreground)']}>in motion.</SwellType>
        </h1>
        <p>Shape {CATALOG.length} free React components to fit your site, right in the browser. Take the code yourself, or have your AI agent add them.</p>
        <div className="hero-actions">
          <Link to="/components">Browse components <ArrowRight /></Link>
          <a href={REPO}><GitHub /> Star on GitHub</a>
        </div>
        <Visitors />
        <Link className="hero-source" to="/backgrounds/spectral-fold">Spectral Fold</Link>
      </SpectralFold>
      <Features />
      <Squeezed />
      <section className="wall" aria-labelledby="wall">
        <header>
          <h2 id="wall">Take a look around</h2>
          <Link className="button" to="/components">Browse all {CATALOG.length} <ArrowRight /></Link>
        </header>
        <ScreenWall images={WALL} rows={3} speed={1.3} tilt={-4} dim={0.3} light={380} />
      </section>
      <section className="home-templates" aria-labelledby="templates">
        <header>
          <h2 id="templates">Start with a whole site</h2>
          <Link className="button" to="/templates">See the templates <ArrowRight /></Link>
        </header>
        <TemplateRows />
      </section>
    </main>
  );
}
