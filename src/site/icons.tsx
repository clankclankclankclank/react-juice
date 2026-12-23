import { useId } from 'react';

const icon = (path: string) =>
  function Icon() {
    return (
      <svg aria-hidden viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d={path} />
      </svg>
    );
  };

export const Search = icon('M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM16 16l4.5 4.5');
export const Sun = icon('M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4');
export const Moon = icon('M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z');
export const Eye = icon('M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z');
export const CodeIcon = icon('M8 7l-5 5 5 5M16 7l5 5-5 5');
export const Copy = icon('M9 9h11v11H9zM5 15H4V4h11v1');
export const Check = icon('M4.5 12.5l5 5 10-11');
export const Restart = icon('M4 11a8 8 0 1 1 2.3 6.2M4 5v6h6');
export const Desktop = icon('M3 5h18v12H3zM9 21h6');
export const Phone = icon('M7 3h10v18H7zM11 18h2');
export const Expand = icon('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5');
export const All = icon('M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z');
export const CATEGORY_ICONS = {
  text: icon('M4 18L9 6l5 12M5.7 14h6.6M20 11v7M20 14.5a2.7 3 0 1 0-5.4 0 2.7 3 0 0 0 5.4 0'),
  backgrounds: icon('M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 5'),
  components: icon('M4 4h7v7H4zM13 13h7v7h-7zM16.5 4v7M13 7.5h7'),
  micro: icon('M3 12h7M18 12h3M14 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z')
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

export const Sort = icon('M5 3v18m-3-3 3 3 3-3M10 5h11M10 10h8M10 15h5');
export const Down = icon('M6 9l6 6 6-6');
export const Tune = icon('M3 7h5m4 0h9M3 17h9m4 0h5M8 4v6h4V4zM12 14v6h4v-6z');
export const ArrowRight = icon('M4 12h16M13 5l7 7-7 7');
