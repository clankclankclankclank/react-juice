import { use, useEffect, useRef, useState } from 'react';
import { CATALOG, entryOf, type Listed } from './catalog';
import { Code, CopyButton } from './code';
import { Demo } from './demo';
import { installCommand, CATEGORIES, ORIGIN, pathOf, startSettings, type Entry, type Prop, type Settings } from './entry';
import { Card } from './catalog-card';
import { CodeIcon, Desktop, Expand, Eye, GitHub, Phone, Restart } from './icons';
import { PRO, REPO } from './links';
import { proFor } from './pro';
import sizes from './sizes.json';
import { track } from './track';

const attributes = (entry: Entry, settings: Settings) =>
  entry.props
    .filter(p => p.control && settings[p.name] !== p.control.start)
    .map(p => ` ${p.name}={${settings[p.name]}}`)
    .join('');


export default function ComponentPage({ entry: listed }: { entry: Listed }) {
  const entry = use(entryOf(listed));
  const [tab, setTab] = useState<'preview' | 'code'>('preview');
  const [phone, setPhone] = useState(false);
  const [run, setRun] = useState(0);
  const [settings, setSettings] = useState(() => startSettings(entry));
  const [copied, setCopied] = useState(false);
  // Pages are rendered ahead of time without the live part, which starts here in the browser.
  const [live, setLive] = useState(false);
  useEffect(() => setLive(true), []);
  const stage = useRef<HTMLDivElement>(null);
  const usage = entry.usage(attributes(entry, settings));
  const family = CATALOG.filter(e => e.category === entry.category);
  const place = family.indexOf(listed);
  const next = [1, 2].map(step => family[(place + step) % family.length]);
  const install = installCommand(entry.slug);
  const took = (what: string) => () => {
    track(what, { component: entry.slug });
    setCopied(true);
  };
  const getIt = <GetIt entry={listed} command={install} onCopy={took('Copy install')} copied={copied} />;
  const controls = entry.props.filter(p => p.control);
  const changed = controls.some(p => settings[p.name] !== p.control!.start);
  const prompt = `Add the ${entry.name} component from React Juice to this project.\n\nInstall it:\n${install}\n\nUse it like this:\n${usage}\n\n${entry.about} It reads the theme's CSS variables (--primary, --background, --radius), so keep those defined.`;

  return (
    <>
      <main id="main">
        <h1>{entry.name}</h1>
        <p className="lead">{entry.about}</p>
        <div className="toolbar">
          <div className="segments labelled" role="group" aria-label="View">
            <button type="button" aria-pressed={tab === 'preview'} onClick={() => setTab('preview')}><Eye /> Preview</button>
            <button type="button" aria-pressed={tab === 'code'} onClick={() => setTab('code')}><CodeIcon /> Code</button>
          </div>
          <div className="toolbar-end">
            {tab === 'preview' && (
              <div className="segments" role="group" aria-label="Preview size">
                <button type="button" aria-label="Full width" title="Full width" aria-pressed={!phone} onClick={() => setPhone(false)}><Desktop /></button>
                <button type="button" aria-label="Phone width" title="Phone width" aria-pressed={phone} onClick={() => setPhone(true)}><Phone /></button>
                <button type="button" aria-label="Full screen" title="Full screen" onClick={() => stage.current?.requestFullscreen?.()}><Expand /></button>
              </div>
            )}
            <CopyButton text={prompt} label="Copy for AI" onCopy={took('Copy prompt')} />
          </div>
        </div>

        {tab === 'preview' ? (
          <>
            <div className="frame">
              <div ref={stage} className="stage" data-phone={phone}>
                {live && <Demo key={run} entry={listed} settings={settings} />}
                <button type="button" className="button square restart" aria-label="Restart preview" title="Restart preview" onClick={() => setRun(run + 1)}><Restart /></button>
              </div>
            </div>
            <p className="tip">{entry.tip}</p>
            <div className="get-here">{getIt}</div>
            <section className="panel" aria-labelledby="customize">
              <div className="panel-head">
                <h2 id="customize">Customize</h2>
                <button type="button" className="button quiet" disabled={!changed} onClick={() => setSettings(startSettings(entry))}>Reset</button>
              </div>
              <div className="controls">
                {controls.map(prop => (
                  <Control key={prop.name} prop={prop} value={settings[prop.name]} onChange={value => setSettings({ ...settings, [prop.name]: value })} />
                ))}
              </div>
            </section>
            <Code title="Use it with these settings" code={usage} onCopy={took('Copy usage')} />
            <PropsTable props={entry.props} />
          </>
        ) : (
          <div className="stack">
            <Code title="Install" lang="bash" code={install} onCopy={took('Copy install')} />
            <Code title="Use it" code={usage} onCopy={took('Copy usage')} />
            <Source slug={entry.slug} onCopy={took('Copy source')} />
          </div>
        )}
        <section className="more" aria-labelledby="more">
          <h2 id="more">More in {CATEGORIES[entry.category].toLowerCase()}</h2>
          <div>{next.map(e => <Card key={pathOf(e)} entry={e} />)}</div>
        </section>
      </main>
      <aside className="rail" aria-label="About this component">
        <div className="get-side">{getIt}</div>
        <section className="panel">
          <h2>What it costs</h2>
          <p className="cost"><strong>{sizes[entry.slug as keyof typeof sizes]} KB</strong> minified and gzipped</p>
          <dl>
            <div><dt>Packages to add</dt><dd>None</dd></div>
            <div><dt>Draws with</dt><dd>{entry.draws}</dd></div>
            <div><dt>At rest</dt><dd>{entry.idle}</dd></div>
            <div><dt>Reduced motion</dt><dd>{entry.reduced}</dd></div>
          </dl>
        </section>
      </aside>
    </>
  );
}

