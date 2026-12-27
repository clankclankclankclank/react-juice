import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { CATALOG, type Listed } from './catalog';
import { Demo } from './demo';
import { pathOf } from './entry';
import { ArrowRight } from './icons';

/** Newest pieces that are fun to press, in the order of the tiles. */
const TILES = ['bottle-shelf', 'fruit-sticker', 'stamp-card', 'slice-wheel', 'fruit-crate'].flatMap(slug => CATALOG.find(entry => entry.slug === slug) ?? []);

function Tile({ entry }: { entry: Listed }) {
  const stage = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const watch = new IntersectionObserver(([item]) => setNear(item.isIntersecting), { rootMargin: '240px' });
    watch.observe(stage.current!);
    return () => watch.disconnect();
  }, []);
  return (
    <article data-slug={entry.slug}>
      <div ref={stage}>{near && <Demo entry={entry} />}</div>
      <h3><Link to={pathOf(entry)}>{entry.name} <ArrowRight /></Link></h3>
    </article>
  );
}

/** Live pieces on the home page, at a size where people can play with them. */
export default function Squeezed() {
  return (
    <section className="squeezed" aria-labelledby="squeezed">
      <header>
        <h2 id="squeezed">Just squeezed</h2>
        <p>The newest pieces, live. Peel, stamp, spin and throw.</p>
      </header>
      <div>{TILES.map(entry => <Tile key={entry.slug} entry={entry} />)}</div>
    </section>
  );
}
