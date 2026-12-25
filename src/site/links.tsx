import { GitHub } from './icons';
import { useStats } from './stats';

export const PRO = 'https://pro.reactjuice.dev';
export const REPO = 'https://github.com/clankclankclankclank/react-juice';
export const SUPPORT = 'support@reactjuice.dev';

/** Links to the repository. The star count joins in once there is one worth showing. */
export function Stars() {
  const { stars = 0 } = useStats();
  const count = stars >= 10 && new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(stars);
  return (
    <a className="button stars" href={REPO} aria-label={count ? `Star on GitHub, ${count} so far` : 'Star on GitHub'}>
      <GitHub /> {count || <span>Star</span>}
    </a>
  );
}
