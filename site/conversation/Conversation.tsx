import type { Chat } from './conversationView';
import { Header } from '@/site/conversation/Header';
import { Composer } from '@/site/conversation/Composer';
import { Transcript } from '@/site/conversation/Transcript';

export function Conversation({ desktop, title, mDetailRef, header, transcript, composer, mobileDetailH }: Chat & { mobileDetailH: string }) {
  return (
    <section aria-label={title} ref={desktop ? undefined : mDetailRef}
      style={{
        position: 'relative', height: desktop ? '100%' : mobileDetailH, minHeight: '0', minWidth: desktop ? '0' : undefined,
        display: 'flex', flexDirection: 'column', overflow: 'hidden', background: desktop ? undefined : 'var(--bg)',
      }}>
      <Header {...header} />
      <Transcript {...transcript} />
      <Composer {...composer} />
    </section>
  );
}
