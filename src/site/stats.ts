import { useEffect, useState } from 'react';

type Stats = { stars?: number; visitors?: number };
let stats: Promise<Stats> | undefined;

/** Stars on GitHub and visitors in the last seven days. Both are missing until they load, or if they can't. */
export function useStats() {
  const [found, setFound] = useState<Stats>({});
  useEffect(() => {
    stats ??= fetch('/api/stats').then(response => response.json()).catch(() => ({}));
    stats.then(setFound);
  }, []);
  return found;
}
