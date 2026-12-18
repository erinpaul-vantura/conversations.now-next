import { conversation } from './conversation';
import type { Flow } from './flow';
import { handoff } from './handoff';
import { byId, el, focusable, loadFlow, params } from './shared';

const app = byId('app'), pill = byId('pill'), labels = byId('nm').parentElement!;
const menu = byId('menu'), more = byId('more'), sheet = byId('sheet');
const embedder = window.parent;
const narrow = matchMedia('(max-width:520px)');
let mobile = params.has('layout') ? params.get('layout') === 'mobile' : narrow.matches;

function theme({ theme: t, cta }: Flow) {
  const root = document.documentElement;
  root.dataset.scheme = t.scheme ?? 'wall';
  for (const key of ['tint', 'fade', 'react', 'menu'] as const) {
    const color = t[key];
    if (color && CSS.supports('color', color)) root.style.setProperty(key === 'react' ? '--react-bg' : '--' + key, color);
  }
  const image = (url?: string) => url && /\.(png|jpe?g|webp|svg)(?:[?#]|$)/i.test(url) ? `url("${encodeURI(url)}")` : '';
  root.style.setProperty('--wall', image(t.wallpaper));
  if (t.about) {
    byId('about').setAttribute('href', t.about);
    byId('about').hidden = false;
  }
  byId('bottom').hidden = !t.ask;
  byId('cta').textContent = cta;
  byId('nm').textContent = t.name;
  pill.ariaLabel = 'Get started with ' + t.name;
  byId('askText').textContent = t.ask ?? '';
  if (t.ask) byId('ask').ariaLabel = t.ask + '. Opens the next step';
  const avatar = byId('av');
  avatar.style.backgroundImage = image(t.avatar);
  if (!avatar.style.backgroundImage) {
    avatar.classList.add('txt');
    avatar.textContent = t.avatar || t.name[0];
  }
}

function swap(on: boolean) {
  if (!labels.offsetWidth || mobile) return;
  if (!labels.style.width) {
    labels.style.width = labels.offsetWidth + 'px';
    labels.getBoundingClientRect();
  }
  labels.style.width = byId(on ? 'cta' : 'nm').offsetWidth + 'px';
  pill.classList.toggle('swap', on);
}
function resetPill() {
  pill.classList.remove('swap');
  labels.style.width = '';
}

const items = () => focusable(menu);
function showMenu(show: boolean) {
  menu.hidden = !show;
  more.ariaExpanded = String(show);
  const target = show ? items()[0] : more;
  target.focus();
}
menu.onkeydown = e => {
  if (!['Tab', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
  e.preventDefault();
  const list = items(), step = e.shiftKey || e.key === 'ArrowUp' ? -1 : 1;
  list[(list.indexOf(document.activeElement as HTMLElement) + step + list.length) % list.length].focus();
};
function resetViews() {
  if (!menu.hidden) showMenu(false);
  if (!sheet.hidden) byId('back').click();
  resetPill();
}
document.onkeydown = e => {
  if (e.key === 'Tab' && mobile && menu.hidden) {
    const list = focusable(app), first = list[0], last = list.at(-1);
    if (e.shiftKey ? document.activeElement === first : document.activeElement === last) {
      e.preventDefault();
      const target = e.shiftKey ? last : first;
      target?.focus();
    }
    return;
  }
  if (e.key !== 'Escape') return;
  if (!menu.hidden) showMenu(false);
  else if (!sheet.hidden) byId('back').click();
  else byId('close').click();
};

let closePort: MessagePort | undefined;
let closeRequested = false;
function requestClose() {
  closeRequested = !closePort;
  closePort?.postMessage('close');
}
byId('close').onclick = requestClose;
let resize: (() => void) | undefined;
function layout(value: boolean) {
  mobile = value;
  app.classList.toggle('mobile', mobile);
  if (mobile) resetPill();
  resize?.();
}
layout(mobile);
if (!params.has('layout')) narrow.onchange = e => layout(e.matches);
if (embedder !== window) window.onmessage = e => {
  if (e.source !== embedder) return;
  if (e.data?.vtw === 'connect' && e.ports[0]) {
    closePort?.close();
    closePort = e.ports[0];
    if (closeRequested) requestClose();
    return;
  }
  if (e.data?.vtw !== 'layout') return;
  app.inert = !e.data.open;
  if (app.inert) resetViews();
  else layout(e.data.layout === 'mobile');
};
if (embedder !== window) embedder.postMessage({ vtw: 'ready' }, '*');

function start() {
  byId('chat').replaceChildren(el('div', 'row in', 'Loading chat…'));
  loadFlow().then(flow => {
    theme(flow);
    const views = handoff(flow);
    const chat = conversation(flow, views.show);
    resize = () => {
      chat.layout(mobile);
      views.resize();
    };
    resize();
    more.onclick = () => showMenu(true);
    byId('dismiss').onclick = byId('about').onclick = () => showMenu(false);
    byId('restart').onclick = () => {
      resetViews();
      chat.restart();
    };
    pill.onclick = byId('ask').onclick = chat.start;
    pill.onmouseenter = () => swap(true);
    pill.onmouseleave = () => swap(false);
    for (const id of ['more', 'pill', 'ask']) byId(id).removeAttribute('disabled');
    chat.restart();
  }).catch(error => {
    const row = el('div', 'row in');
    row.append(el('div', 'b', error.message === 'Missing or invalid flow.' ? error.message : 'Could not load this chat.'));
    if (error.message !== 'Missing or invalid flow.') {
      const retry = el('button', 'chip', 'Try again');
      retry.onclick = start;
      row.append(retry);
    }
    byId('chat').replaceChildren(row);
  });
}
start();
