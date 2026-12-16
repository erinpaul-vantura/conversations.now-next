// Address-bar routing for the single persistent app. Navigation is the History API,
// not the Next router: panels open over the directory without remounting anything.
import { bookingId } from './content';

// `/` is the booking chat. The directory lives at `/directory`; `/?view=all` still resolves there.
const root = '/live-wide', directory = '/directory', directoryAlias = '/';
const agentViews: Record<string, string> = { about: 'about', terms: 'terms', privacy: 'privacy', contact: 'support' };
const legacyPages = ['order', 'assessment'];
const siteViews: Record<string, string> = { about: 'about', terms: 'terms', privacy: 'privacy', contact: 'help' };
const reverse = (views: Record<string, string>, view: string) => Object.keys(views).find(key => views[key] === view);

export const directRoutes = [
  directoryAlias, directory, root + '/messages',
  ...Object.keys(agentViews).map(view => root + '/' + view),
  ...Object.keys(siteViews).map(view => '/' + view),
];

/** Every path the app serves; anything else is a real 404. */
export const appRoutes = [root, ...directRoutes];

export const bookingUrl = 'https://cal.com/om-mistry-wri7fg/conversations.now';
export const isLiveWidePath = (path: string) => path === root || path.startsWith(root + '/');

type Handoff = { hoQr: boolean; hoPhrase?: string | null; draftKey?: string };
type Context = { selId?: string | null; dirView?: boolean; from?: unknown; handoff?: Handoff } | null;
type Entry = { href: string; parent: string; context: Context };
export type InitialRoute =
  | { selId: null; dirView: true }
  | { selId: string; dirView: false }
  | { handoff: string; hoQr: boolean; hoPhrase?: string | null }
  | { cPanel: { id: string; view: string; from: unknown } }
  | { infoPage: string };

export function resolveInitialRoute(path: string): InitialRoute | null {
  path = path.replace(/\/$/, '') || '/';
  if (path === directory) return { selId: null, dirView: true };
  if (path === directoryAlias) return { selId: bookingId, dirView: false };
  if (path === root + '/messages') return { handoff: 'live-wide', hoQr: true };
  const pieces = path.split('/').slice(1);
  if (pieces.length === 2 && pieces[0] === 'live-wide' && Object.hasOwn(agentViews, pieces[1])) {
    return { cPanel: { id: 'live-wide', view: agentViews[pieces[1]], from: null } };
  }
  if (pieces.length === 1 && Object.hasOwn(siteViews, pieces[0])) return { infoPage: siteViews[pieces[0]] };
  return null;
}

export const routeTouchIcon = (path: string) =>
  path === directoryAlias ? '/booking-chat/apple-touch-mascot-light-v2.png'
    : isLiveWidePath(path) ? '/apple-touch-icon.png' : '/assets/now-apple-touch-icon.png';

