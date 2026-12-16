import { appRoutes, isLiveWidePath } from '@/site/routes';
import { bookingImage, homeDescription, ogImage, routeMetadata, routeViewport } from '@/site/metadata';

// The UI lives in the persistent shell in app/layout.tsx; a route only decides the cold-load head.
type Props = PageProps<'/[[...path]]'>;

const pathOf = async (params: Props['params']) => {
  const { path } = await params;
  return '/' + (path ?? []).join('/');
};

// Only the listed routes exist; every other path is a real 404.
export const dynamicParams = false;
export const generateStaticParams = () => appRoutes.map(route => ({ path: route.split('/').filter(Boolean) }));
export const generateMetadata = async ({ params }: Props) => routeMetadata(await pathOf(params));
export const generateViewport = async ({ params }: Props) => routeViewport(await pathOf(params));

export default async function RoutePage({ params }: Props) {
  const path = await pathOf(params);
  // React hoists these <link>s into <head>.
  if (isLiveWidePath(path)) {
    return (
      <>
        <link rel="image_src" href={ogImage} />
        <link rel="preload" href="/live-wide/content-livewide.json" as="fetch" crossOrigin="" />
        <link rel="preload" href="/live-wide/assets/backgrounds/live-wide.jpg" as="image" />
        <link rel="preload" href="/live-wide/assets/icons/live-wide.png" as="image" />
        <link rel="preload" href="/live-wide/assets/carousels/live-wide-challenge/01.webp" as="image" />
      </>
    );
  }
  if (path === '/') {
    return (
      <>
        <link rel="image_src" href={bookingImage} />
        <link rel="preload" href="/live-wide/content-livewide.json" as="fetch" crossOrigin="" />
        <link rel="preload" href="/booking-chat/content-conversations.json" as="fetch" crossOrigin="" />
        <link rel="preload" href="/booking-chat/assets/backgrounds/conversations-now.jpg" as="image" />
      </>
    );
  }
  if (path !== '/directory') return <link rel="image_src" href={ogImage} />;
  return (
    <>
      <link rel="preload" href="/live-wide/content-livewide.json" as="fetch" crossOrigin="" />
      <noscript>
        <main>
          <h1>All conversations</h1>
          <p>{homeDescription}</p>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- no-JS fallback needs plain links */}
          <ul><li><a href="/">conversations.now</a></li><li><a href="/live-wide">Live Wide</a></li></ul>
        </main>
      </noscript>
    </>
  );
}
