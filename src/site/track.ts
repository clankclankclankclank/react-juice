import { PRO, REPO } from './links';

/** Counts a click in Vercel Web Analytics, with no cookie and nothing about the person. An event can carry two details at most. */
export const track = (name: string, data: Record<string, string>) => (window as { va?: (type: 'event', event: object) => void }).va?.('event', { name, data });

/** One listener for every link to Pro or GitHub, so a new link is counted without being told to. */
export const countLinks = () =>
  addEventListener('click', event => {
    const href = (event.target as Element).closest?.('a')?.href;
    if (href?.startsWith(PRO)) track('Open Pro', { from: location.pathname });
    else if (href?.startsWith(REPO)) track('Open GitHub', { from: location.pathname });
  }, { capture: true });