export function createBrowserRoutes(browser: Window) {
  const key = 'conversationsNowRoute';
  let closing = false, nextDraft = 0;
  // Draft prefill can contain typed questions. Keep it in memory, not URL or history.state.
  const draftScope = Math.random().toString(36).slice(2);
  const drafts = new Map<string, string>();
  const pathOf = (path: string) => path.replace(/\/$/, '') || '/';
  const current = () => new URL(browser.location.href);
  const entryOf = (): Entry | undefined => browser.history.state?.[key];
  const href = (url: URL, pathname: string, clearView?: boolean) => {
    const next = new URL(url.href);
    next.pathname = pathname;
    // These alone are navigation flags; leave referral and campaign parameters and hashes alone.
    if (next.searchParams.get('handoff') === '1') next.searchParams.delete('handoff');
    if (legacyPages.includes(next.searchParams.get('page') ?? '')) next.searchParams.delete('page');
    if (clearView) {
      if (next.searchParams.get('view') === 'all') next.searchParams.delete('view');
      if (next.searchParams.get('briefing') === 'live-wide') next.searchParams.delete('briefing');
      next.searchParams.delete('start');
    }
    return next;
  };
  const read = () => {
    closing = false;
    let url = current(), path = pathOf(url.pathname), q = url.searchParams;
    let panel: {
      cPanel?: { id: string; view: string; from: unknown };
      selId?: string | null; dirView?: boolean; handoff?: string; hoQr?: boolean; hoPhrase?: string | null; infoPage?: string;
    } | null = resolveInitialRoute(path);
    // Legacy links still open the same view; only explicit new navigation changes the URL.
    if ((path === root || path === directory || path === directoryAlias) && q.get('briefing') === 'live-wide') {
      if (q.get('handoff') === '1') panel = resolveInitialRoute(root + '/messages');
      else if (legacyPages.includes(q.get('page') ?? '')) panel = { cPanel: { id: 'live-wide', view: 'p:' + q.get('page'), from: null } };
      else panel = null;
    }
    if ((path === directoryAlias && q.get('view') === 'all') || (!panel && path === root && q.get('view') === 'all')) {
      url = href(url, directory, true);
      browser.history.replaceState(null, '', url.href);
      path = directory;
      q = url.searchParams;
      panel = resolveInitialRoute(path);
    }
    const state = browser.history.state || {};
    const entry: Entry | undefined = state[key];
    const context = entry && entry.href === url.href ? entry.context : null;
    const dirView = context?.dirView ?? (q.get('view') === 'all');
    const selId = panel?.cPanel || panel?.handoff ? 'live-wide' : context ? context.selId : state.vtDir ? null : 'live-wide';
    if (panel?.cPanel && context?.from) panel.cPanel.from = context.from;
    if (panel?.handoff && context?.handoff) {
      panel.hoQr = context.handoff.hoQr;
      panel.hoPhrase = drafts.get(context.handoff.draftKey!) || null;
    }
    return { selId, dirView, infoPage: null, cPanel: null, handoff: null, hoQr: false, hoPhrase: null, hoIn: false, ...panel };
  };
  const push = (pathname: string, context: Context = null, clearView = false) => {
    if (closing) return false;
    const url = current(), target = href(url, pathname, clearView);
    if (target.href === url.href) return false;
    if (context?.handoff) {
      const { hoPhrase, hoQr } = context.handoff;
      const draftKey = draftScope + ':' + ++nextDraft;
      if (hoPhrase) {
        drafts.set(draftKey, hoPhrase);
        if (drafts.size > 20) drafts.delete(drafts.keys().next().value!);
      }
      context = { ...context, handoff: { hoQr, draftKey } };
    }
    browser.history.pushState({ [key]: { href: target.href, parent: url.href, context } }, '', target.href);
    return true;
  };
  const isDirectory = () => pathOf(current().pathname) === directory;
  const shouldPlayBoot = () => {
    const url = current(), path = pathOf(url.pathname);
    return (path === directoryAlias && url.searchParams.get('view') !== 'all') || isLiveWidePath(path) ||
      ((path === directory || path === directoryAlias) && url.searchParams.get('briefing') === 'live-wide');
  };
  const enterConversation = (desktop: boolean, id = 'live-wide') => {
    const destination = id === bookingId ? directoryAlias : root;
    if (desktop && isDirectory()) {
      // Leave the previous external history entry alone. On desktop the list
      // becomes the chat sidebar, so do not keep a full-screen list step.
      browser.history.replaceState(null, '', href(current(), destination, true).href);
      return;
    }
    push(destination, { selId: id, dirView: false }, true);
  };
  const close = () => {
    if (closing) return true;
    const url = current(), entry = entryOf();
    if (entry?.href === url.href && entry.parent !== entry.href) {
      // For a panel opened in the app, consume that panel's own entry. Forward can reopen it.
      closing = true;
      browser.history.back();
      return true;
    }
    // Closing a cold link replaces its own entry instead of traversing out of the app.
    const target = href(url, root);
    if (target.href !== url.href) browser.history.replaceState(null, '', target.href);
    return false;
  };
  return {
    read, push, close,
    // Only campaign tags travel to Cal.com. Everything else in the query stays on this site.
    openBooking: () => {
      const next = new URL(bookingUrl);
      for (const [name, value] of current().searchParams)
        if (/^utm_(source|medium|campaign|term|content|id)$/.test(name)) next.searchParams.append(name, value);
      browser.location.assign(next.href);
    },
    root, directory, isDirectory, enterConversation, shouldPlayBoot,
    touchIcon: () => routeTouchIcon(current().pathname),
    parentIs: (path: string) => { const e = entryOf(); return e?.href === current().href && !!e.parent && pathOf(new URL(e.parent).pathname) === path; },
    platform: (view: string) => { const k = reverse(siteViews, view); return k ? '/' + k : null; },
    companion: (id: string, view: string) => {
      if (id !== 'live-wide') return null;
      if (view === 'messages') return root + '/messages';
      const k = reverse(agentViews, view);
      return k ? root + '/' + k : null;
    },
    canonical: () => {
      const path = pathOf(current().pathname);
      return directRoutes.includes(path) ? path : root;
    },
  };
}
