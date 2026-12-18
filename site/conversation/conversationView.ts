import { clientById, clientPath } from '../clients';
import type { Controller } from '../controller';
import { iconUrl, splitTitle, type Entry, type Content } from '../content';
import type { SidebarModel } from '../directory/sidebarMotion';
import type { Layout } from '../shell/viewport';

export class ConversationView {
  constructor(private readonly app: Controller) {}
  private copyTimer?: number;

  private actions(e: Entry) {
    const isSaved = this.app.state.saved.includes(e.id);
    return {
      ...this.app.menus.control('plus'),
      // Companions expose Save and About; non-companion clients (such as booking) offer Share only.
      showCompanionActions: clientById(e.id)?.companionPages === true,
      saveFill: isSaved ? 'currentColor' : 'none',
      saveColor: isSaved ? 'var(--accent)' : 'var(--ink2)',
      openAbout: () => this.app.navigation.openCompanion(e.id, 'about'),
      saveMenuLabel: isSaved ? 'Remove from saved' : 'Save conversation',
      plusSave: () => this.app.directory.toggleSave(e.id),
      menuLabel: e.title + ' options',
      shareLabel: this.app.state.copied === e.id ? 'Link copied' : 'Share',
      share: async () => {
        const url = location.origin + clientPath(e.id),
          data = { title: e.title, text: `${e.title} on conversations.now`, url };
        if (navigator.share && (!navigator.canShare || navigator.canShare(data))) {
          try {
            await navigator.share(data);
            this.app.menus.closeMenus(true);
            return;
          } catch (err) {
            if (err instanceof Error && err.name === 'AbortError') {
              this.app.menus.closeMenus(true);
              return;
            }
          }
        }
        try {
          await navigator.clipboard.writeText(url);
        } catch {
          const ta = document.createElement('textarea');
          ta.value = url;
          document.body.appendChild(ta);
          ta.select();
          try {
            document.execCommand('copy');
          } catch {}
          ta.remove();
        }
        this.app.setState({ copied: e.id });
        this.app.cancel(this.copyTimer);
        this.copyTimer = this.app.delay(() => {
          this.app.setState({ copied: null });
          if (this.app.state.menu === 'plus') this.app.menus.closeMenus(false);
        }, 1200);
      },
    };
  }
  view(e: Entry, data: Content, layout: Layout, category: string, chatMask: string, toggle: SidebarModel['toggle']) {
    const { activeCard, hasBriefing, cardDisp, cardAnim, ...story } = this.app.playback.prepare(e);
    const desktop = layout === 'desktop', tablet = layout === 'tablet';
    const start = () => this.app.messages.start(e);
    const client = clientById(e.id);
    const external = client?.handoff.kind === 'external';
    const cta = client?.cta?.pill ?? e.flow.cta ?? 'Get started';
    const ask = client?.cta?.ask ?? 'Ask ' + e.title + ' anything';
    const openLabel = client?.cta?.openLabel ?? 'Open ' + e.title + ' in Messages';
    const askLabel = client?.cta?.askLabel ?? ask + '. Opens Messages';
    // Top inset + avatar + title pill + space before the first bubble.
    const chatPadTop = tablet ? '136px' : '126px';
    return {
      desktop, title: e.title, mDetailRef: this.app.navigation.mDetailRef,
      header: {
        desktop, toggle, start, ...splitTitle(e.title), img: iconUrl(data, e), openLabel,
        actions: this.actions(e), ...this.app.header.view(), cta, pillTitle: desktop ? cta : '', back: this.app.navigation.back, backAria: 'Back to ' + category,
        hdrCols: layout === 'mobile' ? '44px minmax(0,1fr) 44px' : '96px minmax(0,1fr) 96px',
        mHdrTop: layout === 'mobile' ? '12px' : '16px', mHdrX: tablet ? '24px' : '14px', mIcon: tablet ? '62px' : '56px',
      },
      transcript: {
        desktop, ...story, chatMask, chatPadTop, chatPad: chatPadTop + (tablet ? ' 16px 126px' : ' 12px 134px'),
        chatRef: this.app.playback.chatRef, onChatScroll: this.app.header.measureScroll,
        carousel: {
          desktop, hasBriefing, cardDisp, cardAnim, stageRef: this.app.cards.setStage, cardW: tablet ? '268px' : '232px',
          ...this.app.cards.view(e, activeCard, layout),
        },
        bubbleTap: (ev: React.MouseEvent) => {
          if (external || (ev.target instanceof Element && ev.target.closest('a'))) return;
          const sel = window.getSelection && window.getSelection();
          if (sel && String(sel).length) return;
          this.app.messages.start(e);
        },
      },
      composer: { desktop, start, ask, askLabel, ...this.app.header.composer(), chatX: tablet ? '16px' : '12px', footPb: tablet ? '10px' : '18px' },
    };
  }
}
export type Chat = ReturnType<ConversationView['view']>;
