import { viewport } from './shell/viewport';
import { masks, measureFades } from './shell/fades';
import { createBrowserRoutes } from './routes';
import { initialState, preferences, type State } from './state';
import { article } from './information/articleData';
import { syncHead } from './shell/head';
import { bookingId, loadContent } from './content';
import { fitBubbles } from './conversation/bubbles';
import { Playback } from './conversation/playback';
import { Cards } from './conversation/cards';
import { Autoplay } from './conversation/autoplay';
import { HeaderMotion } from './conversation/headerMotion';
import { SidebarMotion } from './directory/sidebarMotion';
import { Listing } from './directory/listing';
import { Menus } from './directory/menus';
import { Navigation } from './shell/navigation';
import { Messages } from './handoff/messages';
import { Boot } from './shell/boot';
import { ConversationView } from './conversation/conversationView';

export type Done = () => void;
export class Controller {
  readonly routes = createBrowserRoutes(window);
  state = initialState(this.routes);
  constructor(private readonly schedule: (callback?: Done) => void) {}
  // Handlers read their own writes, including successive functional patches.
  // React queues the render and invokes each callback after update() and refs.
  setState(update: Partial<State> | ((s: State) => Partial<State>), callback?: Done) {
    if (this.life.signal.aborted) return;
    const patch = typeof update === 'function' ? update(this.state) : update;
    this.state = { ...this.state, ...patch };
    this.schedule(callback);
  }
  private life = new AbortController();
  private timers = new Set<number>();
  cancel = (id?: number) => {
    if (id !== undefined) {
      clearTimeout(id);
      this.timers.delete(id);
    }
  };
  private frames = new Set<number>();
  delay = (fn: Done, ms: number) => {
    const id = window.setTimeout(() => {
      this.timers.delete(id);
      fn();
    }, ms);
    this.timers.add(id);
    return id;
  };
  frame = (fn: Done) => {
    const id = window.requestAnimationFrame(() => {
      this.frames.delete(id);
      fn();
    });
    this.frames.add(id);
  };
  private resize?: ResizeObserver;
  // Held so the warmed images are not collected before use.
  private threadImages: HTMLImageElement[] = [];
  selectedId: string | null = null;
  zoom = 1;
  private previousSelection: string | null = null;
  desktopDirectory = false;
  showingList = false;
  private mobileChatFrame = false;
  private scrollLocked = false;
  readonly signal = this.life.signal;
  readonly playback = new Playback(this);
  readonly cards = new Cards(this);
  readonly autoplay = new Autoplay(this);
  readonly header = new HeaderMotion(this);
  readonly sidebar = new SidebarMotion(this);
  readonly directory = new Listing(this);
  readonly menus = new Menus(this);
  readonly navigation = new Navigation(this);
  readonly messages = new Messages(this);
  readonly boot = new Boot(this);
  readonly conversation = new ConversationView(this);

