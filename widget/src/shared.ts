import { flowId, parseFlow, type Ending } from './flow';

export type WidgetRuntimeConfig = {
  id: string;
  flowUrl: string;
  targetUrl?: string;
};

declare global {
  interface Window {
    __VTW_CONFIG__?: WidgetRuntimeConfig;
  }
}

export const params = new URLSearchParams(location.search);
export const apple = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
export const byId = (id: string) => document.getElementById(id)!;

export const focusable = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('button,a[href],textarea,[tabindex]')]
  .filter(node => node.tabIndex >= 0 && node.offsetWidth && !node.matches(':disabled') && !node.closest('[inert]'));

export function cloneTemplate(id: string) {
  const template = document.querySelector<HTMLTemplateElement>('#' + id)!;
  return template.content.firstElementChild!.cloneNode(true) as HTMLElement;
}

export function runtimeConfig(): WidgetRuntimeConfig {
  const cfg = window.__VTW_CONFIG__;
  if (cfg?.id && cfg?.flowUrl) return cfg;
  const id = params.get('flow') ?? '';
  return { id, flowUrl: '/' + id + '/widget-flow.json', targetUrl: '/' + id + '/t' };
}

export async function loadFlow() {
  const { id, flowUrl } = runtimeConfig();
  if (!flowId.test(id)) throw Error('Missing or invalid flow.');
  // Reject mismatched ?flow= parameters on client-scoped routes (e.g. /client-a/t?flow=client-b).
  const queryFlow = params.get('flow');
  if (queryFlow !== null && queryFlow !== id) throw Error('Missing or invalid flow.');
  const response = await fetch(flowUrl);
  if (!response.ok) throw Error('Could not load this chat.');
  const flow = parseFlow(await response.json(), id);
  const { accent, name } = flow.theme;
  if (accent && CSS.supports('color', accent)) document.documentElement.style.setProperty('--accent', accent);
  document.title = name;
  return flow;
}

export function sms(end: Extract<Ending, { type: 'text' }>) {
  return 'sms:' + end.number + (apple ? '&' : '?') + 'body=' + encodeURIComponent(end.phrase);
}

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

export function link(label: string, href: string, style = 'big') {
  const a = el('a', style, label);
  // iOS needs a top-level navigation for SMS in a cross-origin frame.
  a.target = href.startsWith('sms:') ? '_top' : '_blank';
  a.rel = 'noopener noreferrer';
  a.href = href;
  return a;
}

export function copyButton(label: string, value: string) {
  const button = el('button', 'copy', label);
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const input = el('textarea');
      input.value = value;
      input.readOnly = true;
      button.after(input);
      input.select();
      let copied = false;
      try { copied = document.execCommand('copy'); } catch { /* Leave the text selected. */ }
      if (!copied) {
        button.textContent = 'Select and copy manually';
        input.onblur = () => {
          input.remove();
          button.textContent = label;
        };
        return;
      }
      input.remove();
      button.focus();
    }
    button.textContent = 'Copied';
    setTimeout(() => { button.textContent = label; }, 1500);
  };
  return button;
}
