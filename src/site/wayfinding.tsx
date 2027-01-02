import { useEffect, useRef, useState } from 'react';
import CrumbFold from '@/components/juice/crumb-fold';
import NewsBar from '@/components/juice/news-bar';
import SectionTrace from '@/components/juice/section-trace';
import SetupList from '@/components/juice/setup-list';
import SideRail from '@/components/juice/side-rail';
import { number, plain, type Entry, type Settings } from './entry';
import { Fit } from './fit';

type Demo = { settings: Settings; small?: boolean };
const icon = (path: string) => <svg viewBox="0 0 20 20" width="19" height="19" aria-hidden><path d={path} /></svg>;
const PAGES = [
  { id: 'home', label: 'Home', icon: icon('M3.5 9 10 3.5 16.5 9v7.5h-4.5v-4.5h-4v4.5H3.5z') },
  { id: 'inbox', label: 'Inbox', badge: 4, icon: icon('M3 11.5 5.5 4h9l2.5 7.5V16H3zM3 11.5h4l1 2h4l1-2h4') },
  { id: 'calendar', label: 'Calendar', icon: icon('M3.5 5h13v11.5h-13zM3.5 8.5h13M7 3v3.5M13 3v3.5') },
  { id: 'projects', label: 'Projects', section: 'Work', icon: icon('M3 5.5h5l1.5 2H17V16H3z') },
  { id: 'reports', label: 'Reports', badge: 1, icon: icon('M4 16.5V11M10 16.5v-13M16 16.5V8') },
  { id: 'people', label: 'People', icon: icon('M7.5 9.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2.5 16.5c0-3 2-5 5-5s5 2 5 5M13 9.3a2.7 2.7 0 1 0-.5-5.3M14.5 11.8c1.9.4 3 2.2 3 4.7') }
];
const GUIDE = [
  ['start', 'Before you start', 0, 2], ['install', 'Install the app', 0, 1], ['mac', 'On a Mac', 1, 2], ['windows', 'On Windows', 1, 2], ['first', 'Your first project', 0, 1],
  ['name', 'Name it', 1, 1], ['invite', 'Invite people', 1, 2], ['roles', 'Choose their roles', 2, 2], ['share', 'Share your work', 0, 3]
] as const;
const NEWS = [
  { id: 'a', text: 'Free shipping on every order this week', href: '#', link: 'Shop now' },
  { id: 'b', text: 'Our new store in Lisbon opens on Saturday', href: '#', link: 'See the address' },
  { id: 'c', text: 'Returns are now open for 60 days' }
];
const TASKS = [
  { id: 'logo', title: 'Add your logo', text: 'It appears on invoices and in emails to your customers.', action: 'Upload logo' },
  { id: 'bank', title: 'Connect a bank account', text: 'Payouts arrive every Friday. It takes about two minutes.', action: 'Connect bank' },
  { id: 'team', title: 'Invite your team', text: 'Everyone gets their own sign-in, and you decide what they see.', action: 'Send invites' },
  { id: 'invoice', title: 'Send a first invoice', text: 'Try it on yourself to see what your customers get.', action: 'Create invoice' }
];
const PATH = ['Files', 'Clients', 'Halden Energy', '2026', 'Campaigns', 'Spring', 'Photos'].map((label, i) => ({ label, href: `#${i}` }));

