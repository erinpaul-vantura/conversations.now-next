import { widgetClientById, widgetClients } from '@/site/clients';
import { renderWidgetRunnerHtml, widgetCsp } from '@/site/widgetAdapter';

export const dynamic = 'force-static';
export const dynamicParams = false;
export const generateStaticParams = () => widgetClients.map(c => ({ client: c.id }));

export async function GET(_req: Request, { params }: { params: Promise<{ client: string }> }) {
  const { client: id } = await params;
  const client = widgetClientById(id);
  if (!client) return new Response('Not found', { status: 404 });
  return new Response(renderWidgetRunnerHtml(client), {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': widgetCsp(client),
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=0, must-revalidate',
    },
  });
}
