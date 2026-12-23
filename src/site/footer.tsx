import { Link } from 'react-router';
import JuicePour from '@/components/juice/juice-pour';
import { CATEGORIES } from './entry';
import { PRO, REPO } from './links';

const columns = {
  Library: [...Object.entries(CATEGORIES).map(([key, name]) => [`/components?category=${key}`, name]), ['/installation', 'Install guide']],
  Project: [['/templates', 'Templates'], [PRO, 'React Juice Pro'], [REPO, 'GitHub'], [`${REPO}/blob/main/LICENSE`, 'MIT license']],
  Legal: [[`${PRO}/terms`, 'Terms'], [`${PRO}/privacy`, 'Privacy'], [`${PRO}/refunds`, 'Refunds']]
};

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-links">
        <p>Animated React components that take on your theme. Independent, and not affiliated with React or Meta.</p>
        {Object.entries(columns).map(([title, links]) => (
          <nav key={title} aria-label={title}>
            <h2>{title}</h2>
            {links.map(([to, label]) => (to.startsWith('http') ? <a key={to} href={to}>{label}</a> : <Link key={to} to={to}>{label}</Link>))}
          </nav>
        ))}
      </div>
      {/* The letters are glass: a mask over real liquid that leans when you move. */}
      <div className="wordmark" role="img" aria-label="React Juice">
        <JuicePour style={{ position: 'absolute', inset: 0 }} deep="#4a0726" juice="#ff4d2e" shine="#ffc67a" fill={0.52} folds={2.4} swell={1.6} fizz={0.7} />
        <span aria-hidden>React Juice</span>
      </div>
    </footer>
  );
}
