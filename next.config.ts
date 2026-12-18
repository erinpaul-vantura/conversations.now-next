import { clients, clientPath } from './site/clients';
import type { NextConfig } from 'next';

const clientFolder = (contentPath: string) => contentPath.slice(0, contentPath.lastIndexOf('/'));

const nextConfig: NextConfig = {
  async redirects() {
    const legacyBriefings = clients
      .filter(c => c.legacyBriefingParam)
      .flatMap(c => {
        const briefing = { type: 'query', key: 'briefing', value: c.id } as const;
        const base = clientPath(c.id);
        return [
          ...(c.companionPages
            ? [{ source: '/', has: [briefing, { type: 'query', key: 'handoff', value: '1' }], destination: base + '/messages', permanent: true }]
            : []),
          { source: '/', has: [briefing], destination: base, permanent: true },
        ];
      });
    // Temporary, so a later change of external destination is not cached by browsers.
    const ctaShortcuts = clients.flatMap(c =>
      c.handoff.kind === 'external' && c.ctaShortcuts
        ? c.ctaShortcuts.map(source => ({ source, destination: c.handoff.kind === 'external' ? c.handoff.url : '/', permanent: false }))
        : [],
    );
    const aliases = clients.flatMap(c =>
      (c.aliases ?? []).map(source => ({ source, destination: clientPath(c.id), permanent: false })),
    );
    return [
      ...legacyBriefings,
      ...ctaShortcuts,
      { source: '/creators', destination: '/', permanent: false },
      ...aliases,
    ];
  },
  async rewrites() {
    const proxies = clients.flatMap(c => {
      if (!c.backendProxy) return [];
      const base = clientPath(c.id);
      return c.backendProxy.paths.map(path => ({
        source: base + path,
        destination: c.backendProxy!.baseUrl + path,
      }));
    });
    const legacyOg = clients
      .filter(c => c.legacyOgPath)
      .map(c => ({ source: c.legacyOgPath!, destination: c.image }));
    return [...proxies, ...legacyOg];
  },
  async headers() {
    const assetHeaders = clients
      .filter(c => !c.revalidateFolder)
      .map(c => ({
        source: clientFolder(c.content) + '/assets/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
          // Allow host websites embedding a client's widget to load its launcher icon cross-origin.
          ...(c.widget?.enabled
            ? [
                { key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' },
                { key: 'X-Content-Type-Options', value: 'nosniff' },
              ]
            : []),
        ],
      }));
    const revalidateFolders = clients
      .filter(c => c.revalidateFolder)
      .map(c => ({
        source: c.revalidateFolder! + '/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }],
      }));
    return [
      ...assetHeaders,
      ...['/platform.json', ...clients.map(c => c.content)].map(source => ({
        source,
        headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }],
      })),
      ...revalidateFolders,
      {
        source: '/widget/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=300, stale-while-revalidate=86400' },
          { key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
        ],
      },
    ];
  },
};

export default nextConfig;
