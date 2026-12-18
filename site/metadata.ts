import type { Metadata, Viewport } from 'next';
import { clientAt, defaultClient } from './clients';
import { routeTouchIcon } from './routes';

// Cold-load head tags per route. In-app navigation updates title/icons/canonical live.
export const origin = 'https://www.conversations.now';
export const homeDescription = 'Explore conversations from creators and brands. Find Live Wide, a brain health companion in Messages.';

export function headFor(path: string, initial = false) {
  const client = clientAt(path);
  // Keep the original static share preview on platform articles. Once hydrated,
  // platform pages use the short site description and no client image.
  const preview = client ?? (initial && path !== '/directory' ? defaultClient : undefined);
  const title = client && !client.home ? client.title + ' · conversations.now' : 'conversations.now';
  return {
    title,
    shareTitle: client?.shareTitle ?? title,
    description: preview?.description ?? (initial && path === '/directory' ? homeDescription : 'Explore conversations from creators and brands.'),
    image: preview ? origin + preview.image : null,
    icon: client?.icon ?? '/assets/now-favicon.png',
  };
}

export function routeMetadata(path: string): Metadata {
  const { title, shareTitle, description, image, icon } = headFor(path, true);
  const images = image ? [{ url: image, width: 1200, height: 630 }] : undefined;
  return {
    title,
    description,
    alternates: { canonical: origin + path },
    icons: { icon: { url: icon, type: 'image/png' }, apple: { url: routeTouchIcon(path), sizes: '180x180' } },
    openGraph: { type: 'website', siteName: 'conversations.now', title: shareTitle, url: origin + path, description, images },
    twitter: { card: images ? 'summary_large_image' : 'summary', title: shareTitle, description, images: images?.map(i => i.url) },
  };
}

export function routeViewport(path: string): Viewport {
  const client = clientAt(path);
  return {
    width: 'device-width',
    initialScale: 1,
    themeColor: client?.color ?? '#FFFFFF',
    colorScheme: client ? 'light dark' : 'light',
  };
}
