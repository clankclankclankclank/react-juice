import { useEffect, useState } from 'react';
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
  }
];
