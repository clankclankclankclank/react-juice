import { useEffect, useState } from 'react';

type Stats = { stars?: number };
let stats: Promise<Stats> | undefined;

/** Stars on GitHub. Missing until they load, or if they can't. */
export function useStats() {
  const [found, setFound] = useState<Stats>({});
  useEffect(() => {
    stats ??= fetch('/api/stats').then(response => response.json()).catch(() => ({}));
    stats.then(setFound);
  }, []);
  return found;
}
