import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import BackstagePass from '@/components/juice/backstage-pass';
import Daybreak from '@/components/juice/daybreak';
import DragToConfirm from '@/components/juice/drag-to-confirm';
import LiquidTabs from '@/components/juice/liquid-tabs';
import OneLight from '@/components/juice/one-light';
import OrbitBreakdown from '@/components/juice/orbit-breakdown';
import PoolFloor from '@/components/juice/pool-floor';
import PrismReel from '@/components/juice/prism-reel';
import SwingTags from '@/components/juice/swing-tags';
import TideLine from '@/components/juice/tide-line';
import TraceLens from '@/components/juice/trace-lens';
import VectorRush from '@/components/juice/vector-rush';
import { CATALOG } from './catalog';
import { CopyButton } from './code';
import { pathOf } from './entry';
import { scenes } from './frames';

const VISITORS = [128, 146, 133, 174, 162, 179, 171, 210, 198, 230, 188, 206, 193, 224, 240, 228];
const SOURCES = [
  { label: 'Direct', value: 42, color: '#ffb648' },
  { label: 'Search', value: 31, color: '#ff7a4d' },
  { label: 'Social', value: 18, color: '#b45cff' },
  { label: 'Other', value: 9, color: '#6f7dff' }
];
const PASSES = [
  { id: 'dip', name: 'Dip', monthly: 18, yearly: 14, features: ['Four swims a month', 'Towel included', 'Bring a friend once'], action: 'Choose Dip' },
  { id: 'lanes', name: 'Lanes', monthly: 42, yearly: 34, badge: 'Popular', features: ['Swim every day', 'Early lane hours', 'Sauna after eight'], action: 'Choose Lanes' }
];
const NIGHTS = ['Friday', 'Saturday', 'Sunday'];
const DATES = ['Fri 4 June', 'Sat 5 June', 'Sun 6 June'];

function Light() {
  return (
    <OneLight color="#ffb347" reach={1150} shadow={420} softness={30} className="scene-fill">
      <div className="lit">
        <div className="lit-copy">
          <h3>Move the light</h3>
          <p>Every panel throws a real shadow, and still does its job.</p>
        </div>
        <div data-lit className="lit-panel lit-wide"><TraceLens values={VISITORS} /></div>
        <div data-lit className="lit-panel"><OrbitBreakdown items={SOURCES} /></div>
        <div data-lit className="lit-panel"><Daybreak /></div>
      </div>
    </OneLight>
  );
}

function Pool() {
  return (
    <PoolFloor color="#12a9dd" depth={1.1} scale={46} tile={80} light={0.85} className="scene-fill">
      <div className="pool">
        <div className="pool-copy">
          <h3><TideLine level={0.52} color="var(--water)" empty="var(--glass)">Swim</TideLine></h3>
          <p>Give a tag a push, or run your hand through the water.</p>
        </div>
        <SwingTags plans={PASSES} string={64} />
      </div>
    </PoolFloor>
  );
}

function Night() {
  const [night, setNight] = useState(1);
  const [going, setGoing] = useState(false);
  return (
    <VectorRush tint="#ff4fa0" intensity={1.15} speed={0.8} className="scene-fill">
      <div className="night">
        <div className="night-pass">
          <BackstagePass title="Phase Shift" venue="Hall 04, Tokyo" date={DATES[night]} serial={`PS-048${night}`} details="East entrance. Doors at 19:30. Bring a photo ID." />
        </div>
        <LiquidTabs items={NIGHTS} index={night} onChange={index => { setNight(index); setGoing(false); }} />
        <div className="night-buy" key={night}>
          {going ? <p role="status">See you on {NIGHTS[night]}. Tap the pass to turn it over.</p> : <DragToConfirm onConfirm={() => setGoing(true)} />}
        </div>
      </div>
    </VectorRush>
  );
}

const STAGES: { name: string; Scene: () => ReactNode; parts: string[] }[] = [
  { name: 'A dashboard under one light', Scene: Light, parts: ['one-light', 'trace-lens', 'orbit-breakdown', 'daybreak'] },
  { name: 'Price tags over a pool', Scene: Pool, parts: ['pool-floor', 'swing-tags', 'tide-line'] },
  { name: 'A photo reel', Scene: () => <div className="scene-fill"><PrismReel items={scenes} thumbnails /></div>, parts: ['prism-reel'] },
  { name: 'A concert pass', Scene: Night, parts: ['vector-rush', 'backstage-pass', 'liquid-tabs', 'drag-to-confirm'] }
];
const find = (slug: string) => CATALOG.find(entry => entry.slug === slug)!;
const command = (parts: string[]) => `npx shadcn@latest add ${parts.map(slug => `${location.origin}/r/${slug}.json`).join(' ')}`;

/** Full screens made only from the library. Each one slides over the last. */
export default function Showcase() {
  const root = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(-1);
  const [covered, setCovered] = useState(0);

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const stages = Array.from(root.current!.children) as HTMLElement[];
      const tops = stages.map(stage => stage.getBoundingClientRect().top);
      let under = 0;
      let reach = -1;
      stages.forEach((stage, i) => {
        if (tops[i] < innerHeight * 1.6) reach = i;
        if (i === 0) return;
        const slid = 1 - (tops[i] - tops[i - 1]) / stage.offsetHeight;
        stages[i - 1].style.setProperty('--under', String(Math.min(1, Math.max(0, slid))));
        if (slid > 0.999) under = i;
      });
      setCovered(under);
      setNear(seen => Math.max(seen, reach));
    };
    const queue = () => { frame ||= requestAnimationFrame(measure); };
    measure();
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener('scroll', queue);
      removeEventListener('resize', queue);
    };
  }, []);

  return (
    <section className="showcase" aria-labelledby="showcase">
      <header>
        <h2 id="showcase">Play with it. Take the parts.</h2>
        <p>Each screen is made only from free components, and all of it works.</p>
      </header>
      <div ref={root}>
        {STAGES.map(({ name, Scene, parts }, i) => (
          <article key={name} className="stage-card" aria-label={name}>
            {/* A covered screen is hidden, so its canvas stops drawing. */}
            <div className="stage-scene" hidden={i < covered}>{i <= near && <Scene />}</div>
            <footer>
              <ul>{parts.map(slug => <li key={slug}><Link to={pathOf(find(slug))}>{find(slug).name}</Link></li>)}</ul>
              <CopyButton text={command(parts)} label={parts.length > 1 ? `Copy all ${parts.length}` : 'Copy command'} className="button" />
            </footer>
          </article>
        ))}
      </div>
    </section>
  );
}
