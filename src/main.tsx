import '@fontsource-variable/funnel-display';
import '@fontsource-variable/funnel-sans';
import '@fontsource-variable/jetbrains-mono';
import './site/site.css';
import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import App from './site/app';
import { countLinks } from './site/track';

// A new version of the site replaces the old files, so a tab left open can ask for one that is gone. Loading the page again fixes that.
addEventListener('vite:preloadError', () => {
  const last = Number(sessionStorage.getItem('reloaded'));
  if (Date.now() - last < 20_000) return;
  sessionStorage.setItem('reloaded', String(Date.now()));
  location.reload();
});
countLinks();

const root = document.getElementById('root')!;
const site = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
// Pages arrive ready-made. One with filters in its address, or the "not found" page, is drawn from scratch.
if (root.dataset.page === location.pathname && !location.search) hydrateRoot(root, site);
else createRoot(root).render(site);