function Rail({ settings, small }: Demo) {
  const [page, setPage] = useState('inbox');
  const [open, setOpen] = useState(true);
  useEffect(() => setOpen(small || innerWidth > 600), [small]);
  return (
    <Fit small={small} scale={0.6}>
      <div style={{ display: 'flex', width: 620, maxWidth: '100%', height: 400, border: '1px solid var(--border)', borderRadius: 'calc(var(--radius) + 4px)', overflow: 'clip' }}>
        <SideRail {...settings} open={open} onOpenChange={setOpen} items={PAGES} value={page} onValueChange={setPage} name="Fieldnote" logo={<svg viewBox="0 0 24 24" width="24" height="24" style={{ stroke: 'none' }}><rect width="24" height="24" rx="7" fill="var(--primary)" /><path d="M8 18V6h9v3.2h-5.5v2h4.3v3h-4.3V18Z" fill="var(--primary-foreground)" /></svg>} />
        <div style={{ flex: 1, minWidth: 0, padding: 26 }}><h3 style={{ fontSize: 22 }}>{PAGES.find(one => one.id === page)?.label}</h3><p style={{ marginTop: 6, color: 'var(--muted-foreground)' }}>Fold the sidebar with the button at the top.</p></div>
      </div>
    </Fit>
  );
}
function Contents({ settings, small }: Demo) {
  const page = useRef<HTMLDivElement>(null);
  const [items] = useState(() => GUIDE.map(([id, label, depth]) => ({ id: `${small ? 'mini' : 'guide'}-${id}`, label, depth })));
  return (
    <Fit small={small} scale={0.6}>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 3.2fr)', gap: 'clamp(14px, 4vw, 30px)', width: 640, maxWidth: '100%', height: 380 }}>
        <SectionTrace {...settings} items={items} scroller={page} />
        <div ref={page} tabIndex={0} style={{ overflow: 'auto', paddingRight: 14, overscrollBehavior: 'contain' }}>
          {GUIDE.map(([id, label, depth, length]) => (
            <section key={id} style={{ paddingBottom: 26 }}>
              <h3 id={`${small ? 'mini' : 'guide'}-${id}`} style={{ fontSize: 22 - depth * 3, marginBottom: 8 }}>{label}</h3>
              {Array.from({ length }, (_, i) => <p key={i} style={{ marginBottom: 10, color: 'var(--muted-foreground)', lineHeight: 1.55 }}>{['Take a minute to read this part first. It saves you from starting over later, and you only need to do it once.', 'You can change everything here afterwards, so choose what looks right today and move on.', 'If something looks different on your screen, check that you have the newest version.'][i]}</p>)}
            </section>
          ))}
          <div style={{ height: 120 }} />
        </div>
      </div>
    </Fit>
  );
}
function News({ settings, small }: Demo) {
  const [round, setRound] = useState(0);
  const [gone, setGone] = useState(false);
  return (
    <div className="demo-fill" inert={small} style={{ display: 'grid', gridTemplateRows: 'auto 1fr' }}>
      {!gone ? <NewsBar key={round} {...settings} items={NEWS} onDismiss={() => setGone(true)} /> : <span />}
      <div style={{ display: 'grid', placeItems: 'center' }}>{gone ? <button type="button" className="button" onClick={() => { setGone(false); setRound(round + 1); }}>Show the bar again</button> : <span style={{ color: 'var(--muted-foreground)' }}>Your page starts here</span>}</div>
    </div>
  );
}

