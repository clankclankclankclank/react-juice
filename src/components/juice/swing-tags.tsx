'use client';

import { useId, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface SwingTagsPlan {
  id: string;
  name: string;
  /** Price per month, billed monthly. */
  monthly: number;
  /** Price per month, billed yearly. */
  yearly: number;
  about?: string;
  features?: readonly ReactNode[];
  /** Text on the button. */
  action: string;
  /** Makes the button a link. */
  href?: string;
  /** Makes this plan stand out, with a short word such as 'Popular'. */
  badge?: string;
}

export interface SwingTagsProps extends Omit<ComponentProps<'div'>, 'children'> {
  plans: readonly SwingTagsPlan[];
  /** Whether yearly prices are shown, when you control it. */
  yearly?: boolean;
  /** Starting state, when you don't. */
  defaultYearly?: boolean;
  onYearlyChange?: (yearly: boolean) => void;
  onChoose?: (plan: SwingTagsPlan, yearly: boolean) => void;
  currency?: string;
  /** Language for the prices, such as 'de'. */
  locale?: string;
  /** Length of the string each tag hangs on, in pixels. */
  string?: number;
  /** How far the tags swing. */
  swing?: number;
  labels?: { billing: string; monthly: string; yearly: string; per: string; billedMonthly: string; billedYearly: string };
}

/** Pricing plans on hanging tags that spin round on their strings to show the yearly price. */
export default function SwingTags({
  plans,
  yearly,
  defaultYearly = false,
  onYearlyChange,
  onChoose,
  currency = 'USD',
  locale = 'en',
  string = 34,
  swing = 1,
  labels = { billing: 'Billing', monthly: 'Monthly', yearly: 'Yearly', per: 'a month', billedMonthly: 'Billed every month', billedYearly: 'Billed once a year' },
  style,
  ...rest
}: SwingTagsProps) {
  const [inner, setInner] = useState(defaultYearly);
  const byYear = yearly ?? inner;
  const [printed, setPrinted] = useState<readonly boolean[]>(() => plans.map(() => byYear));
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const tags = useRef<(HTMLDivElement | null)[]>([]);
  const turns = useRef({ to: byYear, goal: 0, wait: 0 });
  const bodies = useRef<{ lean: number; leanSpeed: number; spin: number; spinSpeed: number }[]>([]);
  const pointer = useRef(0);

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    const t = turns.current;
    if (t.to !== byYear) {
      t.to = byYear;
      t.goal += Math.PI * 2 * (byYear ? 1 : -1);
      t.wait = 0;
      bodies.current.forEach((body, i) => { body.leanSpeed += (i % 2 ? -1 : 1) * 1.5 * swing; });
    }
    t.wait += delta;
    let busy = false;
    const facing = plans.map((_plan, i) => printed[i] ?? byYear);
    plans.forEach((_plan, i) => {
      const element = tags.current[i];
      if (!element) return;
      const body = (bodies.current[i] ??= { lean: 0, leanSpeed: 0, spin: t.goal, spinSpeed: 0 });
      if (still) Object.assign(body, { lean: 0, leanSpeed: 0, spin: t.goal, spinSpeed: 0 });
      // Each tag starts a moment after the one before it.
      const goal = t.wait > i * 0.09 ? t.goal : body.spin;
      const parts = Math.max(1, Math.ceil(delta / 0.008));
      const dt = delta / parts;
      for (let s = 0; s < parts; s++) {
        body.spinSpeed += ((goal - body.spin) * 38 - body.spinSpeed * 6.8) * dt;
        body.spin += body.spinSpeed * dt;
        body.leanSpeed += (-body.lean * 46 - body.leanSpeed * 2.6) * dt;
        body.lean += body.leanSpeed * dt;
      }
      const left = Math.abs(t.goal - body.spin);
      // The new price is printed while the tag has its back turned.
      facing[i] = left > Math.PI ? !byYear : byYear;
      const back = Math.cos(body.spin) < 0;
      element.style.transform = `perspective(1200px) rotate(${body.lean * 0.12}rad) rotateY(${body.spin}rad)`;
      (element.lastElementChild as HTMLElement).style.opacity = back ? '1' : '0';
      busy ||= left > 0.002 || Math.abs(body.spinSpeed) > 0.01 || Math.abs(body.lean) > 0.003 || Math.abs(body.leanSpeed) > 0.01;
      if (!busy) element.style.transform = '';
    });
    if (facing.some((value, i) => value !== printed[i])) setPrinted(facing);
    return busy;
  });

  const choose = (next: boolean) => {
    setInner(next);
    onYearlyChange?.(next);
  };
  const price = (amount: number) => new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: Number.isInteger(amount) ? 0 : 2 }).format(amount);
  const action: CSSProperties = { display: 'grid', placeItems: 'center', boxSizing: 'border-box', width: '100%', minHeight: 44, marginTop: 'auto', border: 0, borderRadius: 'var(--radius, 10px)', font: 'inherit', fontWeight: 600, textDecoration: 'none', cursor: 'pointer' };

  return (
    <div {...rest} ref={root} style={{ width: '100%', textAlign: 'left', ...style }}>
      <div role="radiogroup" aria-label={labels.billing} style={{ position: 'relative', display: 'grid', gridTemplateColumns: '1fr 1fr', width: 'fit-content', margin: '0 auto 26px', padding: 4, borderRadius: 'calc(var(--radius, 10px) + 4px)', background: 'var(--card, #f4f4f5)' }}>
        <span aria-hidden style={{ position: 'absolute', left: 4, top: 4, bottom: 4, width: 'calc(50% - 4px)', borderRadius: 'var(--radius, 10px)', background: 'var(--primary, #4f8dff)', transform: byYear ? 'translateX(100%)' : 'none', transition: 'transform 0.35s cubic-bezier(0.3, 1.3, 0.5, 1)' }} />
        {[false, true].map(value => (
          <label key={String(value)} style={{ position: 'relative', display: 'grid', placeItems: 'center', height: 38, padding: '0 18px', fontWeight: 600, fontSize: 15, cursor: 'pointer', color: value === byYear ? 'var(--primary-foreground, #fff)' : 'inherit', transition: 'color 0.2s' }}>
            <input type="radio" name={id} checked={value === byYear} onChange={() => choose(value)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', margin: 0, appearance: 'none', borderRadius: 'var(--radius, 10px)', cursor: 'pointer' }} />
            {value ? labels.yearly : labels.monthly}
          </label>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(min(210px, 100%), 1fr))`, gap: '30px 18px' }}>
        {plans.map((plan, i) => (
          <div key={plan.id} style={{ display: 'grid', borderTop: '3px solid var(--muted, #8884)' }}>
            <div
              ref={element => { tags.current[i] = element; }}
              onPointerEnter={event => { pointer.current = event.clientX; }}
              onPointerMove={event => {
                const body = bodies.current[i];
                // Brushing past a tag nudges it.
                if (body && event.pointerType === 'mouse') body.leanSpeed = Math.max(-2.2, Math.min(2.2, body.leanSpeed - (event.clientX - pointer.current) * 0.012 * swing));
                pointer.current = event.clientX;
                wake();
              }}
              style={{ position: 'relative', display: 'grid', gridTemplateRows: `${string}px 1fr`, transformOrigin: '50% 0' }}
            >
              <span aria-hidden style={{ justifySelf: 'center', width: 2, height: string + 14, background: 'var(--muted-foreground, #888)', zIndex: 1 }} />
              <section
                aria-labelledby={`${id}${plan.id}`}
                style={{ display: 'flex', flexDirection: 'column', padding: '34px 22px 22px', borderRadius: 'calc(var(--radius, 10px) * 1.4)', background: 'radial-gradient(circle at 50% 16px, var(--background, #fff) 6px, transparent 6.5px), var(--card, #f4f4f5)', color: 'var(--card-foreground, inherit)', boxShadow: plan.badge ? 'inset 0 0 0 2px var(--primary, #4f8dff)' : undefined }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 26 }}>
                  <h3 id={`${id}${plan.id}`} style={{ margin: 0, font: 'inherit', fontSize: 17, fontWeight: 600 }}>{plan.name}</h3>
                  {plan.badge && <span style={{ padding: '3px 9px', borderRadius: 'calc(var(--radius, 10px) * 0.6)', background: 'var(--primary, #4f8dff)', color: 'var(--primary-foreground, #fff)', fontSize: 13, fontWeight: 600 }}>{plan.badge}</span>}
                </div>
                <p style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: '0 7px', margin: '10px 0 0' }}>
                  <strong style={{ fontSize: 40, fontWeight: 600, lineHeight: 1.1, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums' }}>{price(printed[i] ? plan.yearly : plan.monthly)}</strong>
                  <span style={{ color: 'var(--muted-foreground, #888)', fontSize: 15 }}>{labels.per}</span>
                </p>
                <p style={{ margin: '2px 0 0', color: 'var(--muted-foreground, #888)', fontSize: 14 }}>{printed[i] ? labels.billedYearly : labels.billedMonthly}</p>
                {plan.about && <p style={{ margin: '14px 0 0', lineHeight: 1.5, fontSize: 15 }}>{plan.about}</p>}
                <ul style={{ display: 'grid', gap: 8, margin: '16px 0 22px', padding: 0, listStyle: 'none', fontSize: 15 }}>
                  {plan.features?.map((feature, n) => (
                    <li key={n} style={{ display: 'grid', gridTemplateColumns: '14px 1fr', gap: 10, lineHeight: 1.4 }}>
                      <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="var(--primary, #4f8dff)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: 4 }}><path d="M2 7.5l3.2 3.2L12 3.6" /></svg>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                {(() => {
                  const look = { ...action, background: plan.badge ? 'var(--primary, #4f8dff)' : 'var(--muted, #8883)', color: plan.badge ? 'var(--primary-foreground, #fff)' : 'inherit' };
                  const press = () => onChoose?.(plan, byYear);
                  return plan.href
                    ? <a href={plan.href} onClick={press} aria-describedby={`${id}${plan.id}`} style={look}>{plan.action}</a>
                    : <button type="button" onClick={press} aria-describedby={`${id}${plan.id}`} style={look}>{plan.action}</button>;
                })()}
              </section>
              {/* The blank back of the tag. */}
              <span aria-hidden style={{ position: 'absolute', inset: `${string}px 0 0`, borderRadius: 'calc(var(--radius, 10px) * 1.4)', background: 'radial-gradient(circle at 50% 16px, var(--background, #fff) 6px, transparent 6.5px), color-mix(in srgb, var(--card, #f4f4f5) 88%, var(--foreground, #000))', opacity: 0, pointerEvents: 'none' }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