/** The install command. It sits beside the preview, or right under it where there is no room beside. */
function GetIt({ entry, command, onCopy, copied }: { entry: Listed; command: string; onCopy: () => void; copied: boolean }) {
  const [sent, setSent] = useState(false);
  const url = ORIGIN + pathOf(entry), pro = proFor(entry);
  const send = () => {
    track('Send to computer', { component: entry.slug });
    // Closing the share sheet without picking anything is fine, so nothing is said about it.
    if (navigator.share) navigator.share({ title: `${entry.name} from React Juice`, url }).catch(() => {});
    else navigator.clipboard.writeText(url).then(() => setSent(true), () => {});
  };
  return (
    <section className="panel get">
      <h2>Install</h2>
      <p className="command">{command}</p>
      <CopyButton text={command} label="Copy command" className="button primary wide" onCopy={onCopy} />
      <button type="button" className="button wide send" onClick={send}><Desktop /> <span aria-live="polite">{sent ? 'Link copied' : 'Send to my computer'}</span></button>
      <div role="status">
        {copied && (
          <div className="thanks">
            <p>If {entry.name} helps you, a star helps the next person find it.</p>
            <a className="button solid wide" href={REPO}><GitHub /> Star on GitHub</a>
            <a className="thanks-pro" href={`${PRO}/components/${pro.slug}`}>
              <img src={`${PRO}/share/${pro.slug}.jpg`} alt="" width="1200" height="630" />
              <strong>{pro.name}</strong>
              <span>{pro.about} Try it on Pro.</span>
            </a>
          </div>
        )}
      </div>
    </section>
  );
}

/** Shows the same files the install command adds, so the two can never drift apart. */
function Source({ slug, onCopy }: { slug: string; onCopy: () => void }) {
  const [files, setFiles] = useState<{ path: string; content: string }[] | 'failed'>([]);
  useEffect(() => {
    const stop = new AbortController();
    fetch(`/r/${slug}.json`, { signal: stop.signal })
      .then(response => response.json())
      .then(item => setFiles(item.files), () => stop.signal.aborted || setFiles('failed'));
    return () => stop.abort();
  }, [slug]);
  if (files === 'failed') return <p className="tip">The source didn't load. Check your connection, then open this tab again.</p>;
  return files.map(file => <Code key={file.path} title={file.path} code={file.content} onCopy={onCopy} />);
}

const sentence = (name: string) => name[0].toUpperCase() + name.slice(1);

function Control({ prop, value, onChange }: { prop: Prop; value: number | boolean; onChange: (value: number | boolean) => void }) {
  const { min = 0, max = 1, step = 1, label = sentence(prop.name) } = prop.control!;
  if (typeof value === 'boolean') {
    return (
      <label className="control switch" title={prop.about}>
        <span>{label}</span>
        <input type="checkbox" role="switch" checked={value} onChange={e => onChange(e.target.checked)} />
      </label>
    );
  }
  return (
    <label className="control range" title={prop.about} style={{ '--at': (value - min) / (max - min) } as React.CSSProperties}>
      <span>{label}</span>
      <output>{Number(value.toFixed(2))}</output>
      <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(e.target.valueAsNumber)} />
    </label>
  );
}

function PropsTable({ props }: { props: Prop[] }) {
  return (
    <section className="panel" aria-labelledby="props">
      <div className="panel-head"><h2 id="props">Props</h2></div>
      <table className="props">
        <thead><tr><th>Name and type</th><th>What it does</th></tr></thead>
        <tbody>
          {props.map(p => (
            <tr key={p.name}>
              <th scope="row"><code>{p.name}</code><code className="type">{p.type}</code></th>
              <td>
                {p.about}
                {p.default === 'required' ? <span className="need">Required</span> : p.default && p.default !== 'none' && <span className="start">Default <code>{p.default}</code></span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
