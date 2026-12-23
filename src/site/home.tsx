import type { CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router';
import FreshTag from '@/components/juice/fresh-tag';
import SpectralFold from '@/components/juice/spectral-fold';
import SwellType from '@/components/juice/swell-type';
import { CATALOG } from './catalog';
import Console from './console';
import { pathOf } from './entry';
import { ArrowRight } from './icons';
import Showcase from './showcase';
import { TemplateRows } from './template-rows';
import Words from './words';
import releases from './releases.json';
import './home.css';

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
      <Words />
      <Console />
      <section className="home-templates" aria-labelledby="templates">
        <h2 id="templates">Or start from a whole site</h2>
        <TemplateRows />
      </section>
    </main>
  );
}
