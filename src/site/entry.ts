import type { ReactNode } from 'react';

export type Value = number | boolean;
export type Settings = Record<string, Value>;

export interface Prop {
  name: string;
  type: string;
  default: string;
  about: string;
  /** Present when the prop gets a control under the preview. */
  control?: { start: Value; min?: number; max?: number; step?: number; label?: string };
}

export interface Entry {
  slug: string;
  category: 'text' | 'backgrounds' | 'components' | 'micro';
  name: string;
  about: string;
  tip: string;
  draws: string;
  idle: string;
  reduced: string;
  props: Prop[];
  usage: (attributes: string) => string;
  Demo: (props: { settings: Settings; small?: boolean }) => ReactNode;
}

export const CATEGORIES = { components: 'Components', micro: 'Micro', text: 'Text', backgrounds: 'Backgrounds' } as const;

export const number = (name: string, about: string, start: number, min: number, max: number, step: number, label?: string): Prop => ({
  name, about, type: 'number', default: String(start), control: { start, min, max, step, label }
});
export const toggle = (name: string, about: string, start: boolean, label?: string): Prop => ({
  name, about, type: 'boolean', default: String(start), control: { start, label }
});
export const plain = (name: string, type: string, fallback: string, about: string): Prop => ({ name, type, default: fallback, about });

export const startSettings = (entry: Entry): Settings =>
  Object.fromEntries(entry.props.flatMap(p => (p.control ? [[p.name, p.control.start]] : [])));

export const pathOf = (entry: Pick<Entry, 'category' | 'slug'>) => `/${entry.category}/${entry.slug}`;
/** Pages are also rendered ahead of time, where there is no address bar to read. */
export const ORIGIN = import.meta.env.DEV && typeof location !== 'undefined' ? location.origin : 'https://reactjuice.dev';
export const installCommand = (slug: string) => `npx shadcn@latest add ${ORIGIN}/r/${slug}.json`;
