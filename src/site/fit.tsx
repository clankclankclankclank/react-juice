import type { ReactNode } from 'react';

/** Centers a demo. On the small cards it is drawn smaller, and can't be clicked. */
export const Fit = ({ small, children, scale = 0.68 }: { small?: boolean; children: ReactNode; scale?: number }) => (
  <div className="demo-center" inert={small} style={{ padding: small ? 0 : 20, boxSizing: 'border-box', gridTemplateColumns: 'minmax(0, 1fr)', gridTemplateRows: small ? 'minmax(0, 1fr)' : undefined }}>
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', justifyItems: 'center', width: small ? `${100 / scale * 0.9}%` : '100%', maxWidth: small ? undefined : '100%', scale: small ? scale : undefined }}>{children}</div>
  </div>
);

export const wait = (ms: number) => new Promise<void>(done => setTimeout(done, ms));
