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

export function renderWidgetTargetHtml(client: Client, rootDir = process.cwd()) {
  const flow = buildWidgetFlow(client, rootDir);
  const config = {
    id: client.id,
    flowUrl: '/' + client.id + '/widget-flow.json',
  };
  const safeTitle = client.title.replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]!));
  const scheme = flow.theme.scheme ?? 'wall';
  const accent = flow.theme.accent ?? '#2E90FF';
  const tint = flow.theme.tint ?? (scheme === 'light' ? 'transparent' : 'rgba(30,17,13,0.26)');
  const wall = flow.theme.wallpaper ? `url("${encodeURI(flow.theme.wallpaper)}")` : 'none';
  const avatarBg = flow.theme.avatar ? `background-image:url("${encodeURI(flow.theme.avatar)}")` : '';
  return `<!doctype html>
<html lang="en" data-scheme="${scheme}" style="--base:${client.color};--accent:${accent};--tint:${tint};--wall:${wall}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="${client.color}">
<meta name="color-scheme" content="${scheme === 'light' ? 'light' : 'dark'}">
<title>${safeTitle} · conversations.now</title>
<style>
:root{--accent:#2E90FF;--ink:#F3F4F6;--ink2:#DEE0E4;--muted:#A8ACB3;--field:rgba(255,255,255,.12);--field-hover:rgba(255,255,255,.18);--line:rgba(255,255,255,.14);--tint:rgba(30,17,13,.26);--base:#141414;--wall:none}
[data-scheme=light]{--accent:#0A7CFF;--ink:#111318;--ink2:#30343B;--muted:#6B717C;--field:rgba(17,19,24,.06);--field-hover:rgba(17,19,24,.1);--line:rgba(17,19,24,.09);--tint:transparent;--base:#FFFFFF}
*{box-sizing:border-box}
[hidden]{display:none!important}
html,body{margin:0;height:100%;background:var(--base);color:var(--ink);font-family:'SF Pro Text',-apple-system,BlinkMacSystemFont,system-ui,sans-serif;-webkit-font-smoothing:antialiased;overscroll-behavior:none}
.wall{position:fixed;inset:0;z-index:0;background:linear-gradient(var(--tint),var(--tint)),var(--wall) center top/cover no-repeat var(--base)}
.page{position:relative;z-index:1;min-height:100dvh;display:flex;flex-direction:column;align-items:center;padding:max(40px,env(safe-area-inset-top)) 24px max(24px,env(safe-area-inset-bottom))}
main{margin:auto 0;width:100%;max-width:340px;display:flex;flex-direction:column;align-items:center;text-align:center}
.av{width:96px;height:96px;border-radius:50%;background:var(--field) center/104% 104% no-repeat;box-shadow:0 8px 24px rgba(0,0,0,.22);display:grid;place-items:center;font-weight:600;font-size:28px;color:#fff}
.av.txt{background:var(--accent)}
h1{margin:16px 0 0;font-size:24px;font-weight:600;letter-spacing:-.02em;line-height:1.2;color:var(--ink)}
.sub{margin:8px 0 0;font-size:15px;line-height:1.45;color:var(--ink2);text-wrap:balance}
.actions{margin-top:26px;width:100%;display:flex;flex-direction:column;align-items:stretch;gap:12px}
.btn{display:flex;align-items:center;justify-content:center;width:100%;height:52px;padding:0 24px;border:0;border-radius:26px;font:inherit;font-size:17px;font-weight:600;letter-spacing:-.015em;text-decoration:none;cursor:pointer;transition:filter .15s,transform .15s}
.btn.primary{background:var(--accent);color:#fff;box-shadow:0 6px 20px rgba(0,0,0,.18)}
.btn.primary:hover{filter:brightness(1.06)}
.btn.primary:active{transform:scale(.98)}
.btn:disabled{background:color-mix(in srgb,var(--accent) 35%,var(--field));color:rgba(255,255,255,.75);box-shadow:none;cursor:not-allowed}
.secondary{display:flex;justify-content:center;gap:8px;flex-wrap:wrap}
.copy{display:inline-flex;align-items:center;justify-content:center;height:38px;padding:0 14px;border:0;border-radius:999px;background:var(--field);backdrop-filter:blur(20px) saturate(160%);-webkit-backdrop-filter:blur(20px) saturate(160%);box-shadow:inset 0 0 0 .5px var(--line);color:var(--ink2);font:inherit;font-size:14px;font-weight:500;letter-spacing:-.01em;cursor:pointer;transition:background .15s,transform .15s}
.copy:hover{background:var(--field-hover);color:var(--ink)}
.copy:active{transform:scale(.97)}
.copy+textarea{width:100%;margin-top:8px;padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:var(--field);color:var(--ink);font:inherit;font-size:13px}
#disclosure{margin-top:28px;max-width:340px;text-align:center;display:flex;flex-direction:column;gap:6px}
.legal{margin:0;font-size:12px;line-height:1.45;color:var(--muted)}
.links{font-size:13px;color:var(--ink2)}
.links a{color:inherit;text-underline-offset:3px;text-decoration-color:color-mix(in srgb,var(--ink2) 45%,transparent)}
.links a:hover{color:var(--ink)}
:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
</style>
</head>
<body>
<div class="wall" aria-hidden="true"></div>
<div class="page">
  <main>
    <span class="av" id="av" aria-hidden="true" style="${avatarBg}"></span>
    <h1 id="h">${safeTitle}</h1>
    <p class="sub" id="p"></p>
    <div class="actions" id="a"></div>
  </main>
  <footer id="disclosure"></footer>
</div>
<script>window.__VTW_CONFIG__=${safeInlineJson(config)};</script>
<script type="module" src="/widget/target.js"></script>
</body>
</html>
`;
}