  mount() {
    const { signal } = this.life;
    document.documentElement.setAttribute('data-vt-app', '');
    this.boot.start();
    this.sidebar.listen(signal);
    this.boot.observe(signal);
    loadContent(signal, true)
      .then(data => {
        this.setState({ data });
        // Decode every thread's wallpaper and icon early, while the first thread is already usable.
        const warm = () => {
          this.threadImages = data.entries.flatMap(e => [e.wallpaper?.src, data.icons[e.iconKey]?.src]).filter(Boolean).map(src => {
            const image = new Image();
            image.src = src!;
            image.decode?.().catch(() => {});
            return image;
          });
        };
        if (window.requestIdleCallback) window.requestIdleCallback(warm, { timeout: 500 });
        else this.delay(warm, 0);
      })
      .catch(() => this.setState({ directoryLoadFailed: true }));
    this.navigation.listen(signal);
    document.addEventListener('visibilitychange', this.autoplay.onVisibilityChange, { signal });
    const resize = () => this.setState({ w: document.documentElement.clientWidth || window.innerWidth, h: window.innerHeight });
    this.resize = new ResizeObserver(resize);
    this.resize.observe(document.documentElement);
    window.addEventListener('resize', resize, { signal });
    document.addEventListener(
      'keydown',
      e => {
        if (e.key !== 'Escape') return;
        if (this.state.infoPage && !this.state.moreOpen) this.navigation.closePlatform();
        else if (this.state.cPanel) this.navigation.closeCompanion();
        else if (this.state.handoff) this.messages.closeHandoff();
        else if (!this.menus.closeMenus(true) && this.state.selId && this.layout() !== 'desktop') this.navigation.back();
      },
      { signal },
    );
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener(
      'change',
      () => {
        if (this.state.appearance === 'system') this.schedule();
      },
      { signal },
    );
    this.setState(preferences());
    this.menus.listen(signal);
  }
  dispose() {
    this.life.abort();
    this.navigation.dispose();
    this.sidebar.dispose();
    this.cards.setStage(null);
    this.resize?.disconnect();
    this.boot.dispose();
    this.playback.dispose();
    this.header.dispose();
    this.timers.forEach(id => clearTimeout(id));
    this.timers.clear();
    this.frames.forEach(id => cancelAnimationFrame(id));
    this.lockScroll(false);
  }
  private lockScroll(locked: boolean) {
    if (locked === this.scrollLocked) return;
    this.scrollLocked = locked;
    document.documentElement.style.overflow = document.body.style.overflow = locked ? 'hidden' : '';
    document.documentElement.style.overscrollBehavior = locked ? 'none' : '';
  }
  // Order is observable: later effects read earlier synchronous patches before React runs callbacks.
  update() {
    fitBubbles();
    this.navigation.resetScroll();
    syncHead(this.routes, this.state);
    this.playback.watchReplies();
    this.playback.syncPlayback();
    this.cards.preload();
    this.lockScroll(!!this.state.handoff || this.mobileChatFrame);
    this.navigation.animatePlatform();
    this.sidebar.update();
    this.messages.focusDialog();
    this.header.measureHeader();
    this.menus.focusNewMenu();
    if (this.previousSelection !== this.state.selId) this.playback.restoreScroll(this.state.selId);
    this.previousSelection = this.state.selId;

    this.header.measureScroll();
    {
      const lst = this.directory.dListRef.current;
      const [ct, cb] = measureFades(this.playback.chatRef.current),
        [lt, lb] = measureFades(lst);
      const F = this.state.fadeH;
      if (F.ct !== ct || F.cb !== cb || F.lt !== lt || F.lb !== lb) this.setState({ fadeH: { ct, cb, lt, lb } });
    }
    this.autoplay.update();
    this.header.update();
    this.navigation.focusPlatform();
    this.navigation.updatePageMotion();
  }
  wallpaperFor = (id: string | null) => {
    const d = this.state.data;
    if (!id || !d) return null;
    const e = d.entries.find(x => x.id === id);
    return e && e.wallpaper ? e.wallpaper : null;
  };
  wallpaperVars = (id: string | null) => {
    const w = this.wallpaperFor(id);
    return w
      ? { img: 'url("' + w.src + '")', bg: w.tint, side: w.side, react: w.react, toast: w.toast, menu: w.menu }
      : { img: 'none', bg: 'transparent', side: 'transparent', react: 'transparent', toast: 'transparent', menu: 'transparent' };
  };
  reducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  layout() {
    const { w, h } = this.state;
    return w >= h && w >= 900 ? 'desktop' : w >= 700 ? 'tablet' : 'mobile';
  }
  view() {
    const { data, selId, cPanel, infoPage, appearance, customBg } = this.state;
    const layout = this.layout(), desktop = layout === 'desktop';
    const theme = appearance === 'system' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : appearance;
    const entry = selId ? data?.entries.find(item => item.id === selId) : undefined;
    const handoff = data?.entries.find(item => item.id === this.state.handoff);
    const frame = viewport(this.state, layout);
    // Event handlers and post-commit effects use the selection and geometry of this render.
    this.selectedId = entry?.id ?? null;
    this.showingList = !entry;
    this.desktopDirectory = desktop && !entry && !cPanel;
    this.mobileChatFrame = frame.mobileChat;
    this.zoom = frame.appZoom;
    this.autoplay.prompts = entry ? entry.prompts : [];

    const wallpaper = customBg && !!this.wallpaperFor(this.selectedId);
    const { chatMask, listMask } = masks(this.state.fadeH, wallpaper);
    const sidebar = this.sidebar.view(this.desktopDirectory, this.selectedId);
    const directory = this.directory.view(layout, this.desktopDirectory, frame.appMinH);
    const chat = data && entry ? this.conversation.view(entry, data, layout, directory.filters.catLabel, chatMask, sidebar.toggle) : null;
    const info = article(this);
    return {
      frame: {
        ...frame, desktop, theme, showingList: this.showingList, wx: this.wallpaperVars(this.selectedId), convTheme: wallpaper ? 'wallx' : theme,
        dirReveal: this.boot.dirRevealPhase(), finishDirReveal: this.boot.finishDirReveal,
        bootShow: !this.state.bootDone, bootBg: selId === bookingId ? '#0B1A3A' : '#2A1812', bootOp: this.state.bootOut ? 0 : 1, bootPe: this.state.bootOut ? 'none' : 'auto',
        bootTrans: this.reducedMotion() ? 'opacity .2s ease' : 'opacity .45s ease', dMainRef: this.navigation.dMainRef,
      },
      directory, sidebar: { ...sidebar.panel, listMask }, empty: !entry && !cPanel,
      conversation: !cPanel && chat ? { ...chat, mobileDetailH: frame.mobileChat ? '100%' : frame.appMinH } : null,
      companion: cPanel && chat && !infoPage ? {
        info, desktop, actions: chat.header.actions, closeInfo: this.navigation.closeCompanion, infoBackAria: 'Back to ' + chat.title,
        appMinH: frame.appMinH, mPadX: frame.mPadX, mHdrTop: chat.header.mHdrTop, mHdrX: chat.header.mHdrX,
      } : null,
      platform: infoPage ? { info, desktop, theme, platRef: this.navigation.platRef, closePlatform: this.navigation.closePlatform } : null,
      handoff: data && handoff ? this.messages.view(handoff, data, theme, desktop) : null,
    } as const;
  }
}
