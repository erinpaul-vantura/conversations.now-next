import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { clientPath, type Client } from './clients';
import type { Branch as SiteBranch, Card as SiteCard, Entry } from './content';
import { origin } from './metadata';
import { parseFlow, type Ending, type Flow, type Reply } from '../widget/src/flow';

type ClientFile = {
  entry: Entry;
  icons: Record<string, { src: string }>;
  mobileCopy?: Record<string, string>;
};

const reactionMap: Record<string, Reply['react']> = {
  heart: 'heart',
  like: 'like',
  dislike: 'dislike',
  laugh: 'laugh',
  haha: 'laugh',
  emphasis: 'emphasis',
  bang: 'emphasis',
  question: 'question',
};

const safeInlineJson = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');

function resolveAsset(root: string, path?: string) {
  if (!path) return undefined;
  if (path.startsWith('/') || /^https?:\/\//i.test(path)) return path;
  return root + path;
}

function isRealSmsNumber(destination?: string, verified?: boolean) {
  const num = String(destination || '');
  return verified === true && /^\+[1-9]\d{7,14}$/.test(num) && !/^\+1\d{3}55501\d{2}$/.test(num);
}

function mapReply(node: SiteBranch): Reply {
  const out: Reply = { label: node.label };
  if (node.reply?.length) out.reply = node.reply;
  if (node.after?.length) out.after = node.after;
  if (node.card) out.card = node.card;
  const react = node.react ? reactionMap[node.react] : undefined;
  if (react) out.react = react;
  if (node.options?.length) out.options = node.options.map(mapReply);
  return out;
}

function resolveEnding(client: Client, entry: Entry): Ending {
  const override = client.widget?.end;
  if (override?.type === 'link' || override?.type === 'qr') return override;

  if (client.handoff.kind === 'external') {
    return { type: 'link', url: client.handoff.url, label: client.cta?.pill ?? entry.flow.cta };
  }

  const m = entry.messaging ?? {};
  const phrase =
    (override?.type === 'text' && override.phrase) ||
    m.startText ||
    'Hey ' + (entry.displayName || entry.title);

  // Respect the same verification & env-flag gate as site/handoff/messages.ts.
  // Destination & display always come from the verified entry.messaging config.
  if (client.messagingEnabled === true && isRealSmsNumber(m.destination, m.verified)) {
    return { type: 'text', number: m.destination!, phrase, ...(m.display ? { display: m.display } : {}) };
  }
  return { type: 'demo', label: 'Messages unavailable in demo' };
}

export function buildWidgetFlow(client: Client, rootDir = process.cwd()): Flow {
  if (!client.widget?.enabled) throw new Error('Widget is not enabled for client: ' + client.id);
  const filePath = join(rootDir, 'public', client.content.replace(/^\/+/, ''));
  const file = JSON.parse(readFileSync(filePath, 'utf8')) as ClientFile;
  const { entry } = file;
  if (entry?.id !== client.id) throw new Error(`Client content mismatch for ${client.id}`);

  const assetRoot = client.content.slice(0, client.content.lastIndexOf('/') + 1);
  const w = client.widget;
  const basePath = clientPath(client.id);
  const end = resolveEnding(client, entry);

  const cards: Record<string, { label?: string; alts?: string[]; pattern: string; count: number }> = {};
  for (const [key, card] of Object.entries(entry.flow.cards ?? {}) as [string, SiteCard & { label?: string }][]) {
    cards[key] = {
      ...(card.label ? { label: card.label } : {}),
      ...(card.alts?.length ? { alts: card.alts } : {}),
      pattern: resolveAsset(assetRoot, card.pattern)!,
      count: card.count,
    };
  }

  const branches = entry.flow.branches.map((branch, index) => {
    const mapped = {
      ...mapReply(branch),
      key: branch.key || `branch-${index + 1}`,
      ...(branch.final ? { final: branch.final } : {}),
      ...(branch.finalPhrase && end.type === 'text' ? { end: { ...end, phrase: branch.finalPhrase } } : {}),
    };
    return mapped;
  });

  const avatar = resolveAsset(assetRoot, file.icons?.[entry.iconKey]?.src) ?? client.icon;
  const wallpaper = resolveAsset(assetRoot, entry.wallpaper?.src);
  const aboutUrl = w.about ?? (origin + basePath);
  const termsUrl = w.terms ?? (client.companionPages ? origin + basePath + '/terms' : origin + '/terms');
  const privacyUrl = w.privacy ?? (client.companionPages ? origin + basePath + '/privacy' : origin + '/privacy');

  const raw = {
    id: client.id,
    theme: {
      name: entry.displayName || entry.title || client.title,
      scheme: w.scheme ?? (wallpaper ? 'wall' : 'light'),
      ...(avatar ? { avatar } : {}),
      ...(w.accent ? { accent: w.accent } : {}),
      ...(entry.wallpaper?.menu ? { menu: entry.wallpaper.menu } : {}),
      ...(wallpaper ? { wallpaper } : {}),
      ...(entry.wallpaper?.tint ? { tint: entry.wallpaper.tint } : {}),
      ...(entry.wallpaper?.side ? { fade: entry.wallpaper.side } : {}),
      ...(entry.wallpaper?.react ? { react: entry.wallpaper.react } : {}),
      ...(w.ask ? { ask: w.ask } : {}),
      ...(aboutUrl ? { about: aboutUrl } : {}),
      ...(w.legal ? { legal: w.legal } : {}),
      ...(privacyUrl ? { privacy: privacyUrl } : {}),
      ...(termsUrl ? { terms: termsUrl } : {}),
    },
    opener: entry.flow.opener,
    branches,
    end,
    cta: entry.flow.cta || client.cta?.pill || 'Get started',
    cards,
    mobileCopy: file.mobileCopy ?? {},
  };

  return parseFlow(raw, client.id);
}

export function widgetCsp(client: Client) {
  const allowed = client.widget?.allowedOrigins?.filter(Boolean);
  return 'frame-ancestors ' + (allowed?.length ? allowed.join(' ') : '*');
}

export function renderWidgetLoaderScript(client: Client, rootDir = process.cwd()) {
  const bundle = readFileSync(join(rootDir, 'public', 'widget', 'loader.js'), 'utf8');
  const defaults = {
    id: client.id,
    name: client.title,
    ...(client.widget?.invite ? { invite: client.widget.invite } : {}),
    avatar: client.icon,
    ...(client.widget?.accent ? { color: client.widget.accent } : {}),
    bg: client.color,
    runnerPath: '/' + client.id + '/widget',
  };
  return `(function(__VTW_DEFAULTS__){${bundle}\n})(${safeInlineJson(defaults)});\n`;
}

export function renderWidgetRunnerHtml(client: Client) {
  const config = {
    id: client.id,
    flowUrl: '/' + client.id + '/widget-flow.json',
    targetUrl: '/' + client.id + '/t',
  };
  const safeTitle = client.title.replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]!));
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${safeTitle}</title>
<link rel="stylesheet" href="/widget/runner.css">
</head>
<body>
<div class="app" id="app">
  <div class="wall" aria-hidden="true"></div>
  <header class="top">
    <button type="button" class="round left" id="close" aria-label="Close chat">
      <svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12"/></svg>
    </button>
    <button type="button" class="round left" id="back" aria-label="Back to the conversation" hidden>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>
    </button>
    <span class="av" id="av" aria-hidden="true"></span>
    <h1><button type="button" class="pill" id="pill" disabled>
      <span class="labels"><span id="nm"></span><span id="cta" aria-hidden="true"></span></span>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>
    </button></h1>
    <button type="button" class="round" id="more" aria-label="More actions" aria-controls="menu" aria-expanded="false" disabled>
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5.5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="18.5" cy="12" r="1.8"/></svg>
    </button>
  </header>
  <main id="chat" role="log" aria-live="polite" aria-label="Conversation preview" tabindex="0"></main>
  <footer class="bottom" id="bottom" hidden>
    <button type="button" class="ask" id="ask" disabled><span id="askText"></span><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg></i></button>
  </footer>
  <section class="sheet" id="sheet" hidden>
    <div class="sheet-body" id="sheetBody"></div>
    <div id="disclosure"></div>
  </section>
  <div id="menu" hidden>
    <button type="button" id="dismiss" aria-label="Close menu" tabindex="-1"></button>
    <div class="actions">
      <a id="about" target="_blank" rel="noopener noreferrer" hidden>About this companion<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.1"/></svg></a>
      <button type="button" id="restart">Start over<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/></svg></button>
      <div id="fallback" hidden></div>
    </div>
  </div>
