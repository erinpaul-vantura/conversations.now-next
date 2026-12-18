import { widgetClientById, widgetClients } from '@/site/clients';
import { renderWidgetLoaderScript } from '@/site/widgetAdapter';

export const dynamic = 'force-static';
export const dynamicParams = false;
export const generateStaticParams = () => widgetClients.map(c => ({ client: c.id }));

export async function GET(_req: Request, { params }: { params: Promise<{ client: string }> }) {
  const { client: id } = await params;
  const client = widgetClientById(id);
  if (!client) return new Response('Not found', { status: 404 });
  return new Response(renderWidgetLoaderScript(client), {
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cross-Origin-Resource-Policy': 'cross-origin',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=86400',
    },
  });
}
