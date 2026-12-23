import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router';
import Browse from './browse';
import { CATALOG } from './catalog';
import ComponentPage from './component-page';
import { matches } from './discovery';
import { pathOf } from './entry';
import Footer from './footer';
import Home from './home';
import { Logo, Moon, Search, Sun } from './icons';
import Installation from './installation';
import { PRO, Stars } from './links';
import Shell from './shell';
import { TemplateRows } from './template-rows';
import { setTheme, useTheme } from './theme';

const Playhead = lazy(() => import('../templates/playhead/playhead'));
const pages: Record<string, string> = {
  '/components': 'Components',
  '/installation': 'Installation',
  '/templates': 'Templates',
  '/templates/playhead': 'Playhead, a free portfolio template'
};

export default function App() {
  const { pathname } = useLocation();
  // A template preview is a site of its own, so ours steps out of the way.
  const immersive = pathname.startsWith('/templates/');
  useEffect(() => {
    scrollTo(0, 0);
    const title = CATALOG.find(entry => pathOf(entry) === pathname)?.name ?? pages[pathname];
    document.title = title ? `${title} | React Juice` : 'React Juice: animated React components';
  }, [pathname]);

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      {!immersive && <Header />}
      <Suspense fallback={<main id="main" className="loading" aria-busy="true" />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/templates" element={<Templates />} />
          <Route path="/templates/playhead" element={<><Playhead /><TemplateBar /></>} />
          <Route element={<Shell />}>
            <Route path="/components" element={<Browse />} />
            <Route path="/installation" element={<Installation />} />
            {CATALOG.map((entry) => (
              <Route key={entry.slug} path={pathOf(entry)} element={<ComponentPage key={entry.slug} entry={entry} />} />
            ))}
            <Route path="*" element={<Missing />} />
          </Route>
        </Routes>
      </Suspense>
      {!immersive && <Footer key={pathname} closing={pathname === '/'} />}
    </>
  );
}

function Templates() {
  return (
    <main id="main" className="templates-page">
      <h1>Start from a finished site</h1>
      <p>Open one and use it like the real thing. Playhead is free and in the repository. The other two are sold one by one on React Juice Pro.</p>
      <TemplateRows />
    </main>
  );
}

function TemplateBar() {
  return (
    <aside className="template-bar" aria-label="Template preview">
      <Link to="/templates">All templates</Link>
      <a href="https://github.com/clankclankclankclank/react-juice/tree/main/src/templates/playhead">Get the code, free</a>
    </aside>
  );
}

function Missing() {
  return (
    <main id="main">
      <h1>There's nothing at this address</h1>
      <p className="lead">
        The component may have moved. <Link to="/components">Browse all components</Link>
      </p>
    </main>
  );
}

function Header() {
  const { theme } = useTheme();
  const { pathname } = useLocation();
  const [top, setTop] = useState(true);
  useEffect(() => {
    const look = () => setTop(scrollY < 24);
    look();
    addEventListener('scroll', look, { passive: true });
    return () => removeEventListener('scroll', look);
  }, []);
  const next = theme === 'dark' ? 'light' : 'dark';
  return (
    <header className="header" data-clear={pathname === '/' && top}>
      <Link to="/" className="brand"><Logo /> React Juice</Link>
      <nav aria-label="Main">
        <NavLink to="/components">Components</NavLink>
        <NavLink to="/installation">Docs</NavLink>
        <NavLink to="/templates">Templates</NavLink>
      </nav>
      <div className="header-tools">
        <Finder />
        <Stars />
        <button
          type="button"
          className="button square"
          aria-label={`Switch to ${next} mode`}
          title={`Switch to ${next} mode`}
          onClick={() => setTheme({ theme: next })}
        >
          {theme === 'dark' ? <Sun /> : <Moon />}
        </button>
        <a className="button pour" href={PRO}>Pro</a>
      </div>
    </header>
  );
}

function Finder() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const words = query.toLowerCase().trim();
  const found = CATALOG.filter((e) => matches(e,words));

  const open = () => {
    setQuery('');
    dialog.current?.showModal();
  };
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && event.target.matches('input, textarea, [contenteditable]');
      const shortcut = (event.key === '/' && !typing) || (event.key === 'k' && (event.metaKey || event.ctrlKey));
      if (!shortcut || dialog.current?.open) return;
      event.preventDefault();
      open();
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);
  const go = (path: string) => {
    dialog.current?.close();
    navigate(path);
  };

  return (
    <>
      <button type="button" className="button finder-open" onClick={open} aria-label="Search components">
        <Search /> <span>Search</span> <kbd>/</kbd>
      </button>
      <dialog
        ref={dialog}
        className="finder"
        aria-label="Search components"
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (found[0]) go(pathOf(found[0]));
          }}
        >
          <Search />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or effect"
            aria-label="Search by name or effect"
          />
        </form>
        <ul>
          {found.map((entry) => (
            <li key={entry.slug}>
              <button type="button" onClick={() => go(pathOf(entry))}>
                <strong>{entry.name}</strong>
                <span>{entry.about}</span>
              </button>
            </li>
          ))}
          {!found.length && <li className="finder-none">Nothing matches “{query}”. Try “light” or “slider”.</li>}
        </ul>
      </dialog>
    </>
  );
}
