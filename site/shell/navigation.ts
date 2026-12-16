import type { Controller } from '../controller';
import { createRef } from 'react';
import type { State } from '../state';
import { bookingId } from '../content';

export class Navigation {
  constructor(private readonly app: Controller) {}
  private pageAnimation: Animation | null = null;
  private pageMotion?: ReturnType<Navigation['pageMotionState']>;
  private previousInfo: string | null = null;
  private pageKey?: string;
  private platformWasOpen = false;
  readonly dMainRef = createRef<HTMLElement>();
  readonly mListRef = createRef<HTMLDivElement>();
  readonly mDetailRef = createRef<HTMLElement>();
  readonly platRef = createRef<HTMLDivElement>();
  private mListScroll = 0;

  routeContext = (extra: Record<string, unknown> = {}) => ({ selId: this.app.state.selId, dirView: !!this.app.state.dirView, ...extra });
  openPlatform = (view: string) => {
    const router = this.app.routes,
      path = router.platform(view);
    if (!path) return;
    if (this.app.layout() !== 'desktop' && !this.app.state.infoPage) this.mListScroll = window.scrollY;
    router.push(path, this.routeContext());

    if (this.app.state.handoff) this.app.messages.closeHandoff(false);
    this.app.setState({ infoPage: view, dirIntro: false, cPanel: null, moreOpen: false });
  };
  private pageMotionState(s: Partial<State>) {
    return { agent: s.selId, platform: s.infoPage, directory: !s.selId && s.dirView && !s.infoPage && !s.cPanel };
  }
  private playPageMotion(el: Element | null | undefined, kind: string, desktop = this.app.layout() === 'desktop') {
    if (!el?.animate || this.app.reducedMotion()) return null;
    const rest = { opacity: 1, transform: 'none' };
    const shift = desktop
      ? { opacity: 0.55, transform: 'translateY(8px)' }
      : { opacity: 0.68, transform: kind === 'back' ? 'translateX(-9%)' : 'translateX(14%)' };
    return el.animate([shift, rest], {
      duration: desktop ? 180 : 250,
      easing: 'cubic-bezier(.22,.72,.25,1)',
    });
  }
  updatePageMotion() {
    const previous = this.pageMotion;
    const next = this.pageMotionState(this.app.state);
    this.pageMotion = next;
    if (!previous || (previous.agent === next.agent && previous.platform === next.platform && previous.directory === next.directory))
      return;
    this.pageAnimation?.cancel();
    this.pageAnimation = null;
    const desktop = this.app.layout() === 'desktop',
      main = this.dMainRef.current;
    if (next.platform) {
      const panel = this.platRef.current;
      this.pageAnimation = this.playPageMotion(desktop ? panel?.querySelector('section') : panel, 'forward', desktop);
    } else if (next.agent && next.agent !== previous.agent) {
      // Switching threads on desktop keeps the sidebar in place and only settles the transcript.
      if (desktop && previous.agent) {
        const chat = this.app.playback.chatRef.current;
        if (chat?.animate && !this.app.reducedMotion())
          this.pageAnimation = chat.animate([{ opacity: 0.8, transform: 'translateY(3px)' }, { opacity: 1, transform: 'none' }], {
            duration: 145, easing: 'cubic-bezier(.2,.75,.3,1)',
          });
        return;
      }
      if (desktop) {
        if (main) main.scrollTop = 0;
        this.pageAnimation = this.playPageMotion(main?.querySelector('section') || this.app.playback.chatRef.current, 'forward', true);
      } else {
        window.scrollTo(0, 0);
        this.pageAnimation = this.playPageMotion(this.mDetailRef.current, 'forward', false);
      }
    } else if (!desktop && next.directory && !previous.directory) {
      window.scrollTo(0, this.mListScroll || 0);
      this.pageAnimation = this.playPageMotion(this.mListRef.current, 'back', false);
    }
  }
  private restoreRoute = () => {
    const next = this.app.routes.read();
    const prior = this.app.state;
    if (prior.selId !== next.selId) this.app.playback.rememberScroll();
    this.app.messages.cancelClose();
    this.app.setState(
      {
        ...next, dirIntro: this.app.state.dirIntro && this.app.routes.isDirectory(), moreOpen: false, plusOpen: false, catOpen: false,
        ...(prior.selId !== next.selId ? { cardIdx: 0 } : {}),
      },
      () => {
        if (next.handoff) this.app.messages.enter();
        else if (prior.handoff) {
          this.app.autoplay.scheduleAdvance();
          this.app.header.restartCycle();
        }
        if (next.cPanel) this.app.frame(() => document.getElementById('vt-info-h')?.focus({ preventScroll: true }));
        else if (prior.cPanel)
          this.app.frame(() => document.querySelector<HTMLElement>('[data-vt-more] > button')?.focus({ preventScroll: true }));
      },
    );
  };
  dismissRoute = () => {
    if (!this.app.routes.close()) this.restoreRoute();
  };
  open(id: string) {
    const s = this.app.state;
    if (s.selId === id && !s.infoPage && !s.cPanel && !s.handoff) return;
    if (s.handoff) this.app.messages.closeHandoff(false);
    if (this.app.layout() !== 'desktop' && this.app.showingList) this.mListScroll = window.scrollY;
    this.app.playback.rememberScroll();
    const router = this.app.routes,
      desktop = this.app.layout() === 'desktop';
    const fromDesktopDirectory = desktop && router.isDirectory();
    if (id === 'live-wide' || id === bookingId) router.enterConversation(desktop, id);
    this.app.setState({
      ...(fromDesktopDirectory ? { sideHidden: true } : {}), selId: id, dirView: false, dirIntro: false, infoPage: null, cPanel: null,
      handoff: null, cardIdx: 0, plusOpen: false, catOpen: false, moreOpen: false,
    });
  }
  back = () => {
    if (this.app.layout() === 'desktop' && this.app.state.selId) {
      if (this.app.state.sideHidden) this.app.sidebar.toggleSide();
      return;
    }
    this.app.playback.rememberScroll();
    const router = this.app.routes;
    if (router.parentIs(router.directory)) {
      this.dismissRoute();
      return;
    }
    router.push(router.directory, { selId: null, dirView: true }, true);

    this.app.setState({ selId: null, dirView: true, handoff: null });
  };
  closePlatform = () => {
    // Pop the route now; any return motion belongs to the incoming view.
    this.pageAnimation?.cancel();
    this.pageAnimation = null;
    this.dismissRoute();
  };
  openCompanion = (id: string, view: string, from?: string) => {
    const router = this.app.routes,
      path = router.companion(id, view);
    if (!path && !view.startsWith('p:')) return;
    if (path) router.push(path, this.routeContext({ from: from || null }));

    if (this.app.state.handoff) this.app.messages.closeHandoff(false);
    this.app.setState(
      { infoPage: null, cPanel: { id, view, from: from || null }, plusOpen: false, moreOpen: false, catOpen: false },
      () =>
        this.app.frame(() => {
          const h = document.getElementById('vt-info-h');
          if (h) h.focus({ preventScroll: true });
        }),
    );
  };
  closeCompanion = () => {
    const cp = this.app.state.cPanel;
    if (!cp) return;
    if (cp.view.startsWith('p:') && new URLSearchParams(window.location.search).get('page') !== cp.view.slice(2)) this.restoreRoute();
    else this.dismissRoute();
  };
  listen(signal: AbortSignal) {
    const directRoute = this.app.routes.read();
    // Direct visits keep their own startup treatment rather than replaying a page transition.
    this.pageMotion = this.pageMotionState(directRoute);
    this.app.setState(directRoute, directRoute.handoff ? this.app.messages.enter : undefined);
    window.addEventListener('popstate', this.restoreRoute, { signal });
  }
  resetScroll() {
    const cp = this.app.state.cPanel,
      k = (this.app.state.infoPage || '') + '|' + (cp ? cp.id + ':' + (cp.view || '') : '');
    if (k !== this.pageKey) {
      const had = this.pageKey !== undefined;
      this.pageKey = k;
      if (had)
        this.app.frame(() => {
          document.querySelectorAll<HTMLElement>('section[aria-labelledby="vt-info-h"]').forEach(s => {
            s.scrollTop = 0;
          });
          if (this.app.layout() !== 'desktop' && (this.app.state.infoPage || cp)) window.scrollTo(0, 0);
        });
    }
  }
  animatePlatform() {
    const platformOpen = !!this.app.state.infoPage;
    if (platformOpen && !this.platformWasOpen && this.platRef.current && this.platRef.current.animate && !this.app.reducedMotion())
      this.platRef.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease' });
    this.platformWasOpen = platformOpen;
  }
  focusPlatform() {
    const pInfo = this.previousInfo ?? null;
    this.previousInfo = this.app.state.infoPage;
    if (this.app.state.infoPage && !pInfo) document.getElementById('vt-info-h')?.focus({ preventScroll: true });
    if (!this.app.state.infoPage && pInfo) this.app.menus.moreRef.current?.focus({ preventScroll: true });
  }
  dispose() {
    this.pageAnimation?.cancel();
  }
}
