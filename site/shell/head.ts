import type { Routes, State } from '../state';
import { headFor, origin } from '../metadata';

function link(rel: string, href: string) {
  const el = document.head.querySelector<HTMLLinkElement>('link[rel="' + rel + '"]');
  if (el && el.getAttribute('href') !== href) el.setAttribute('href', href);
  return el;
}
// Keep Next's resource nodes attached. A tag this route does not want is parked
// (its key moved to data-vt-meta) so a later navigation can reuse the same node.
function meta(key: string, content: string | null) {
  const attr = key.startsWith('og:') ? 'property' : 'name';
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"],meta[data-vt-meta="${key}"]`);
  if (!content) {
    if (el?.hasAttribute(attr)) {
      el.removeAttribute(attr);
      el.dataset.vtMeta = key;
    }
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    document.head.appendChild(el);
  }
  if (el.getAttribute(attr) !== key) {
    delete el.dataset.vtMeta;
    el.setAttribute(attr, key);
  }
  if (el.content !== content) el.content = content;
}

// Head tags follow the address, as in the handoff: booking home, client, or platform.
export function syncHead(routes: Routes, state: State) {
  link('apple-touch-icon', routes.touchIcon());
  // Like the handoff, the rest waits for content so cold-load tags stay put until the app is ready.
  if (!state.data) return;
  const path = routes.canonical(),
    url = origin + path;
  const { title, shareTitle, description, image, icon: iconUrl } = headFor(path);
  link('canonical', url);
  if (image) link('image_src', image);
  const icon = link('icon', iconUrl);
  if (icon && icon.id !== 'vt-fav') icon.id = 'vt-fav';
  if (document.title !== title) document.title = title;
  meta('description', description);
  meta('og:title', shareTitle);
  meta('og:description', description);
  meta('og:url', url);
  meta('og:image', image);
  meta('twitter:card', image ? 'summary_large_image' : 'summary');
  meta('twitter:title', shareTitle);
  meta('twitter:description', description);
  meta('twitter:image', image);
}
