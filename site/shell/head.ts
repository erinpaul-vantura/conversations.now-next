import type { Routes, State } from '../state';
import { headFor, origin, routeViewport } from '../metadata';

function link(rel: string, href: string | null, create = false) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"],link[data-vt-link="${rel}"]`);
  if (!href) {
    if (el?.hasAttribute('rel')) {
      el.removeAttribute('rel');
      el.dataset.vtLink = rel;
    }
    return el;
  }
  if (!el && create) {
    el = document.createElement('link');
    document.head.appendChild(el);
  }
  if (el) {
    if (el.getAttribute('rel') !== rel) {
      delete el.dataset.vtLink;
      el.setAttribute('rel', rel);
    }
    if (el.getAttribute('href') !== href) el.setAttribute('href', href);
  }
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
  const viewport = routeViewport(path);
  const darkPlatform = viewport.colorScheme === 'light' && document.documentElement.hasAttribute('data-vt-boot-dark');
  link('canonical', url);
  link('image_src', image, true);
  const icon = link('icon', iconUrl);
  if (icon && icon.id !== 'vt-fav') icon.id = 'vt-fav';
  if (document.title !== title) document.title = title;
  meta('theme-color', darkPlatform ? '#1E1E1E' : String(viewport.themeColor ?? '#FFFFFF'));
  meta('color-scheme', darkPlatform ? 'dark' : String(viewport.colorScheme ?? 'light'));
  meta('description', description);
  meta('og:title', shareTitle);
  meta('og:description', description);
  meta('og:url', url);
  meta('og:image', image);
  meta('og:image:width', image ? '1200' : null);
  meta('og:image:height', image ? '630' : null);
  meta('twitter:card', image ? 'summary_large_image' : 'summary');
  meta('twitter:title', shareTitle);
  meta('twitter:description', description);
  meta('twitter:image', image);
}
