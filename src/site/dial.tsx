import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import BackstagePass from '@/components/juice/backstage-pass';
import DragToConfirm from '@/components/juice/drag-to-confirm';
import ElasticType from '@/components/juice/elastic-type';
import JuicePour from '@/components/juice/juice-pour';
import LiquidTabs from '@/components/juice/liquid-tabs';
import PlumbSlider from '@/components/juice/plumb-slider';
import PullCord from '@/components/juice/pull-cord';
import TallyWheel from '@/components/juice/tally-wheel';

/** Each control turns into its livelier version once the juice reaches this level. */
const SWAPS = [
  { at: 14, name: 'Elastic Type', to: '/text/elastic-type' },
  { at: 30, name: 'Liquid Tabs', to: '/micro/liquid-tabs' },
  { at: 45, name: 'Plumb Slider', to: '/micro/plumb-slider' },
  { at: 60, name: 'Tally Wheel', to: '/micro/tally-wheel' },
  { at: 75, name: 'Pull Cord', to: '/micro/pull-cord' },
  { at: 90, name: 'Drag to Confirm', to: '/micro/drag-to-confirm' }
];
const DAYS = ['Friday', 'Saturday', 'Sunday'];

export default function Dial() {
  const [level, setLevel] = useState(0);
  const [day, setDay] = useState(1);
  const [seats, setSeats] = useState(2);
  const [tip, setTip] = useState(6);
  const [lights, setLights] = useState(false);
  const [bought, setBought] = useState(false);
  const root = useRef<HTMLElement>(null);
  const touched = useRef(false);

  // The first pour happens by itself, once, so nobody misses what the glass does.
  useEffect(() => {
    let frame = 0;
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      watch.disconnect();
      if (touched.current) return;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return setLevel(100);
      const begin = performance.now() + 500;
      const pour = (now: number) => {
        if (touched.current) return;
        const t = Math.min(1, Math.max(0, (now - begin) / 5200));
        setLevel(Math.round(100 * (t * t * (3 - 2 * t))));
        if (t < 1) frame = requestAnimationFrame(pour);
      };
      frame = requestAnimationFrame(pour);
    }, { threshold: 0.45 });
    watch.observe(root.current!);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  const juicy = (index: number) => level >= SWAPS[index].at;
  const slot = (index: number, className: string, dry: ReactNode, wet: ReactNode) => (
    <div className={`slot ${className}`}>{juicy(index) ? <div key="wet" className="splash">{wet}</div> : <div key="dry">{dry}</div>}</div>
  );
  const total = seats * 38 + tip;

  return (
    <section ref={root} className="dial" aria-labelledby="dial">
      <header>
        <h2 id="dial">Turn up the juice</h2>
        <p>Same form, same values. Drag the glass and watch it come to life, one component at a time.</p>
      </header>
      <div className="dial-stage">
        <div className="glass">
          <JuicePour style={{ position: 'absolute', inset: 0 }} fill={0.04 + level * 0.0088} deep="#4a0726" juice="#ff4d2e" shine="#ffc67a" folds={1.6} fizz={0.6} />
          <input
            type="range"
            aria-label="Juice"
            aria-valuetext={`${level} percent`}
            value={level}
            onChange={event => {
              touched.current = true;
              setLevel(Number(event.target.value));
            }}
          />
          <output aria-hidden>{level}%</output>
        </div>

        <div className="ticket-form" data-lit={lights && juicy(4)}>
          {slot(0, 'slot-title', <h3>Phase Shift, live at Hall 4</h3>, <h3><ElasticType>Phase Shift, live at Hall 4</ElasticType></h3>)}
          {slot(
            1,
            'slot-day',
            <div className="dry-days" role="group" aria-label="Day">
              {DAYS.map((name, i) => <label key={name}><input type="radio" name="dry-day" checked={day === i} onChange={() => setDay(i)} />{name}</label>)}
            </div>,
            <LiquidTabs items={DAYS} index={day} onChange={setDay} />
          )}
          {slot(
            2,
            'slot-tip',
            <label className="dry-line">Tip the band <input type="range" max={30} value={tip} onChange={event => setTip(Number(event.target.value))} /> ${tip}</label>,
            <><span className="wet-label">Tip the band</span><PlumbSlider label="Tip the band" max={30} value={tip} onValueChange={setTip} format={value => `$${value}`} /></>
          )}
          {slot(
            3,
            'slot-seats',
            <label className="dry-line">Seats <input type="number" min={1} max={8} value={seats} onChange={event => setSeats(Math.min(8, Math.max(1, Number(event.target.value) || 1)))} /></label>,
            <><span className="wet-label">Seats</span><TallyWheel label="Seats" min={1} max={8} value={seats} onValueChange={setSeats} /></>
          )}
          {slot(
            4,
            'slot-lights',
            <label className="dry-line"><input type="checkbox" checked={lights} onChange={event => setLights(event.target.checked)} /> House lights</label>,
            <PullCord label="House lights" on={lights} onChange={setLights} length={78} />
          )}
          <p className="slot-total"><span>Total</span> <b>${total}</b></p>
          {slot(5, 'slot-buy', <button type="button" className="dry-buy" onClick={() => setBought(true)}>Submit</button>, <DragToConfirm onConfirm={() => setBought(true)} />)}
          {bought && (
            <div className="bought" role="status">
              {juicy(5) ? (
                <BackstagePass title="Phase Shift" venue="Hall 4, Tokyo" date={`${DAYS[day]}, ${seats} ${seats === 1 ? 'seat' : 'seats'}`} serial={`PS-0${total}`} />
              ) : (
                <p>Your request has been submitted.</p>
              )}
              <button type="button" className="button" onClick={() => setBought(false)}>Start over</button>
            </div>
          )}
        </div>

        <ol className="dial-list" aria-label="Components in use">
          {SWAPS.map(({ name, to, at }) => (
            <li key={name} data-on={level >= at}><Link to={to}>{name}</Link></li>
          ))}
        </ol>
      </div>
    </section>
  );
}
