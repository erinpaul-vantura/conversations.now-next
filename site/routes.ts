// Address-bar routing for the single persistent app. Navigation is the History API,
// not the Next router: panels open over the directory without remounting anything.
import { clients, clientAt, clientById, clientPath, defaultClient, homeClient } from './clients';

// `/` is owned by the home client (when configured). The directory lives at `/directory`; `/?view=all` still resolves there.
const root = clientPath(defaultClient.id), directory = '/directory', directoryAlias = '/';
const agentViews: Record<string, string> = { about: 'about', terms: 'terms', privacy: 'privacy', contact: 'support' };
const siteViews: Record<string, string> = { about: 'about', terms: 'terms', privacy: 'privacy', contact: 'help' };
const reverse = (views: Record<string, string>, view: string) => Object.keys(views).find(key => views[key] === view);
const briefingClients = new Set(clients.filter(c => c.legacyBriefingParam).map(c => c.id));

// Next and browser navigation share this allowlist.
export const appRoutes = [
  directory, ...Object.keys(siteViews).map(view => '/' + view),
  ...clients.flatMap(client => {
    const base = clientPath(client.id);
    if (!client.companionPages) return [base];
    return [base, ...['messages', ...Object.keys(agentViews)].map(view => base + '/' + view)];
  }),
];

type Context = {
  selId?: string | null;
  dirView?: boolean;
  handoff?: { hoPhrase?: string | null; draftKey?: string };
} | null;
type Entry = { href: string; parent: string; context: Context };
type RoutePanel = {
  selId?: string | null;
  dirView?: boolean;
  handoff?: string;
  cPanel?: { id: string; view: string };
  infoPage?: string;
};

export function resolveInitialRoute(path: string): RoutePanel | null {
  path = path.replace(/\/$/, '') || '/';
  if (path === directory) return { selId: null, dirView: true };
  if (path === directoryAlias && homeClient) return { selId: homeClient.id, dirView: false };
  const pieces = path.split('/').slice(1);
  const client = clientAt(path);
  if (client?.companionPages && pieces.length === 2) {
    if (pieces[1] === 'messages') return { handoff: client.id };
    if (Object.hasOwn(agentViews, pieces[1])) return { cPanel: { id: client.id, view: agentViews[pieces[1]] } };
  }
  if (pieces.length === 1 && Object.hasOwn(siteViews, pieces[0])) return { infoPage: siteViews[pieces[0]] };
  return null;
}

export const routeTouchIcon = (path: string) =>
  clientAt(path)?.touchIcon ?? '/assets/now-apple-touch-icon.png';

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
    if (clearView) {
      if (next.searchParams.get('view') === 'all') next.searchParams.delete('view');
      if (briefingClients.has(next.searchParams.get('briefing') ?? '')) next.searchParams.delete('briefing');
      next.searchParams.delete('start');
    }
    return next;
  };
  const read = () => {
    closing = false;
    let url = current(), path = pathOf(url.pathname), q = url.searchParams;
    let panel = resolveInitialRoute(path);
    const briefing = q.get('briefing') ?? '';
    // Legacy briefing query links still open the client; only explicit new navigation changes the URL.
    if ((path === root || path === directory || path === directoryAlias) && briefingClients.has(briefing)) {
      const targetPath = clientPath(briefing);
      if (q.get('handoff') === '1') panel = resolveInitialRoute(targetPath + '/messages');
      else panel = { selId: briefing };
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
    const selId = panel?.cPanel?.id ?? panel?.handoff ?? clientAt(path)?.id ?? (context ? context.selId : defaultClient.id);
    const draftKey = panel?.handoff && context?.handoff?.draftKey;
    const hoPhrase = draftKey ? drafts.get(draftKey) ?? null : null;
    return { selId, dirView, infoPage: null, cPanel: null, handoff: null, hoPhrase, hoIn: false, ...panel };
  };
  const push = (pathname: string, context: Context = null, clearView = false) => {
    if (closing) return false;
    const url = current(), target = href(url, pathname, clearView);
    if (target.href === url.href) return false;
    if (context?.handoff) {
      const { hoPhrase } = context.handoff;
      const draftKey = draftScope + ':' + ++nextDraft;
      if (hoPhrase) {
        drafts.set(draftKey, hoPhrase);
        if (drafts.size > 20) drafts.delete(drafts.keys().next().value!);
      }
      context = { ...context, handoff: { draftKey } };
    }
    browser.history.pushState({ [key]: { href: target.href, parent: url.href, context } }, '', target.href);
    return true;
  };
  const isDirectory = () => pathOf(current().pathname) === directory;
  const shouldPlayBoot = () => {
    const url = current(), path = pathOf(url.pathname);
    return (path === directoryAlias && url.searchParams.get('view') !== 'all') || (path !== directoryAlias && !!clientAt(path)) ||
      ((path === directory || path === directoryAlias) && briefingClients.has(url.searchParams.get('briefing') ?? ''));
  };
  const enterConversation = (desktop: boolean, id: string) => {
    const destination = clientPath(id);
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
    const target = href(url, clientPath(clientAt(url.pathname)?.id ?? defaultClient.id));
    if (target.href !== url.href) browser.history.replaceState(null, '', target.href);
    return false;
  };
  return {
    read, push, close,
    // Only campaign tags travel to external handoff URLs when requested; other query params stay on this site.
    openExternal: (destination: string, forwardUtm = false) => {
      const next = new URL(destination);
      if (forwardUtm) {
        for (const [name, value] of current().searchParams)
          if (/^utm_(source|medium|campaign|term|content|id)$/.test(name)) next.searchParams.append(name, value);
      }
      browser.location.assign(next.href);
    },
    directory, isDirectory, enterConversation, shouldPlayBoot,
    touchIcon: () => routeTouchIcon(current().pathname),
    parentIs: (path: string) => { const e = entryOf(); return e?.href === current().href && !!e.parent && pathOf(new URL(e.parent).pathname) === path; },
    platform: (view: string) => { const k = reverse(siteViews, view); return k ? '/' + k : null; },
    companion: (id: string, view: string) => {
      const client = clientById(id);
      if (!client?.companionPages) return null;
      const base = clientPath(id);
      if (view === 'messages') return base + '/messages';
      const k = reverse(agentViews, view);
      return k ? base + '/' + k : null;
    },
    canonical: () => {
      const path = pathOf(current().pathname);
      return appRoutes.includes(path) ? path : root;
    },
  };
}
