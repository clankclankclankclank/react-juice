import { useId, type ReactNode } from 'react';

const icon = (path: string) =>
  function Icon() {
    return (
      <svg aria-hidden viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d={path} />
      </svg>
    );
  };

/** The larger set: rounded outlines with one tinted part, and a small move when you point at them. */
const glyph = (name: string, shapes: ReactNode) =>
  function Glyph() {
    return (
      <svg aria-hidden className={`glyph glyph-${name}`} viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        {shapes}
      </svg>
    );
  };
const tint = { fill: 'currentColor', fillOpacity: 0.22 };

export const Search = icon('M10.8 4.3a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM15.6 15.6l4.6 4.6M7.6 10.4a3.2 3.2 0 0 1 2.8-2.8');
export const Sun = icon('M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4');
export const Moon = icon('M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z');
export const Eye = icon('M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z');
export const CodeIcon = icon('M8 7l-5 5 5 5M16 7l5 5-5 5');
export const Copy = icon('M11 8.5h6.5a2.5 2.5 0 0 1 2.5 2.5v6.5a2.5 2.5 0 0 1-2.5 2.5H11a2.5 2.5 0 0 1-2.5-2.5V11A2.5 2.5 0 0 1 11 8.5ZM5.2 15.3A2.4 2.4 0 0 1 4 13.2V6.5A2.5 2.5 0 0 1 6.5 4h6.7c.9 0 1.7.5 2.1 1.2');
export const Check = icon('M5 12.8l4.5 4.5L19 7.2');
export const Restart = icon('M4 11a8 8 0 1 1 2.3 6.2M4 5v6h6');
export const Desktop = icon('M6 4.5h12A2.5 2.5 0 0 1 20.5 7v7a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 14V7A2.5 2.5 0 0 1 6 4.5ZM9 20h6M12 16.5V20');
export const Phone = icon('M9.3 3h5.4A2.3 2.3 0 0 1 17 5.3v13.4a2.3 2.3 0 0 1-2.3 2.3H9.3A2.3 2.3 0 0 1 7 18.7V5.3A2.3 2.3 0 0 1 9.3 3ZM11 18h2');
export const Expand = icon('M4 9V6.5A2.5 2.5 0 0 1 6.5 4H9M15 4h2.5A2.5 2.5 0 0 1 20 6.5V9M4 15v2.5A2.5 2.5 0 0 0 6.5 20H9M15 20h2.5a2.5 2.5 0 0 0 2.5-2.5V15');
export const All = glyph('all', (
  <>
    <rect x="3.5" y="3.5" width="7" height="7" rx="2.3" />
    <circle cx="17" cy="7" r="3.5" {...tint} />
    <rect x="3.5" y="13.5" width="7" height="7" rx="2.3" />
    <rect x="13.5" y="13.5" width="7" height="7" rx="2.3" />
  </>
));
export const CATEGORY_ICONS = {
  text: glyph('text', (
    <>
      <path d="M3.5 8V6.7c0-.7.5-1.2 1.2-1.2h8.6c.7 0 1.2.5 1.2 1.2V8M9 5.5v13M6.8 18.5h4.4" />
      <path className="caret" d="M19 5.5v13M17.4 4.2c.9 0 1.6.6 1.6 1.3 0-.7.7-1.3 1.6-1.3M17.4 19.8c.9 0 1.6-.6 1.6-1.3 0 .7.7 1.3 1.6 1.3" />
    </>
  )),
  backgrounds: glyph('backgrounds', (
    <>
      <path d="M3.5 14.6c2.7-3.3 5.3-3.3 8-.7 2.8 2.7 5.6 2.6 9-.9v2.8a3.7 3.7 0 0 1-3.7 3.7H7.2a3.7 3.7 0 0 1-3.7-3.7Z" {...tint} stroke="none" />
      <rect x="3.5" y="4.5" width="17" height="15" rx="4" />
      <path d="M3.5 14.6c2.7-3.3 5.3-3.3 8-.7 2.8 2.7 5.6 2.6 9-.9" />
      <circle className="sun" cx="15.4" cy="8.8" r="1.5" />
    </>
  )),
  components: glyph('components', (
    <>
      <path className="lid" d="M12 3.5 19 7.6l-7 4-7-4Z" {...tint} stroke="none" />
      <path d="M11.1 3.6a1.8 1.8 0 0 1 1.8 0l5.7 3.2a1.8 1.8 0 0 1 .9 1.6v7.2a1.8 1.8 0 0 1-.9 1.6l-5.7 3.2a1.8 1.8 0 0 1-1.8 0l-5.7-3.2a1.8 1.8 0 0 1-.9-1.6V8.4a1.8 1.8 0 0 1 .9-1.6ZM5 7.7l7 4 7-4M12 11.7v8.8" />
    </>
  )),
  micro: glyph('micro', (
    <>
      <rect x="2.5" y="6.5" width="19" height="11" rx="5.5" />
      <circle className="knob" cx="16" cy="12" r="2.7" {...tint} />
    </>
  ))
};

