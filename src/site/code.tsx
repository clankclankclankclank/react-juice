import { useEffect, useState } from 'react';
import { Check, Copy } from './icons';

const load = async () => {
  const [{ createHighlighterCore }, { createJavaScriptRegexEngine }, tsx, bash, light, dark] = await Promise.all([
    import('shiki/core'),
    import('shiki/engine/javascript'),
    import('shiki/langs/tsx.mjs'),
    import('shiki/langs/bash.mjs'),
    import('shiki/themes/github-light.mjs'),
    import('shiki/themes/github-dark-default.mjs')
  ]);
  return createHighlighterCore({ themes: [light, dark], langs: [tsx, bash], engine: createJavaScriptRegexEngine() });
};
let highlighter: ReturnType<typeof load> | undefined;

export function CopyButton({ text, label = 'Copy', className = 'button quiet', onCopy }: { text: string; label?: string; className?: string; onCopy?: () => void }) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle');
  useEffect(() => {
    if (state === 'idle') return;
    const timer = setTimeout(() => setState('idle'), 1600);
    return () => clearTimeout(timer);
  }, [state]);
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        onCopy?.();
        navigator.clipboard.writeText(text).then(() => setState('done'), () => setState('failed'));
      }}
    >
      {state === 'done' ? <Check /> : <Copy />}
      <span aria-live="polite">{state === 'done' ? 'Copied' : state === 'failed' ? 'Select and copy it' : label}</span>
    </button>
  );
}

export function Code({ code, lang = 'tsx', title, onCopy }: { code: string; lang?: 'tsx' | 'bash'; title?: string; onCopy?: () => void }) {
  const [html, setHtml] = useState('');
  useEffect(() => {
    let live = true;
    highlighter ??= load();
    highlighter.then(h => {
      if (live) setHtml(h.codeToHtml(code, { lang, themes: { light: 'github-light', dark: 'github-dark-default' }, defaultColor: false }));
    });
    return () => {
      live = false;
    };
  }, [code, lang]);
  return (
    <figure className="code">
      <figcaption>
        <span>{title}</span>
        <CopyButton text={code} onCopy={onCopy} />
      </figcaption>
      {html ? <div tabIndex={0} dangerouslySetInnerHTML={{ __html: html }} /> : <div tabIndex={0}><pre>{code}</pre></div>}
    </figure>
  );
}