</div>
<template id="replies">
  <div class="replies">
    <span class="hint">Tap to reply</span>
    <div class="chips" role="group" aria-label="Suggested replies"></div>
  </div>
</template>
<template id="carousel">
  <div class="row in cards">
    <div class="deck" role="group" aria-roledescription="carousel">
      <div class="stack">
        <button class="open-card"></button>
        <button class="nav prev" aria-label="Previous card"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
        <button class="nav next" aria-label="Next card"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
      </div>
      <span class="sr" aria-live="polite"></span>
    </div>
  </div>
</template>
<script>window.__VTW_CONFIG__=${safeInlineJson(config)};</script>
<script type="module" src="/widget/runner.js"></script>
</body>
</html>
`;
}

export function renderWidgetTargetHtml(client: Client) {
  const config = {
    id: client.id,
    flowUrl: '/' + client.id + '/widget-flow.json',
  };
  const safeTitle = client.title.replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]!));
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>${safeTitle}</title>
<style>
:root{--accent:#0A7CFF;--bg:#fff;--ink:#111318;--muted:#6B717C;--card:#F2F3F5}
@media (prefers-color-scheme:dark){:root{--bg:#1E1E1E;--ink:#F5F5F5;--muted:#9A9A9A;--card:#2A2A2A}}
body{margin:0;min-height:100vh;display:grid;place-items:center;background:var(--bg);color:var(--ink);font:16px/1.4 'SF Pro Text',-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,system-ui,sans-serif}
main{width:min(380px,100% - 32px);text-align:center}
h1{font-size:22px;margin:0 0 6px}
p{color:var(--muted);margin:0 0 20px}
.btn,button{box-sizing:border-box;font:inherit;border-radius:12px;padding:12px 16px;border:1.5px solid var(--accent);background:var(--card);color:var(--accent);cursor:pointer;text-decoration:none;display:block;width:100%;margin-top:10px}
.btn.primary{background:var(--accent);color:#fff}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
</style>
</head>
<body>
<main>
  <h1 id="h">One moment…</h1>
  <p id="p"></p>
  <div id="a"></div>
</main>
<script>window.__VTW_CONFIG__=${safeInlineJson(config)};</script>
<script type="module" src="/widget/target.js"></script>
</body>
</html>
`;
}
