import type { Controller } from '../controller';
import type { Content } from '../content';
import { refitAfterFonts } from '../conversation/bubbles';

export class Boot {
  constructor(private readonly app: Controller) {}

  dirRevealPhase = () => {
    if (!this.app.state.dirIntro || !this.app.routes.isDirectory()) return 'off';
    if (!this.app.state.data && !this.app.state.directoryLoadFailed) return 'waiting';
    return this.app.reducedMotion() ? 'off' : 'ready';
  };
  finishDirReveal = (event: React.AnimationEvent) => {
    if (event.target === event.currentTarget && event.animationName === 'vt-directory-fade') this.app.setState({ dirIntro: false });
  };
  start() {
    for (const weight of [400, 500, 600, 700]) {
      document.fonts.load(`${weight} 16px "SF Pro Text"`).catch(() => {});
      if (weight !== 500) document.fonts.load(`${weight} ${weight === 400 ? 16 : 30}px "SF Pro Display"`).catch(() => {});
    }
    let fontsReady = false;
    document.fonts.ready.then(() => {
      fontsReady = true;
      if (this.app.signal.aborted) return;
      refitAfterFonts();
      this.app.header.measureHeader();
    });
    if (this.app.state.bootDone) return;
    const start = performance.now();
    let loading = false, decoded = false;
    const tick = () => {
      const elapsed = performance.now() - start;
      const { data, selId, handoff } = this.app.state;
      if (data && !loading && (selId || elapsed > 600)) {
        loading = true;
        const urls = data.entries.filter(e => e.id === selId || e.id === handoff).map(e => e.wallpaper?.src);
        Promise.allSettled(urls.map(src => {
          if (!src) return;
          const image = new Image();
          image.src = src;
          return image.decode();
        })).then(() => { decoded = true; });
      }
      if ((decoded && fontsReady) || elapsed > 3000) {
        // Retain the longer fade delay for loads that crossed the 400 ms threshold.
        this.app.delay(() => {
          this.app.setState({ bootOut: true });
          this.app.delay(() => this.app.setState({ bootDone: true }), 500);
        }, elapsed >= 400 ? 1170 : 650);
      } else this.app.delay(tick, 90);
    };
    tick();
  }
  openBranch(data: Content) {
    const query = new URLSearchParams(location.search);
    const key = query.get('start');
    if (!key) return;
    const id = query.get('briefing') || this.app.state.selId;
    const entry = data.entries.find(e => e.id === id);
    if (!entry) return;
    const index = entry.flow.branches.findIndex(branch => branch.key === key);
    if (index >= 0) this.app.setState(s => ({ paths: { ...s.paths, [entry.id]: ['S' + index] } }));
  }
}
