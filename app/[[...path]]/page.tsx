import { appRoutes } from '@/site/routes';
import { clients, clientAt, clientPath } from '@/site/clients';
import { headFor, homeDescription, routeMetadata, routeViewport } from '@/site/metadata';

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
  const client = clientAt(path);
  const { image } = headFor(path, true);
  return (
    <>
      <link rel="preload" href="/platform.json" as="fetch" crossOrigin="" />
      {image && <link rel="image_src" href={image} />}
      {client && <>
        <link rel="preload" href={client.content} as="fetch" crossOrigin="" />
        {client.preload.map(src => <link key={src} rel="preload" href={src} as="image" />)}
      </>}
      {path === '/directory' && <noscript>
        <main>
          <h1>All conversations</h1>
          <p>{homeDescription}</p>
          <ul>{clients.map(({ id, title }) => <li key={id}><a href={clientPath(id)}>{title}</a></li>)}</ul>
        </main>
      </noscript>}
    </>
  );
}
