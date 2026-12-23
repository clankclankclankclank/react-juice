'use client';

import { useEffect, useId, useRef, useState, type ComponentProps, type DragEvent } from 'react';

export interface MailSlotFile {
  id: string;
  name: string;
  /** Size in bytes. */
  size: number;
  /** How much has been sent, from 0 to 1. */
  progress: number;
  /** Set it when sending failed. The sheet comes back out of the slot. */
  error?: string;
}

export interface MailSlotProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The files on their way. You send them, and update progress as they go. */
  files: readonly MailSlotFile[];
  /** Called with the files that passed the checks. */
  onAdd: (files: File[]) => void;
  /** Adds a remove button to each file. */
  onRemove?: (id: string) => void;
  /** Adds a retry button to files that failed. */
  onRetry?: (id: string) => void;
  /** Kinds of file to take, written as for a file input: '.pdf, image/*'. */
  accept?: string;
  /** Largest file to take, in bytes. */
  maxSize?: number;
  multiple?: boolean;
  disabled?: boolean;
  /** Height of each sheet of paper, in pixels. */
  sheet?: number;
  /** How crooked the sheets stand, in degrees. */
  tilt?: number;
  labels?: Partial<typeof ENGLISH>;
}

const ENGLISH = {
  drop: 'Drop files here, or choose them',
  over: 'Let go to send',
  hint: '',
  remove: 'Remove',
  retry: 'Try again',
  sent: 'Sent',
  wrongType: "isn't a kind of file we take",
  tooBig: 'is too big. The limit is'
};

const weigh = (bytes: number) => (bytes < 1e6 ? `${Math.max(1, Math.round(bytes / 1e3))} KB` : `${(bytes / 1e6).toFixed(bytes < 1e7 ? 1 : 0)} MB`);
const kind = (name: string) => (name.includes('.') ? name.split('.').at(-1)!.slice(0, 4).toUpperCase() : 'FILE');
const lean = (i: number) => [-1, 0.6, -0.35, 1, -0.7, 0.3][i % 6];

/** The same rule browsers use for a file input's accept attribute. Dropped files skip it otherwise. */
function accepts(file: File, accept: string) {
  return accept.split(',').some(entry => {
    const rule = entry.trim().toLowerCase();
    if (rule.startsWith('.')) return file.name.toLowerCase().endsWith(rule);
    return rule.endsWith('/*') ? file.type.startsWith(rule.slice(0, -1)) : file.type === rule;
  });
}

const quiet = { border: 0, borderRadius: 'calc(var(--radius, 10px) * 0.6)', background: 'none', color: 'inherit', font: 'inherit', cursor: 'pointer' } as const;

