import { useState } from 'react';
import { Link } from 'react-router';
import { CATALOG } from './catalog';
import { CopyButton } from './code';
import { CATEGORIES, installCommand, pathOf } from './entry';
import sizes from './sizes.json';
import traits from './traits.json';

const SHELF = ['prism-reel', 'juice-pour', 'follow-spot', 'tally-wheel', 'press-proof', 'photon-loop', 'quick-find', 'pull-cord'].map(
  slug => CATALOG.find(entry => entry.slug === slug)!
);

/** Bars derived from the slug, so every component has its own code. */
function Barcode({ text }: { text: string }) {
  let x = 0;
  const bars = [...text, ...text].flatMap(letter => {
    const code = letter.charCodeAt(0);
    return [0, 1, 2, 3].map(bit => {
      const width = 1 + ((code >> (bit * 2)) & 3) * 0.8;
      const bar = { x, width };
      x += width + 1.4 + ((code >> bit) & 1);
      return bar;
    });
  });
  return (
    <svg aria-hidden viewBox={`0 0 ${x} 30`} preserveAspectRatio="none">
      {bars.map((bar, i) => <rect key={i} x={bar.x} width={bar.width} height="30" />)}
    </svg>
  );
}

export default function Facts() {
  const [at, setAt] = useState(0);
  const entry = SHELF[at];
  const size = sizes[entry.slug as keyof typeof sizes];
  const trait = traits[entry.slug as keyof typeof traits];
  const rows = [
    ['Packages to install', '0'],
    ['Drawn with', entry.draws],
    ['Works by touch', trait.touch ? 'Yes' : 'Nothing to touch'],
    ['Works by keyboard', trait.keyboard ? 'Yes' : 'Nothing to press'],
    ['Off screen', entry.idle],
    ['Reduced motion', entry.reduced]
  ];
  return (
    <section className="facts" aria-labelledby="facts">
      <div className="facts-label" key={entry.slug}>
        <h3>Juice Facts</h3>
        <p>1 {CATEGORIES[entry.category].toLowerCase().replace(/s$/, '')} per container<br /><b>Serving size <span>1 file, yours to edit</span></b></p>
        <div className="facts-size"><span>Size<small>minified and gzipped</small></span><strong>{size} KB</strong></div>
        <dl>
          {rows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
        </dl>
        <p className="facts-small"><b>Ingredients:</b> React, TypeScript, your theme's own colors and corners. Contains no tracking and no account.</p>
        <Barcode text={entry.slug} />
      </div>
      <div className="facts-side">
        <h2 id="facts">Read the label before you add it</h2>
        <p>Every component is measured on its own and tells you what it does when nobody's looking. What you install is a file, not a package.</p>
        <div className="facts-shelf" role="group" aria-label="Component">
          {SHELF.map(({ name }, i) => <button key={name} type="button" aria-pressed={i === at} onClick={() => setAt(i)}>{name}</button>)}
        </div>
        <div className="facts-command">
          <code>{installCommand(entry.slug)}</code>
          <CopyButton text={installCommand(entry.slug)} label="Copy" className="button" />
        </div>
        <p className="facts-more">
          <Link to={pathOf(entry)}>Open {entry.name}</Link>
          <Link to="/installation">Install without a terminal</Link>
        </p>
      </div>
    </section>
  );
}
