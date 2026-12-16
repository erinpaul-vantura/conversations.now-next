import type { CSSProperties } from 'react';

export type Variables = CSSProperties & { [key: `--${string}`]: string | number };
export type Row = { label: string; value: string; href?: string };
export type Draft = { title?: string; meta?: Row[]; intro?: string[]; sections?: { h: string; p: string[] }[] };
export type Card = { count: number; pattern: string; alts: string[]; preview?: number; lockText?: string; agents?: string[] };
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
  briefing: Card;
  flow: { opener: string[]; branches: Branch[]; cards: Record<string, Card>; cta: string };
  messaging: { verified?: boolean; destination?: string; display?: string; startText?: string };
  wallpaper: { src: string; tint: string; side: string; react: string; menu: string };
  companion: {
    brand: string; purpose: string; operator: string; operatorUrl?: string; scope: string; automatedNote: string;
    vars: Record<string, string>; draftLabel?: string; drafts?: Record<string, Draft>;
  };
};
export type Content = {
  entries: Entry[];
  featured: string[];
  categories: { id: string; name: string }[];
  icons: Record<string, { src: string }>;
  platform: {
    name: string; operator: string; operatorUrl: string; draftLabel: string; drafts: Record<string, Draft>;
    agentTemplates: Record<string, Draft>; privacyRequests?: { label: string; href: string };
  };
};

const mobileCopy: Record<string, string> = {
  'Hey, I’m Live Wide by Dr. Kavin Mistry!': 'Hey, I’m Live Wide by Dr. Mistry!',
  'Here’s a sample. This one’s all about focus': 'Here’s a sample all about focus',
};
const keepLastWords = new Set(['opener', 'reply', 'after', 'pitch', 'addLine', 'ack', 'cta']);

// The copy and asset paths are resolved once, at fetch time, even on subsequent resizes.
function normalize(value: unknown, mobile: boolean, flow = false, join = false, root = '/live-wide/'): unknown {
  if (typeof value === 'string') {
    const text = (mobile && mobileCopy[value]) || value;
    if (text.startsWith('assets/')) return root + text;
    return join && text.indexOf(' ') > 0 && text.length > 24 ? text.replace(/ (\S+)\s*$/, '\u00a0$1') : text;
  }
  if (Array.isArray(value)) return value.map(x => normalize(x, mobile, flow, join, root));
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value).map(([key, x]) => [
        key,
        normalize(x, mobile, flow || key === 'flow', join || (flow && keepLastWords.has(key)), root),
      ]),
    );
  return value;
}
async function json(path: string, signal: AbortSignal) {
  const response = await fetch(path, { signal });
  if (!response.ok) throw new Error('Conversation content unavailable');
  return response.json();
}
export const bookingId = 'conversations-now';
type Booking = { entry: Omit<Entry, 'id' | 'category'>; icons: Content['icons']; booking?: { url?: string } };
// Booking stays opt-in until the homepage switch. Same merge as the handoff's booking-chat/boot.js.
export function mergeBooking(data: Content, booking: Booking): Content {
  const original = data.entries.find(e => e.id === 'live-wide');
  const entry = { ...booking.entry, id: bookingId, category: original?.category ?? '' } as Entry;
  return {
    ...data,
    entries: [entry, ...data.entries.filter(e => e.id !== bookingId)],
    icons: { ...data.icons, ...booking.icons },
    featured: [...new Set([bookingId, ...data.featured])],
  };
}
export async function loadContent(signal: AbortSignal, withBooking = false) {
  const mobile = window.innerWidth < 600;
  const [base, booking] = await Promise.all([
    json('/live-wide/content-livewide.json', signal),
    // A missing booking file must not take Live Wide down with it.
    withBooking ? json('/booking-chat/content-conversations.json', signal).catch(() => null) : null,
  ]);
  // This bundled JSON has the site's content schema. Normalization rewrites string values only.
  let data = normalize(base, mobile) as Content;
  if (!Array.isArray(data?.entries)) throw new Error('Conversation content unavailable');
  if (booking?.entry) data = mergeBooking(data, normalize(booking, mobile, false, false, '/booking-chat/') as Booking);
  for (const entry of data.entries) {
    entry.messaging ||= {};
    entry.prompts ??= [];
  }
  return data;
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
