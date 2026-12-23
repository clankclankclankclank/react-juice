import type { CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router';
import FreshTag from '@/components/juice/fresh-tag';
import ScreenWall from '@/components/juice/screen-wall';
import SpectralFold from '@/components/juice/spectral-fold';
import SwellType from '@/components/juice/swell-type';
import { CATALOG } from './catalog';
import { pathOf } from './entry';
import Features from './features';
import { ArrowRight } from './icons';
import { poster } from './posters';
import Showcase from './showcase';
import { TemplateRows } from './template-rows';
import releases from './releases.json';
import './home.css';

/** The best-looking pictures, ordered so neighbors never share a color. */
const WALL = [
  'prism-reel', 'photon-loop', 'glass-caustics', 'backstage-pass', 'one-light', 'velvet-orbs', 'pulp-type', 'light-table',
  'spectral-fold', 'cover-arc', 'crystal-reef', 'swing-tags', 'sundial', 'pool-floor', 'daybreak', 'patch-bay', 'tide-line', 'afterimage-menu'
].map(poster);
const fresh = releases[0].map(slug => CATALOG.find(entry => entry.slug === slug)!);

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
        <p>Play with the previews, tune the details, then copy the code straight into your project.</p>
        <div className="hero-actions">
          <Link to="/components">Explore components <ArrowRight /></Link>
          <Link to="/installation">Installation</Link>
        </div>
        <Link className="hero-source" to="/backgrounds/spectral-fold">Spectral Fold</Link>
      </SpectralFold>
      <Showcase />
      <Features />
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
