import type { Metadata, Viewport } from 'next';
import { isLiveWidePath, routeTouchIcon } from './routes';

// Cold-load head tags per route. In-app navigation updates title/icons/canonical live.
export const origin = 'https://www.conversations.now';
export const ogImage = origin + '/live-wide/og.jpg';
export const bookingImage = origin + '/booking-chat/og.jpg';
export const liveWideDescription = 'Weekly practices based on Dr. Kavin Mistry’s educational work, in Messages.';
export const bookingDescription = 'Put your brand in iMessage. Book a call with the conversations.now team.';
export const homeDescription = 'Explore conversations from creators and brands. Find Live Wide, a brain health companion in Messages.';

export function routeMetadata(path: string): Metadata {
  const liveWide = isLiveWidePath(path), booking = path === '/', directory = path === '/directory';
  const title = liveWide ? 'Live Wide · conversations.now' : 'conversations.now';
  const shareTitle = booking ? 'Put your brand in iMessage' : title;
  const description = booking ? bookingDescription : directory ? homeDescription : liveWideDescription;
  const images = directory ? undefined : [{ url: booking ? bookingImage : ogImage, width: 1200, height: 630 }];
  const icon = liveWide ? '/live-wide/assets/icons/live-wide.png' : booking ? '/booking-chat/assets/mascot-favicon.png' : '/assets/now-favicon.png';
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
  const liveWide = isLiveWidePath(path), booking = path === '/';
  return {
    width: 'device-width',
    initialScale: 1,
    themeColor: booking ? '#0B1A3A' : liveWide ? '#2A1812' : '#FFFFFF',
    colorScheme: liveWide || booking ? 'light dark' : 'light',
  };
}
