import { drawer } from './drawer';
import css from './launcher.css';
import markup from './launcher.html';

type LoaderDefaults = {
  id?: string;
  name?: string;
  invite?: string;
  avatar?: string;
  color?: string;
  bg?: string;
  runnerPath?: string;
};

// Injected inside the per-client IIFE wrapper served by `/<client>/widget.js`.
declare const __VTW_DEFAULTS__: LoaderDefaults | undefined;

const script = document.currentScript as HTMLScriptElement;
const { dataset: data, src } = script;
const { origin } = new URL(src);
const injected: LoaderDefaults = typeof __VTW_DEFAULTS__ !== 'undefined' && __VTW_DEFAULTS__ ? __VTW_DEFAULTS__ : {};
const flowId = data.flow || injected.id || '';
const runnerPath = injected.runnerPath || (flowId ? '/' + flowId + '/widget' : '');
const mobile = matchMedia('(max-width:520px)');
const layout = () => mobile.matches ? 'mobile' : 'desktop';
const frame = document.createElement('iframe');
frame.title = 'Chat';
frame.allow = 'clipboard-write';
frame.style.cssText = 'border:0;width:100%;height:100%;display:block;background:transparent';

// The host determines the layout. Even a desktop frame is only 384px wide.
function mount(host: Element, sync: () => void) {
  const query = new URLSearchParams({ layout: layout() });
  frame.src = origin + runnerPath + '?' + query;
  frame.onload = sync;
  host.append(frame);
}

function sync(open = true) {
  frame.contentWindow?.postMessage({ vtw: 'layout', layout: layout(), open }, origin);
}

function launcher() {
  const host = document.createElement('div');
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>${css}</style>${markup}`;
  const get = (selector: string) => root.querySelector<HTMLElement>(selector)!;
  const panel = get('.panel'), shade = get('.shade'), button = get('.launcher');
  const invite = get('.invite'), badge = get('.count');
  const reset = drawer(panel, shade, close);
  const { name = '', invite: greeting, avatar, color, bg } = { ...injected, ...data };
  if (bg && CSS.supports('color', bg)) panel.style.setProperty('--vtw-bg', bg);
  let image: URL | undefined;
  try { if (avatar) image = new URL(avatar, origin); } catch { /* Use the text launcher. */ }
  const label = name ? 'Chat with ' + name : 'Open chat';
  panel.ariaLabel = name ? 'Conversation with ' + name : 'Chat';
  if (image && /^https?:$/.test(image.protocol)) {
    button.style.setProperty('--avatar', `url("${image}")`);
  } else {
    get('.launcher span').textContent = '💬';
    button.style.setProperty('--avatar', color || '#2E90FF');
  }
  if (/^\d+$/.test(data.mobileBottom ?? '')) host.style.setProperty('--vtw-mobile-bottom', data.mobileBottom + 'px');

  let timer: number;
  function scheduleDismiss() {
    clearTimeout(timer);
    if (mobile.matches) timer = window.setTimeout(dismiss, 8000);
  }
  function dismiss() {
    mobile.removeEventListener('change', scheduleDismiss);
    clearTimeout(timer);
    invite.classList.add('out');
    timer = window.setTimeout(() => { invite.hidden = true; }, 280);
  }
  if (greeting) {
    const dots = get('.typing'), message = get('.msg:not(.typing)'), x = get('.dismiss');
    dots.ariaLabel = name + ' is typing';
    message.textContent = greeting;
    message.ariaLabel = greeting + ' Open a conversation preview with ' + name;
    if (injected.invite && !data.invite) message.style.minWidth = '165px';
    message.onclick = dots.onclick = open;
    x.onclick = dismiss;
    timer = window.setTimeout(() => {
      invite.hidden = false;
      timer = window.setTimeout(() => {
        dots.hidden = true;
        message.hidden = x.hidden = badge.hidden = false;
        mobile.addEventListener('change', scheduleDismiss);
        scheduleDismiss();
      }, 1000);
    }, 4000);
  }

  function expanded(open: boolean) {
    panel.hidden = shade.hidden = !open;
    button.ariaExpanded = String(open);
    button.ariaLabel = open ? 'Close chat' : label;
  }
  expanded(false);
  let listeners: AbortController;
  let closePort: MessagePort | undefined;
  function connect() {
    // A host-established channel avoids WebKit's incorrect message source
    // for touch callbacks in an iframe inside a shadow root.
    closePort?.close();
    const channel = new MessageChannel();
    closePort = channel.port1;
    closePort.onmessage = e => { if (e.data === 'close') close(); };
    frame.contentWindow!.postMessage({ vtw: 'connect' }, origin, [channel.port2]);
    resize();
  }
  function resize() {
    panel.ariaModal = String(mobile.matches);
    if (!mobile.matches) reset();
    sync(!panel.hidden);
  }
  function open() {
    clearTimeout(timer);
    mobile.removeEventListener('change', scheduleDismiss);
    invite.hidden = badge.hidden = true;
    expanded(true);
    if (frame.isConnected) resize();
    else mount(panel, resize);
    listeners = new AbortController();
    const { signal } = listeners;
    mobile.addEventListener('change', resize, { signal });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); }, { signal });
    frame.focus();
  }
  async function close() {
    if (listeners.signal.aborted) return;
    listeners.abort();
    host.dataset.closing = '';
    // A breakpoint change can cancel the animation. Reduced motion skips it.
    await Promise.allSettled(panel.getAnimations().map(a => a.finished));
    expanded(false);
    reset();
    delete host.dataset.closing;
    sync(false);
    button.focus({ preventScroll: true });
  }
  shade.onclick = close;
  button.onclick = () => panel.hidden ? open() : close();
  window.addEventListener('message', e => {
    if (e.origin === origin && e.source === frame.contentWindow && e.data?.vtw === 'ready') connect();
  });
  document.body.append(host);
}

if (document.body) launcher();
else document.addEventListener('DOMContentLoaded', launcher);
