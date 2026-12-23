import { useEffect, useRef, useState } from 'react';
import { CATALOG } from './catalog';
import { Code, CopyButton } from './code';
import { installCommand, CATEGORIES, pathOf, startSettings, type Entry, type Prop, type Settings } from './entry';
import { Card } from './catalog-card';
import { CodeIcon, Desktop, Expand, Eye, Phone, Restart } from './icons';
import sizes from './sizes.json';

const attributes = (entry: Entry, settings: Settings) =>
  entry.props
    .filter(p => p.control && settings[p.name] !== p.control.start)
    .map(p => ` ${p.name}={${settings[p.name]}}`)
    .join('');


export default function ComponentPage({ entry }: { entry: Entry }) {
  const [tab, setTab] = useState<'preview' | 'code'>('preview');
  const [phone, setPhone] = useState(false);
  const [run, setRun] = useState(0);
  const [settings, setSettings] = useState(() => startSettings(entry));
  const stage = useRef<HTMLDivElement>(null);
  const usage = entry.usage(attributes(entry, settings));
  const family = CATALOG.filter(e => e.category === entry.category);
  const place = family.indexOf(entry);
  const next = [1, 2].map(step => family[(place + step) % family.length]);
  const install = installCommand(entry.slug);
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
            <CopyButton text={prompt} label="Copy for AI" />
          </div>
        </div>

        {tab === 'preview' ? (
          <>
            <div className="frame">
              <div ref={stage} className="stage" data-phone={phone}>
                <entry.Demo key={run} settings={settings} />
                <button type="button" className="button square restart" aria-label="Restart preview" title="Restart preview" onClick={() => setRun(run + 1)}><Restart /></button>
              </div>
            </div>
            <p className="tip">{entry.tip}</p>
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
            <Code title="Use it with these settings" code={usage} />
            <PropsTable props={entry.props} />
          </>
        ) : (
          <div className="stack">
            <Code title="Install" lang="bash" code={install} />
            <Code title="Use it" code={usage} />
            <Source slug={entry.slug} />
          </div>
        )}
        <section className="more" aria-labelledby="more">
          <h2 id="more">More in {CATEGORIES[entry.category].toLowerCase()}</h2>
          <div>{next.map(e => <Card key={pathOf(e)} entry={e} />)}</div>
        </section>
      </main>
      <aside className="rail" aria-label="About this component">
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
        <section className="panel">
          <h2>Install</h2>
          <p className="command">{install}</p>
          <CopyButton text={install} label="Copy command" className="button primary wide" />
        </section>
      </aside>
    </>
  );
}

/** Shows the same files the install command adds, so the two can never drift apart. */
function Source({ slug }: { slug: string }) {
  const [files, setFiles] = useState<{ path: string; content: string }[] | 'failed'>([]);
  useEffect(() => {
    const stop = new AbortController();
    fetch(`/r/${slug}.json`, { signal: stop.signal })
      .then(response => response.json())
      .then(item => setFiles(item.files), () => stop.signal.aborted || setFiles('failed'));
    return () => stop.abort();
  }, [slug]);
  if (files === 'failed') return <p className="tip">The source didn't load. Check your connection, then open this tab again.</p>;
  return files.map(file => <Code key={file.path} title={file.path} code={file.content} />);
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
      <div className="table" tabIndex={0} role="region" aria-labelledby="props">
        <table>
          <thead><tr><th>Name</th><th>Type</th><th>Default</th><th>What it does</th></tr></thead>
          <tbody>
            {props.map(p => (
              <tr key={p.name}>
                <td><code>{p.name}</code></td>
                <td><code className="type">{p.type}</code></td>
                <td>{p.default && <code className="chip">{p.default}</code>}</td>
                <td>{p.about}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
