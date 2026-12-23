import { useEffect, useState } from 'react';

export const PRO = 'https://pro.reactjuice.dev';
export const REPO = 'https://github.com/clankclankclankclank/react-juice';

/** Links to the repository. The star count joins in once there is one worth showing. */
export function Stars() {
  const [stars, setStars] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/github', { signal: controller.signal })
      .then(r => r.json())
      .then(data => setStars(Number(data.stars) || 0))
      .catch(() => {});
    return () => controller.abort();
  }, []);
  return (
    <a className="button stars" href={REPO} aria-label={stars ? `${stars} stars on GitHub` : 'React Juice on GitHub'}>
      <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 1a11 11 0 0 0-3.48 21.43c.55.1.75-.24.75-.53v-2.05c-3.06.67-3.7-1.3-3.7-1.3-.5-1.28-1.22-1.62-1.22-1.62-1-.69.08-.68.08-.68 1.11.08 1.69 1.14 1.69 1.14.98 1.69 2.58 1.2 3.2.92.1-.71.38-1.2.7-1.47-2.44-.28-5.01-1.22-5.01-5.44 0-1.2.43-2.19 1.13-2.96-.11-.28-.49-1.4.11-2.92 0 0 .92-.3 3.03 1.13a10.6 10.6 0 0 1 5.51 0c2.11-1.43 3.03-1.13 3.03-1.13.6 1.52.22 2.64.11 2.92.7.77 1.13 1.76 1.13 2.96 0 4.23-2.58 5.16-5.03 5.43.4.35.75 1.02.75 2.06v3.01c0 .29.2.64.76.53A11 11 0 0 0 12 1Z" />
      </svg>
      {stars >= 10 ? new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(stars) : <span>Star</span>}
    </a>
  );
}
export const SUPPORT = 'support@reactjuice.dev';
