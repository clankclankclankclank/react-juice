import { Code } from './code';
import { installCommand } from './entry';
import { track } from './track';

const TOKENS = `:root {
  --background: #ffffff;
  --card: #f4f4f5;
  --card-foreground: #101012;
  --muted: #e6e6e9;
  --muted-foreground: #63636b;
  --border: #dcdce0;
  --primary: #1f5fe0;
  --primary-foreground: #ffffff;
  --radius: 12px;
}`;

export default function Installation() {
  return (
    <main id="main" className="prose">
      <h1>Installation</h1>
      <p className="lead">Components are copied into your project, so the code is yours to change. There's no package to keep updated.</p>
      <h2>Install with a command</h2>
      <p>You need React 19 and a <code>components.json</code> file. If you don't have one, run <code>npx shadcn@latest init</code> first. Then add any component:</p>
      <Code title="Terminal" lang="bash" code={installCommand('one-light')} onCopy={() => track('Copy install', { component: 'one-light' })} />
      <p>The command also adds the small shared helpers a component needs, once each.</p>
      <h2>Or copy the files</h2>
      <p>Open a component, choose Code, and copy each file to the path shown above it. The <code>@/</code> in the imports should point to your source folder.</p>
      <h2>Colors and corners</h2>
      <p>If you use shadcn/ui with Tailwind 4, your theme already works. Otherwise, define these variables and every component picks them up:</p>
      <Code title="styles.css" code={TOKENS} />
      <p>Values must be complete colors, such as <code>#1f5fe0</code> or <code>oklch(…)</code>.</p>
    </main>
  );
}