export function Logo() {
  const id = useId();
  return (
    <svg aria-hidden viewBox="4 2 21 28" width="18" height="24">
      <linearGradient id={id + 'juice'} x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#ffb03a" />
        <stop offset=".5" stopColor="#ff5a4f" />
        <stop offset="1" stopColor="#ff4f9a" />
      </linearGradient>
      <clipPath id={id + 'j'}>
        <path d="M13 2.5h11.5V20a9.5 9.5 0 0 1-9.5 9.5h-1A9.5 9.5 0 0 1 4.5 20v-2h7v2a2.7 2.7 0 0 0 2.7 2.7h.6a2.7 2.7 0 0 0 2.7-2.7V9H13Z" />
      </clipPath>
      <g clipPath={`url(#${id}j)`}>
        <path d="M0 0h32v32H0Z" fill="currentColor" />
        <path d="M0 17.5c4-2.4 8-2.4 12 0s8 2.4 12 0 6-2.4 8-1V32H0Z" fill={`url(#${id}juice)`} />
      </g>
    </svg>
  );
}

export const Sort = icon('M6.8 4.5v15M3.6 16.3l3.2 3.2 3.2-3.2M12.8 6h7.7M12.8 11.2h5.4M12.8 16.4h3');
export const Down = icon('M7 9.8l5 5 5-5');
export const Tune = glyph('tune', (
  <>
    <path d="M3.5 8h8.8M18 8h2.5M3.5 16H6M11.7 16h8.8" />
    <circle className="first" cx="15.2" cy="8" r="2.7" {...tint} />
    <circle className="second" cx="8.8" cy="16" r="2.7" {...tint} />
  </>
));
export const Clock = icon('M12 3.8a8.2 8.2 0 1 0 0 16.4 8.2 8.2 0 0 0 0-16.4ZM12 7.8V12l2.9 1.8');
export const Letters = icon('M3.8 10.4 6.8 3.8l3 6.6M4.8 8.2h4M4.3 14h5l-5 6.2h5M17 4.5v15M13.9 16.4l3.1 3.1 3.1-3.1');
export const Shrink = icon('M4.2 9.6h3.4a2 2 0 0 0 2-2V4.2M19.8 14.4h-3.4a2 2 0 0 0-2 2v3.4M9.2 9.2 4.4 4.4M14.8 14.8l4.8 4.8');
export const ArrowRight = icon('M4 12h16M13 5l7 7-7 7');
export const GitHub = () => <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1a11 11 0 0 0-3.48 21.43c.55.1.75-.24.75-.53v-2.05c-3.06.67-3.7-1.3-3.7-1.3-.5-1.28-1.22-1.62-1.22-1.62-1-.69.08-.68.08-.68 1.11.08 1.69 1.14 1.69 1.14.98 1.69 2.58 1.2 3.2.92.1-.71.38-1.2.7-1.47-2.44-.28-5.01-1.22-5.01-5.44 0-1.2.43-2.19 1.13-2.96-.11-.28-.49-1.4.11-2.92 0 0 .92-.3 3.03 1.13a10.6 10.6 0 0 1 5.51 0c2.11-1.43 3.03-1.13 3.03-1.13.6 1.52.22 2.64.11 2.92.7.77 1.13 1.76 1.13 2.96 0 4.23-2.58 5.16-5.03 5.43.4.35.75 1.02.75 2.06v3.01c0 .29.2.64.76.53A11 11 0 0 0 12 1Z" /></svg>;
