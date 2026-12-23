import { useState } from 'react';
import { Link } from 'react-router';
import { CATALOG } from './catalog';
import { pathOf, startSettings } from './entry';

const JOBS = [
  { say: 'Set a mood', slugs: ['event-horizon', 'crystal-reef', 'tall-grass'] },
  { say: 'Say something', slugs: ['press-proof', 'signal-decode', 'magnet-words'] },
  { say: 'Show your work', slugs: ['prism-reel', 'cover-arc', 'map-fold'] },
  { say: 'Ask a question', slugs: ['date-ribbon', 'quick-find', 'hue-foundry'] },
  { say: 'Get a yes', slugs: ['morphing-checkout', 'hold-gate', 'scratch-foil'] }
].map(({ say, slugs }) => ({ say, entries: slugs.map(slug => CATALOG.find(entry => entry.slug === slug)!) }));

/** Big plain requests. Opening one puts a live component on the stage under it. */
export default function Jobs() {
  const [open, setOpen] = useState(0);
  const [pick, setPick] = useState(0);
  return (
    <section className="jobs" aria-labelledby="jobs">
      <h2 id="jobs">What should your page do?</h2>
      <ul>
        {JOBS.map(({ say, entries }, i) => {
          const on = i === open;
          const entry = entries[pick];
          return (
            <li key={say} data-open={on}>
              <h3>
                <button type="button" aria-expanded={on} onClick={() => { setOpen(i); setPick(0); }}>
                  {say}
                  <span aria-hidden>{entries.map(({ name }) => name).join(', ')}</span>
                </button>
              </h3>
              <div className="job-body" inert={!on}>
                <div>
                  {on && (
                    <>
                      <div key={entry.slug} className="job-stage"><entry.Demo settings={startSettings(entry)} /></div>
                      <footer>
                        <div role="group" aria-label={`Ways to ${say.toLowerCase()}`}>
                          {entries.map(({ name }, n) => (
                            <button key={name} type="button" aria-pressed={n === pick} onClick={() => setPick(n)}>{name}</button>
                          ))}
                        </div>
                        <Link to={pathOf(entry)}>Tune and copy {entry.name}</Link>
                      </footer>
                    </>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <Link className="button big" to="/components">Browse all {CATALOG.length}</Link>
    </section>
  );
}
