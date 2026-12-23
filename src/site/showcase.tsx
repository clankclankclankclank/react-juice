import { Link } from 'react-router';
import Daybreak from '@/components/juice/daybreak';
import OneLight from '@/components/juice/one-light';
import OrbitBreakdown from '@/components/juice/orbit-breakdown';
import TraceLens from '@/components/juice/trace-lens';
import { CATALOG } from './catalog';
import { CopyButton } from './code';
import { pathOf } from './entry';

const VISITORS = [128, 146, 133, 174, 162, 179, 171, 210, 198, 230, 188, 206, 193, 224, 240, 228];
const SOURCES = [
  { label: 'Direct', value: 42, color: '#ffb648' },
  { label: 'Search', value: 31, color: '#ff7a4d' },
  { label: 'Social', value: 18, color: '#b45cff' },
  { label: 'Other', value: 9, color: '#6f7dff' }
];
const PARTS = ['one-light', 'trace-lens', 'orbit-breakdown', 'daybreak'].map(slug => CATALOG.find(entry => entry.slug === slug)!);

/** One screen made only from the library, with the command that installs all of it. */
export default function Showcase() {
  return (
    <section className="showcase" aria-labelledby="showcase">
      <OneLight color="#ffb347" reach={1050} shadow={420} softness={30} className="showcase-scene">
        <div className="lit">
          <div className="lit-copy">
            <h2 id="showcase">Move the light</h2>
            <p>Every panel throws a real shadow, and still does its job.</p>
          </div>
          <div data-lit className="lit-panel"><TraceLens values={VISITORS} /></div>
          <div data-lit className="lit-panel"><OrbitBreakdown items={SOURCES} /></div>
          <div data-lit className="lit-panel"><Daybreak /></div>
        </div>
      </OneLight>
      <footer>
        <p>Made with {PARTS.map(entry => <Link key={entry.slug} to={pathOf(entry)}>{entry.name}</Link>)}</p>
        <CopyButton text={`npx shadcn@latest add ${PARTS.map(({ slug }) => `${location.origin}/r/${slug}.json`).join(' ')}`} label="Copy all 4" className="button" />
      </footer>
    </section>
  );
}
