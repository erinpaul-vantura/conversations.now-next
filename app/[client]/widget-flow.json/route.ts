import { widgetClientById, widgetClients } from '@/site/clients';
import { buildWidgetFlow } from '@/site/widgetAdapter';

export const dynamic = 'force-static';
export const dynamicParams = false;
export const generateStaticParams = () => widgetClients.map(c => ({ client: c.id }));

export async function GET(_req: Request, { params }: { params: Promise<{ client: string }> }) {
  const { client: id } = await params;
  const client = widgetClientById(id);
  if (!client) return new Response('Not found', { status: 404 });
  return Response.json(buildWidgetFlow(client), {
    headers: {
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=0, must-revalidate',
    },
  });
}
