import { clients, bookingId } from './site/clients';
import type { NextConfig } from 'next';
import { bookingUrl } from './site/routes';

const assessmentBackend = 'https://llm-service-production-6029.up.railway.app';
const briefing = { type: 'query', key: 'briefing', value: 'live-wide' } as const;

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: '/', has: [briefing, { type: 'query', key: 'handoff', value: '1' }], destination: '/live-wide/messages', permanent: true },
      { source: '/', has: [briefing], destination: '/live-wide', permanent: true },
      // Temporary, so a later change of booking page is not cached by browsers.
      { source: '/book', destination: bookingUrl, permanent: false },
      { source: '/book-a-call', destination: bookingUrl, permanent: false },
      { source: '/creators', destination: '/', permanent: false },
      { source: '/livewide', destination: '/live-wide', permanent: false },
      { source: '/livewide/:path*', destination: '/live-wide', permanent: false },
    ];
  },
  async rewrites() {
    // Live Wide assessment, resource links and health are served by its backend.
    return [
      ...['/assessment', '/assessment/:path*', '/api/assessment', '/api/assessment/:path*', '/r/:path*', '/health']
        .map(path => ({ source: '/live-wide' + path, destination: assessmentBackend + path })),
      { source: '/assets/og/live-wide.jpg', destination: '/live-wide/og.jpg' },
    ];
  },
  async headers() {
    return [
      ...clients.filter(c => c.id !== bookingId).map(c => ({
        source: c.content.slice(0, c.content.lastIndexOf('/')) + '/assets/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      })),
      ...['/platform.json', ...clients.map(c => c.content)].map(source => ({
        source, headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }],
      })),
      { source: '/booking-chat/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }] },
    ];
  },
};

export default nextConfig;
