import { Link } from 'react-router';
import SatinStitch from '@/components/juice/satin-stitch';
import SpectralFold from '@/components/juice/spectral-fold';
import { CATEGORIES } from './entry';
import { ArrowRight } from './icons';
import { PRO, REPO, SUPPORT } from './links';

const columns = {
  Library: [...Object.entries(CATEGORIES).map(([key, name]) => [`/components?category=${key}`, name]), ['/installation', 'Install guide']],
  Project: [['/templates', 'Templates'], [REPO, 'GitHub'], [`${REPO}/issues`, 'Report a problem'], [`${REPO}/blob/main/LICENSE`, 'MIT license']],
  Pro: [[PRO, 'React Juice Pro'], [`${PRO}/pricing`, 'Pricing'], [`${PRO}/templates/smallhours`, 'Smallhours'], [`${PRO}/templates/weir`, 'Weir']],
  Legal: [[`${PRO}/terms`, 'Terms'], [`${PRO}/privacy`, 'Privacy'], [`${PRO}/refunds`, 'Refunds'], [`mailto:${SUPPORT}`, 'Support']]
};

export default function Footer({ closing = false }: { closing?: boolean }) {
  return (
    <footer className="footer">
      <div className="footer-panel">
        {closing && (
          <SpectralFold className="closing" tint="var(--sky)" intensity={1.05} speed={0.6}>
            <h2>Build a page worth sharing</h2>
            <div className="closing-actions">
              <Link to="/components">Browse the library <ArrowRight /></Link>
              <a href={REPO}>Star it on GitHub</a>
            </div>
          </SpectralFold>
        )}
        <div className="footer-links">
          <div>
            <Link to="/" className="footer-brand"><img src="/logo.svg" alt="" width="34" height="34" />React Juice</Link>
            <p>Animated React components that take on your theme. Independent, and not affiliated with React or Meta.</p>
          </div>
          {Object.entries(columns).map(([title, links]) => (
            <nav key={title} aria-label={title}>
              <h2>{title}</h2>
              {links.map(([to, label]) => (/^(http|mailto)/.test(to) ? <a key={to} href={to}>{label}</a> : <Link key={to} to={to}>{label}</Link>))}
            </nav>
          ))}
        </div>
        {/* Sewn in as it scrolls into view. The thread catches the light where you point. */}
        <div className="wordmark" role="img" aria-label="React Juice">
          <SatinStitch aria-hidden color="var(--thread)" thread={3} stitch={34} sheen={1} duration={2.6}>React Juice</SatinStitch>
        </div>
      </div>
    </footer>
  );
}
