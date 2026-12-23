import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router';
import { CATALOG } from './catalog';
import { pathOf, startSettings, type Entry } from './entry';
import { ArrowRight } from './icons';

/** Each control in its own accent, to show that they follow --primary. */
const PIECES = Object.entries({
  'pull-cord': '#ffc35a', 'reaction-tide': '#ff5a3d', 'tally-wheel': '#8d7bff', 'sand-timer': '#ffc24a',
  'string-lights': '#ffc35a', huddle: '#4f8dff', 'zip-line': '#34c98e', 'elastic-dock': '#ff5a3d',
  'morphing-checkout': '#9b87ff', 'scratch-foil': '#ff6fae', 'hold-gate': '#ff5a3d', 'plumb-slider': '#2fc4e6'
}).map(([slug, accent]) => ({ entry: CATALOG.find(entry => entry.slug === slug)!, accent }));

function Piece({ entry, accent }: { entry: Entry; accent: string }) {
  const cell = useRef<HTMLLIElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const watch = new IntersectionObserver(([item]) => setNear(item.isIntersecting), { rootMargin: '200px' });
    watch.observe(cell.current!);
    return () => watch.disconnect();
  }, []);
  return (
    <li ref={cell} style={{ '--primary': accent } as CSSProperties}>
      <div className="card-stage">{near && <entry.Demo small settings={startSettings(entry)} />}</div>
      <Link to={pathOf(entry)}>{entry.name}</Link>
    </li>
  );
}

/** One panel of small controls, all switched on. */
export default function Console() {
  return (
    <section className="console" aria-labelledby="console">
      <header>
        <h2 id="console">Small parts, big difference</h2>
        <Link className="button big" to="/components">Browse all {CATALOG.length} <ArrowRight /></Link>
      </header>
      <ul>{PIECES.map(piece => <Piece key={piece.entry.slug} {...piece} />)}</ul>
    </section>
  );
}
