export type ClientHandoff =
  | { kind: 'sms' }
  | { kind: 'external'; url: string; forwardUtm?: boolean };

export type WidgetEnding =
  | { type: 'text'; phrase?: string }
  | { type: 'qr' | 'link'; url: string; label?: string };

export type ClientWidget = {
  enabled: boolean;
  invite?: string;
  accent?: string;
  scheme?: 'wall' | 'light';
  ask?: string;
  legal?: string;
  about?: string;
  terms?: string;
  privacy?: string;
  end?: WidgetEnding;
  // Optional CSP frame-ancestors allowlist (defaults to '*' for public embeds).
  allowedOrigins?: string[];
};

export type Client = {
  // Identity & assets
  id: string;
  title: string;
  description: string;
  shareTitle?: string;
  content: string;
  icon: string;
  touchIcon: string;
  image: string;
  color: string;
  preload: string[];

  // Capabilities
  home?: boolean;
  defaultFallback?: boolean;
  companionPages?: boolean;
  defaultSidebarHidden?: boolean;
  handoff: ClientHandoff;
  cta?: {
    pill: string;
    ask: string;
    openLabel: string;
    askLabel: string;
  };
  messagingEnabled?: boolean;
  widget?: ClientWidget;

  // Explicit route integrations (consumed by next.config.ts & site/routes.ts)
  aliases?: string[];
  ctaShortcuts?: string[];
  legacyBriefingParam?: boolean;
  legacyOgPath?: string;
  backendProxy?: { baseUrl: string; paths: string[] };
  revalidateFolder?: string;
};

function parseSlugList(value?: string) {
  return (value ?? '').split(',').map(s => s.trim()).filter(Boolean);
}

// Comma-separated list of client slugs allowed to launch live SMS (e.g. "live-wide,acme").
// Also honors the legacy NEXT_PUBLIC_LIVE_WIDE_MESSAGING=verified flag for live-wide.
const verifiedSlugs = parseSlugList(process.env.NEXT_PUBLIC_VERIFIED_CLIENTS);
function isMessagingVerified(id: string) {
  if (verifiedSlugs.includes(id)) return true;
  return id === 'live-wide' && process.env.NEXT_PUBLIC_LIVE_WIDE_MESSAGING === 'verified';
}

// Single source of truth for registered clients. Unfeatured clients appear in the order listed here.
// New clients should place their files in `public/<id>/content.json` and add one entry below.
const allClients: Client[] = [
  {
    id: 'conversations-now',
    title: 'conversations.now',
    description: 'Put your brand in iMessage. Book a call with the conversations.now team.',
    shareTitle: 'Put your brand in iMessage',
    content: '/booking-chat/content-conversations.json',
    icon: '/booking-chat/assets/mascot-favicon.png',
    touchIcon: '/booking-chat/apple-touch-mascot-light-v2.png',
    image: '/booking-chat/og.jpg',
    color: '#0B1A3A',
    preload: ['/booking-chat/assets/backgrounds/conversations-now.jpg'],
    home: true,
    companionPages: false,
    defaultSidebarHidden: true,
    handoff: { kind: 'external', url: 'https://cal.com/om-mistry-wri7fg/conversations.now', forwardUtm: true },
    cta: {
      pill: 'Book a call',
      ask: 'Ask anything',
      openLabel: 'Book a call with conversations.now',
      askLabel: 'Ask anything',
    },
    ctaShortcuts: ['/book', '/book-a-call'],
    revalidateFolder: '/booking-chat',
  },
  {
    id: 'live-wide',
    title: 'Live Wide',
    description: 'Weekly practices based on Dr. Kavin Mistry’s educational work, in Messages.',
    content: '/live-wide/content-livewide.json',
    icon: '/live-wide/assets/icons/live-wide.png',
    touchIcon: '/apple-touch-icon.png',
    image: '/live-wide/og.jpg',
    color: '#2A1812',
    preload: [
      '/live-wide/assets/backgrounds/live-wide.jpg',
      '/live-wide/assets/icons/live-wide.png',
      '/live-wide/assets/carousels/live-wide-challenge/01.webp',
    ],
    defaultFallback: true,
    companionPages: true,
    handoff: { kind: 'sms' },
    messagingEnabled: isMessagingVerified('live-wide'),
    widget: {
      enabled: true,
      invite: 'Hey, I’m Live Wide!',
      accent: '#2E90FF',
      scheme: 'wall',
      legal: 'Msg & data rates may apply. Reply STOP to opt out, HELP for help.',
      terms: 'https://www.conversations.now/live-wide/terms',
      privacy: 'https://www.conversations.now/live-wide/privacy',
      about: 'https://www.conversations.now/live-wide',
    },
    aliases: ['/livewide', '/livewide/:path*'],
    legacyBriefingParam: true,
    legacyOgPath: '/assets/og/live-wide.jpg',
    backendProxy: {
      baseUrl: 'https://llm-service-production-6029.up.railway.app',
      paths: ['/assessment', '/assessment/:path*', '/api/assessment', '/api/assessment/:path*', '/r/:path*', '/health'],
    },
  },
];

const reserved = new Set([
  'directory', 'about', 'terms', 'privacy', 'contact', 'book', 'book-a-call',
  'creators', 'livewide', 'assets', 'booking-chat', 'api', 'widget', 't',
]);
const registeredIds = new Set<string>();
let homeCount = 0;
for (const client of allClients) {
  const { id } = client;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) || reserved.has(id)) throw new Error('Invalid or duplicate client id: ' + id);
  reserved.add(id);
  registeredIds.add(id);
  if (client.home) {
    homeCount++;
    if (client.companionPages) throw new Error('Home client cannot also enable companionPages: ' + id);
  }
}
if (homeCount > 1) throw new Error('At most one client may own the homepage');

// Optional comma-separated list of active client slugs (e.g. "live-wide,acme").
// Unset or blank enables every registered client; the home client stays enabled automatically.
const rawEnabled = process.env.NEXT_PUBLIC_ENABLED_CLIENTS;
const enabledSlugs = rawEnabled?.trim() ? parseSlugList(rawEnabled) : null;
for (const slug of enabledSlugs ?? []) {
  if (!registeredIds.has(slug)) throw new Error('Unknown client slug in NEXT_PUBLIC_ENABLED_CLIENTS: ' + slug);
}
for (const slug of verifiedSlugs) {
  if (!registeredIds.has(slug)) throw new Error('Unknown client slug in NEXT_PUBLIC_VERIFIED_CLIENTS: ' + slug);
}

const enabledSet = enabledSlugs ? new Set(enabledSlugs) : null;
export const clients: Client[] = enabledSet ? allClients.filter(c => c.home || enabledSet.has(c.id)) : allClients;
export const allClientIds = registeredIds;

export const homeClient = clients.find(c => c.home);
export const defaultClient = clients.find(c => c.defaultFallback) ?? clients.find(c => !c.home) ?? clients[0];
export const bookingId = homeClient?.id ?? 'conversations-now';

export const clientPath = (id: string) => (clientById(id)?.home ? '/' : '/' + id);
export const clientById = (id?: string | null) => clients.find(client => client.id === id);
export const clientAt = (path: string) => clients.find(({ id }) => clientPath(id) === '/' + path.split('/')[1]);
export const widgetClients = clients.filter(c => c.widget?.enabled);
export const widgetClientById = (id: string) => widgetClients.find(c => c.id === id);
