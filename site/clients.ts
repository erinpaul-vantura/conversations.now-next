export const bookingId = 'conversations-now';
export const defaultClientId = 'live-wide';

type Client = {
  id: string;
  title: string;
  description: string;
  content: string;
  icon: string;
  touchIcon: string;
  image: string;
  color: string;
  preload: string[];
  messagingEnabled?: boolean;
};

// Unfeatured clients appear in the order listed here. Only the booking conversation owns the homepage.
export const clients: Client[] = [
  {
    id: bookingId, title: 'conversations.now',
    description: 'Put your brand in iMessage. Book a call with the conversations.now team.',
    content: '/booking-chat/content-conversations.json',
    icon: '/booking-chat/assets/mascot-favicon.png', touchIcon: '/booking-chat/apple-touch-mascot-light-v2.png',
    image: '/booking-chat/og.jpg', color: '#0B1A3A',
    preload: ['/booking-chat/assets/backgrounds/conversations-now.jpg'],
  },
  {
    id: defaultClientId, title: 'Live Wide',
    description: 'Weekly practices based on Dr. Kavin Mistry’s educational work, in Messages.',
    content: '/live-wide/content-livewide.json',
    icon: '/live-wide/assets/icons/live-wide.png', touchIcon: '/apple-touch-icon.png',
    image: '/live-wide/og.jpg', color: '#2A1812',
    preload: ['/live-wide/assets/backgrounds/live-wide.jpg', '/live-wide/assets/icons/live-wide.png',
      '/live-wide/assets/carousels/live-wide-challenge/01.webp'],
    messagingEnabled: process.env.NEXT_PUBLIC_LIVE_WIDE_MESSAGING === 'verified',
  },
];

const reserved = new Set(['directory', 'about', 'terms', 'privacy', 'contact', 'book', 'book-a-call',
  'creators', 'livewide', 'assets', 'booking-chat', 'api']);
for (const { id } of clients) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) || reserved.has(id)) throw new Error('Invalid or duplicate client id: ' + id);
  reserved.add(id);
}

export const clientPath = (id: string) => id === bookingId ? '/' : '/' + id;
export const clientById = (id: string | null) => clients.find(client => client.id === id);
export const clientAt = (path: string) => clients.find(({ id }) => clientPath(id) === '/' + path.split('/')[1]);
