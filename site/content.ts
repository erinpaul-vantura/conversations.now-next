import { bookingId, clients } from './clients';
export { bookingId } from './clients';
import type { CSSProperties } from 'react';

export type Variables = CSSProperties & { [key: `--${string}`]: string | number };
export type Row = { label: string; value: string; href?: string };
export type Draft = { title?: string; meta?: Row[]; intro?: string[]; sections?: { h: string; p: string[] }[] };
export type Card = { count: number; pattern: string; alts: string[]; preview?: number; lockText?: string };
export type Branch = {
  key?: string; label: string; react?: string; reply: string[]; card?: string; after?: string[]; options?: Branch[]; final?: string;
  finalPhrase?: string;
};
export type Entry = {
  id: string;
  title: string;
  displayName: string;
  category: string;
  publisher: string;
  description: string;
  shortDescription: string;
  iconKey: string;
  pinned?: boolean;
  prompts: string[];
  flow: { opener: string[]; branches: Branch[]; cards?: Record<string, Card>; preloadCard?: string; cta: string };
  messaging: { verified?: boolean; destination?: string; display?: string; startText?: string };
  wallpaper: { src: string; tint: string; side: string; react: string; menu: string };
  companion?: { draftLabel?: string; drafts: Record<string, Draft> };
};
export type Content = {
  entries: Entry[];
  featured: string[];
  categories: { id: string; name: string }[];
  icons: Record<string, { src: string }>;
  platform: {
    name: string; operator: string; operatorUrl: string; draftLabel: string; drafts: Record<string, Draft>;
    privacyRequests?: { label: string; href: string };
  };
};

const keepLastWords = new Set(['opener', 'reply', 'after', 'pitch', 'addLine', 'ack', 'cta']);

// The copy and asset paths are resolved once, at fetch time, even on subsequent resizes.
function normalize(value: unknown, root: string, copy: Record<string, string>, flow = false, join = false): unknown {
  if (typeof value === 'string') {
    const text = Object.hasOwn(copy, value) ? copy[value] : value;
    if (text.startsWith('assets/')) return root + text;
    return join && text.indexOf(' ') > 0 && text.length > 24 ? text.replace(/ (\S+)\s*$/, '\u00a0$1') : text;
  }
  if (Array.isArray(value)) return value.map(x => normalize(x, root, copy, flow, join));
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value).map(([key, x]) => [
        key,
        normalize(x, root, copy, flow || key === 'flow', join || (flow && keepLastWords.has(key))),
      ]),
    );
  return value;
}
async function json(path: string, signal: AbortSignal) {
  const response = await fetch(path, { signal });
  if (!response.ok) throw new Error('Conversation content unavailable');
  return response.json();
}
type ClientFile = { entry: Entry; icons: Content['icons']; mobileCopy?: Record<string, string> };

export async function loadContent(signal: AbortSignal, withBooking = false): Promise<Content> {
  const mobile = window.innerWidth < 600;
  const selected = clients.filter(client => withBooking || client.id !== bookingId);
  const [platform, files] = await Promise.all([
    json('/platform.json', signal),
    Promise.all(selected.map(async ({ id, content }) => {
      // A missing client must not prevent the other conversations from opening.
      const file: ClientFile | null = await json(content, signal).catch(() => null);
      if (file?.entry?.id !== id || !file.icons?.[file.entry.iconKey]) return null;
      const flow = file.entry.flow;
      if (!Array.isArray(flow?.opener) || !Array.isArray(flow.branches)) return null;
      const root = content.slice(0, content.lastIndexOf('/') + 1);
      return normalize(file, root, mobile ? file.mobileCopy ?? {} : {}) as ClientFile;
    })),
  ]);
  const entries: Entry[] = [];
  const icons: Content['icons'] = {};
  for (const file of files) {
    if (!file) continue;
    const { entry } = file;
    entry.messaging ||= {};
    entry.prompts ??= [];
    entries.push(entry);
    icons[entry.id] = file.icons[entry.iconKey];
    entry.iconKey = entry.id;
  }
  if (!entries.length) throw new Error('Conversation content unavailable');
  return { ...platform, entries, icons };
}

export function splitTitle(title: string) {
  const match = /^(.+)(\.now)$/.exec(title);
  return { tA: match?.[1] ?? title, tB: match?.[2] ?? '' };
}
export function iconUrl(data: Content, entry: Entry) {
  const src = data.icons[entry.iconKey]?.src;
  return src ? 'url("' + src + '")' : 'none';
}

export function wallpaperStyle(entry?: Entry): Variables {
  const wall = entry?.wallpaper;
  return wall ? {
    '--wx-img': `url("${wall.src}")`,
    '--wx-bg': wall.tint,
    '--wx-side': wall.side,
    '--wx-react': wall.react,
    '--wx-menu': wall.menu,
  } : {};
}