const box = plain('className, style', 'string, CSSProperties', '', 'Passed to the outer element.');
export const WAYFINDING: Entry[] = [
  {
    slug: 'side-rail', category: 'components', name: 'Side Rail',
    about: 'An app sidebar that folds down to its icons. They never move while it does, so you can keep clicking.',
    tip: 'Fold it with the button at the top, then point at an icon.',
    draws: 'HTML and CSS', idle: 'Runs only when something changes', reduced: 'Folds at once',
    props: [
      plain('items', '{ id, label, icon, badge?, section? }[]', 'required', 'The pages. section starts a new group with that heading.'),
      plain('value, defaultValue', 'string', 'the first item', 'The current page.'),
      plain('onValueChange', '(id: string) => void', '', 'Receives the chosen page.'),
      plain('open, defaultOpen', 'boolean', 'true', 'Whether the labels show.'),
      plain('onOpenChange', '(open: boolean) => void', '', 'Called when it folds or opens, so you can remember it.'),
      plain('logo, name', 'ReactNode, string', '', 'Mark and name at the top.'),
      number('width', 'Width when open, in pixels.', 236, 180, 320, 2),
      number('duration', 'How long it takes to open or close, in milliseconds.', 380, 120, 1200, 10), box
    ],
    usage: a => `import SideRail from '@/components/juice/side-rail';\n\n<SideRail${a}\n  name="Fieldnote"\n  logo={<Logo />}\n  items={[{ id: 'home', label: 'Home', icon: <HomeIcon /> }]}\n  onValueChange={id => navigate(id)}\n/>`,
    Demo: Rail
  },
  {
    slug: 'section-trace', category: 'components', name: 'Section Trace',
    about: 'A table of contents with a line that follows every indent. The lit part covers exactly the sections on screen.',
    tip: 'Scroll the text, or press a heading.',
    draws: 'HTML and SVG', idle: 'Runs only while you scroll', reduced: 'Jumps instead of gliding',
    props: [
      plain('items', '{ id, label, depth? }[]', 'required', 'Ids of the headings on your page, in order. depth steps them in.'),
      plain('scroller', 'RefObject<HTMLElement>', 'the page', 'The scrolling element, when it is not the page.'),
      plain('offset', 'number', '0', 'Space a fixed header takes at the top, in pixels.'),
      plain('label', 'string', "'On this page'", 'Heading above the list.'),
      number('indent', 'How far each level steps in, in pixels.', 14, 0, 30, 1),
      number('line', 'Thickness of the line in pixels.', 2, 1, 6, 0.5), box
    ],
    usage: a => `import SectionTrace from '@/components/juice/section-trace';\n\n<SectionTrace${a}\n  offset={72}\n  items={[\n    { id: 'install', label: 'Install' },\n    { id: 'mac', label: 'On a Mac', depth: 1 }\n  ]}\n/>`,
    Demo: Contents
  },
  {
    slug: 'setup-list', category: 'components', name: 'Setup List',
    about: 'First steps for a new account. Finish one and the next opens by itself; finish them all and the list folds up.',
    tip: 'Press the buttons, or tick the steps in any order.',
    draws: 'HTML and SVG', idle: 'Runs only when something changes', reduced: 'Opens and folds at once',
    props: [
      plain('tasks', '{ id, title, text?, action? }[]', 'required', 'The steps in their best order.'),
      plain('done, defaultDone', 'string[]', '[]', 'Ids of finished steps.'),
      plain('onDoneChange', '(done: string[]) => void', '', 'Called when a step is ticked or unticked.'),
      plain('onAction', '(id: string) => void', '', 'Runs when a step’s button is pressed. Without it, the button finishes the step.'),
      plain('title, finished', 'string', "'Get set up'", 'Headings before and after everything is done.'),
      number('duration', 'How long a step takes to open, in milliseconds.', 420, 150, 1200, 10), box
    ],
    usage: a => `import SetupList from '@/components/juice/setup-list';\n\n<SetupList${a}\n  tasks={[{ id: 'logo', title: 'Add your logo', text: 'It appears on invoices.', action: 'Upload logo' }]}\n  onAction={id => open(id)}\n/>`,
    Demo: ({ settings, small }) => <Fit small={small} scale={0.62}><div style={{ width: 400, maxWidth: '100%', minHeight: small ? undefined : 390 }}><SetupList {...settings} tasks={TASKS} defaultDone={['logo']} /></div></Fit>
  },
  {
    slug: 'news-bar', category: 'components', name: 'News Bar',
    about: 'A strip for announcements across the top of a page. Messages turn over like a block, wait while you read, and the bar folds away when closed.',
    tip: 'Use the arrows, or close the bar.',
    draws: 'HTML and CSS', idle: 'Sleeps off screen, and waits under your pointer', reduced: 'Changes only when you press an arrow',
    props: [
      plain('items', '{ id, text, href?, link? }[]', 'required', 'The messages. link is the text of the link.'),
      plain('onDismiss', '() => void', '', 'Called after the bar has folded away, so you can remember it.'),
      plain('color, ink', 'string', 'theme colors', 'Background and text.'),
      plain('label', 'string', "'Announcements'", 'Name for screen readers.'),
      number('seconds', 'Seconds each message stays. 0 stops it from turning by itself.', 5, 0, 12, 0.5), box
    ],
    usage: a => `import NewsBar from '@/components/juice/news-bar';\n\n<NewsBar${a}\n  items={[{ id: 'shipping', text: 'Free shipping this week', href: '/shop', link: 'Shop now' }]}\n  onDismiss={() => localStorage.setItem('news', 'closed')}\n/>`,
    Demo: News
  },
  {
    slug: 'crumb-fold', category: 'micro', name: 'Crumb Fold',
    about: 'A path for deep pages. The middle folds into three dots and opens out in place, one step after another.',
    tip: 'Press the three dots.',
    draws: 'HTML and CSS', idle: 'Runs only when something changes', reduced: 'Opens at once',
    props: [
      plain('items', '{ label, href }[]', 'required', 'The path from the first page to this one.'),
      plain('label', 'string', "'Breadcrumb'", 'Name for screen readers.'),
      number('keep', 'Steps that stay visible. The first one and the last ones are kept.', 3, 2, 6, 1),
      number('duration', 'How long one step takes to unfold, in milliseconds.', 340, 100, 1000, 10), box
    ],
    usage: a => `import CrumbFold from '@/components/juice/crumb-fold';\n\n<CrumbFold${a}\n  items={[\n    { label: 'Files', href: '/files' },\n    { label: 'Clients', href: '/files/clients' },\n    { label: 'Photos', href: '/files/clients/photos' }\n  ]}\n/>`,
    Demo: ({ settings, small }) => <Fit small={small}><div onClick={event => { if ((event.target as Element).closest('a')) event.preventDefault(); }}><CrumbFold {...settings} items={PATH} /></div></Fit>
  }
];