/** File upload where every file is a sheet of paper that feeds through a slot as it sends. */
export default function MailSlot({ files, onAdd, onRemove, onRetry, accept, maxSize, multiple = true, disabled = false, sheet = 104, tilt = 4, labels, style, ...rest }: MailSlotProps) {
  const text = { ...ENGLISH, ...labels };
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [refused, setRefused] = useState<string[]>([]);

  const take = (list: FileList) => {
    const good: File[] = [];
    const bad: string[] = [];
    for (const file of multiple ? list : [...list].slice(0, 1)) {
      if (accept && !accepts(file, accept)) bad.push(`${file.name} ${text.wrongType}.`);
      else if (maxSize && file.size > maxSize) bad.push(`${file.name} ${text.tooBig} ${weigh(maxSize)}.`);
      else good.push(file);
    }
    setRefused(bad);
    if (good.length) onAdd(good);
  };
  const drag = (event: DragEvent) => {
    if (disabled || !event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    setOver(true);
  };
  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    if (!disabled) take(event.dataTransfer.files);
  };

  const standing = files.slice(-6);
  const sent = files.filter(file => file.progress >= 1 && !file.error).length;
  const spread = standing.length > 1 ? Math.min(78, 300 / (standing.length - 1)) : 0;

  return (
    <div {...rest} style={{ position: 'relative', width: '100%', textAlign: 'left', ...style }}>
      <button
        type="button"
        disabled={disabled}
        aria-describedby={text.hint ? `${id}hint` : undefined}
        onClick={() => input.current?.click()}
        onDragEnter={drag}
        onDragOver={drag}
        onDragLeave={event => !event.currentTarget.contains(event.relatedTarget as Node | null) && setOver(false)}
        onDrop={drop}
        style={{ ...quiet, display: 'block', position: 'relative', boxSizing: 'border-box', width: '100%', padding: '0 0 22px', borderRadius: 'calc(var(--radius, 10px) * 1.3)', background: 'var(--card, #f4f4f5)', color: 'var(--card-foreground, inherit)', cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.5 : 1 }}
      >
        <span aria-hidden style={{ display: 'block', position: 'relative', height: sheet + 34, overflow: 'hidden' }}>
          {!standing.some(file => file.progress < 1 || file.error) && (
            <svg width="34" height="34" viewBox="0 0 34 34" fill="none" stroke="var(--muted-foreground, #888)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ position: 'absolute', left: '50%', bottom: over ? 14 : 26, translate: '-50%', transition: 'bottom 0.25s cubic-bezier(0.3, 1.6, 0.5, 1)' }}><path d="M17 5v23M8 19.5l9 9 9-9" /></svg>
          )}
          {standing.map((file, i) => <Sheet key={file.id} file={file} height={sheet} x={(i - (standing.length - 1) / 2) * spread} tilt={tilt * lean(files.indexOf(file))} />)}
        </span>
        <span
          aria-hidden
          style={{ display: 'block', width: 'min(430px, 88%)', height: over ? 15 : 9, margin: `${over ? -3 : 0}px auto`, borderRadius: 10, background: 'color-mix(in srgb, var(--background, #000) 22%, #000)', boxShadow: over ? '0 0 0 2px var(--primary, #4f8dff), 0 0 26px color-mix(in srgb, var(--primary, #4f8dff) 60%, transparent)' : '0 0 0 2px var(--muted, #8884)', transition: 'height 0.2s, margin 0.2s, box-shadow 0.2s' }}
        />
        <span style={{ display: 'block', marginTop: 18, textAlign: 'center', fontWeight: 600 }}>{over ? text.over : text.drop}</span>
        {text.hint && <span id={`${id}hint`} style={{ display: 'block', marginTop: 3, textAlign: 'center', fontSize: 14, color: 'var(--muted-foreground, #888)' }}>{text.hint}</span>}
      </button>
      <input
        ref={input}
        type="file"
        hidden
        accept={accept}
        multiple={multiple}
        onChange={event => {
          if (event.target.files) take(event.target.files);
          // Lets someone choose the same file twice.
          event.target.value = '';
        }}
      />
      <div role="alert" style={{ color: 'var(--destructive, #e5484d)', fontSize: 14 }}>
        {refused.map(line => <p key={line} style={{ margin: '10px 4px 0' }}>{line}</p>)}
      </div>
      <span role="status" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>{files.length > 0 && `${text.sent} ${sent} / ${files.length}`}</span>
      {files.length > 0 && (
        <ul style={{ display: 'grid', gap: 2, margin: '10px 0 0', padding: 0, listStyle: 'none' }}>
          {files.map(file => {
            const done = file.progress >= 1 && !file.error;
            return (
              <li key={file.id} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0 12px', minHeight: 40, padding: '0 6px', fontSize: 15 }}>
                <span style={{ flex: '1 1 110px', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{file.name}</span>
                {file.error ? (
                  <span style={{ color: 'var(--destructive, #e5484d)', fontSize: 14 }}>{file.error}</span>
                ) : (
                  <span role="progressbar" aria-label={file.name} aria-valuenow={Math.round(file.progress * 100)} style={{ color: done ? 'var(--primary, #4f8dff)' : 'var(--muted-foreground, #888)', fontSize: 14, fontVariantNumeric: 'tabular-nums' }}>
                    {done ? text.sent : `${Math.round(file.progress * 100)}% of ${weigh(file.size)}`}
                  </span>
                )}
                {file.error && onRetry && <button type="button" onClick={() => onRetry(file.id)} style={{ ...quiet, height: 30, padding: '0 10px', background: 'var(--muted, #8883)', fontSize: 14 }}>{text.retry}</button>}
                {onRemove && (
                  <button type="button" aria-label={`${text.remove} ${file.name}`} title={text.remove} onClick={() => onRemove(file.id)} style={{ ...quiet, width: 30, height: 30, padding: 0, color: 'var(--muted-foreground, #888)' }}>
                    <svg aria-hidden width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" style={{ display: 'block', margin: 'auto' }}><path d="M1.5 1.5l9 9M10.5 1.5l-9 9" /></svg>
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Sheet({ file, height, x, tilt }: { file: MailSlotFile; height: number; x: number; tilt: number }) {
  const paper = useRef<HTMLSpanElement>(null);
  const failed = !!file.error;
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  useEffect(() => {
    if (!calm()) paper.current?.animate([{ translate: `0 ${-height * 1.5}px`, rotate: '9deg' }, { translate: '0 0', rotate: '0deg' }], { duration: 460, easing: 'cubic-bezier(0.25, 1.3, 0.45, 1)' });
  }, [height]);
  useEffect(() => {
    if (failed && !calm()) paper.current?.animate([0, -7, 6, -4, 2, 0].map(px => ({ translate: `${px}px 0` })), { duration: 380, delay: 260 });
  }, [failed]);
  // A sheet that hasn't started yet already has its foot in the slot.
  const depth = failed ? 0.12 : 0.1 + 0.95 * Math.min(1, Math.max(0, file.progress));
  return (
    <span style={{ position: 'absolute', left: '50%', bottom: 0, transform: `translate(calc(-50% + ${x}px), ${depth * height}px) rotate(${tilt * (1 - file.progress)}deg)`, transformOrigin: '50% 100%', transition: 'transform 0.45s cubic-bezier(0.3, 1.1, 0.5, 1)' }}>
      <span ref={paper} style={{ display: 'grid', alignContent: 'start', gap: 7, boxSizing: 'border-box', width: height * 0.76, height, padding: '11px 11px 0', borderRadius: '5px 5px 0 0', background: failed ? 'color-mix(in srgb, var(--destructive, #e5484d) 22%, #fff)' : '#fff', color: '#1b1b1f', boxShadow: '0 1px 0 #0001, 0 6px 18px rgb(0 0 0 / 0.28)', textAlign: 'left' }}>
        <span style={{ fontSize: 13, fontWeight: 700, lineHeight: 1, color: failed ? '#b3261e' : 'color-mix(in srgb, var(--primary, #4f8dff) 80%, #000)' }}>{kind(file.name)}</span>
        {[1, 0.8, 0.94, 0.6].map((width, i) => <span key={i} style={{ width: `${width * 100}%`, height: 4, borderRadius: 4, background: '#1b1b1f1f' }} />)}
      </span>
    </span>
  );
}
