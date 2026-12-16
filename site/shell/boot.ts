import type { Controller } from '../controller';
import { fitBubbles, refitAfterFonts } from '../conversation/bubbles';

export class Boot {
  constructor(private readonly app: Controller) {}
  private observer?: MutationObserver;
  private fitTimer?: number;
  private startTimer?: number;

  dirRevealPhase = () => {
    if (!this.app.state.dirIntro || !this.app.routes.isDirectory()) return 'off';
    if (!this.app.state.data && !this.app.state.directoryLoadFailed) return 'waiting';
    return this.app.reducedMotion() ? 'off' : 'ready';
  };
  finishDirReveal = (event: React.AnimationEvent) => {
    if (event.target === event.currentTarget && event.animationName === 'vt-directory-fade') this.app.setState({ dirIntro: false });
  };
  private bootStart() {
    if (this.app.state.bootDone) return;
    const start = performance.now();
    let fonts = false,
      images: Promise<void> | undefined,
      decoded = false;
    document.fonts.ready.then(
      () => {
        fonts = true;
      },
      () => {
        fonts = true;
      },
    );
    const bar = this.app.delay(() => this.app.setState({ bootBar: true }), 400);
    const tick = () => {
      const elapsed = performance.now() - start;
      if (this.app.state.data && !images && (this.app.state.selId || elapsed > 600)) {
        const urls = new Set<string>();
        document.querySelectorAll<HTMLElement>('[data-vt-theme]').forEach(el => {
          const match = /url\(["']?([^"')]+)["']?\)/.exec(el.style.getPropertyValue('--wx-img'));
          if (match) urls.add(match[1]);
        });
        images = Promise.allSettled(
          [...urls].slice(0, 9).map(src => {
            const im = new Image();
            im.src = src;
            return im.decode();
          }),
        ).then(() => {
          decoded = true;
        });
      }
      if ((decoded && fonts) || elapsed > 3000) {
        this.app.cancel(bar);
        // The slow-load progress bar is absent in the published markup, but its exit delays reveal.
        this.app.delay(
          () => {
            this.app.setState({ bootOut: true });
            this.app.delay(() => this.app.setState({ bootDone: true }), 500);
          },
          this.app.state.bootBar ? 1170 : 650,
        );
      } else this.app.delay(tick, 90);
    };
    tick();
  }
  start() {
    this.fitTimer = window.setInterval(fitBubbles, 300);
    [
        '400 16px "SF Pro Display"',
        '600 30px "SF Pro Display"',
        '700 30px "SF Pro Display"',
        '400 16px "SF Pro Text"',
        '500 16px "SF Pro Text"',
        '600 16px "SF Pro Text"',
        '700 16px "SF Pro Text"',
      ].forEach(x => document.fonts.load(x).catch(() => {}));
    this.bootStart();
    this.startTimer = window.setInterval(() => {
      const d = this.app.state.data;
      if (!d) return;
      clearInterval(this.startTimer);
      const q = new URLSearchParams(location.search),
        id = q.get('briefing') || this.app.state.selId;
      const entry = d.entries.find(e => e.id === id),
        key = q.get('start');
      if (!entry || !key) return;
      const i = entry.flow.branches.findIndex(b => b.key === key);
      if (i >= 0) this.app.setState(s => ({ paths: { ...s.paths, [entry.id]: ['S' + i] } }));
    }, 120);
  }
  observe(signal: AbortSignal) {
    this.app.frame(this.app.header.measureHeader);
    let queued = false;
    this.observer = new MutationObserver(() => {
      if (queued) return;
      queued = true;
      this.app.frame(() => {
        queued = false;
        fitBubbles();
      });
    });
    this.observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    document.fonts.ready.then(() => {
      if (!signal.aborted) {
        refitAfterFonts();
        this.app.header.measureHeader();
      }
    });
  }
  dispose() {
    this.observer?.disconnect();
    clearInterval(this.fitTimer);
    clearInterval(this.startTimer);
  }
}
