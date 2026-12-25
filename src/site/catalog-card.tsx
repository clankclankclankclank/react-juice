import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import type { Listed } from './catalog';
import { Demo } from './demo';
import { CATEGORIES, pathOf } from './entry';
import { isNew } from './releases';

export function Card({
  entry,
  compact = false,
}: {
  entry: Listed;
  compact?: boolean;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  // Browsers allow about 16 WebGL canvases on a page, so only cards near the screen are live.
  useEffect(() => {
    const watch = new IntersectionObserver(
      ([item]) => setNear(item.isIntersecting),
      { rootMargin: '240px' },
    );
    watch.observe(stage.current!);
    return () => watch.disconnect();
  }, []);
  return (
    <article className="card" data-slug={entry.slug}>
      <div ref={stage} className="card-stage">
        {isNew(entry.slug) && <span className="release-tag">New</span>}
        {near && <Demo small entry={entry} />}
      </div>
      <h3>
        <Link to={pathOf(entry)}>{entry.name}</Link>
      </h3>
      <p>{compact ? CATEGORIES[entry.category] : entry.about}</p>
    </article>
  );
}
