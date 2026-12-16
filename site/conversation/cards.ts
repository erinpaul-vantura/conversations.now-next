import type { Controller } from '../controller';
import type { Entry } from '../content';
import { deck } from './deck';

export class Cards {
  constructor(private readonly app: Controller) {}
  private cardObserver: IntersectionObserver | null = null;
  private stageEl: HTMLDivElement | null = null;
  private drag: { x: number; y: number; moved: boolean; lx: number; lt: number; v: number } | null = null;
  private probed = new Set<string>();
  private wheelLocked = false;
  stageVisible = false;
  cardHovered = false;
  cardFocused = false;
  private swiped = false;
  private cardW = 0;
  cardCount = 0;
  private currentDeck?: Entry['briefing'];
  private wheelDelta = 0;
  private wheelTimer?: number;
  private flyTimer?: number;

  setStage = (el: HTMLDivElement | null) => {
    if (this.stageEl === el) return;
    if (this.stageEl) this.stageEl.removeEventListener('wheel', this.onWheel);
    this.stageEl = el;
    if (this.cardObserver) {
      this.cardObserver.disconnect();
      this.cardObserver = null;
    }
    this.stageVisible = false;
    if (el) {
      el.addEventListener('wheel', this.onWheel, { passive: false });
      this.cardW = el.offsetWidth || 268;
      if (window.IntersectionObserver) {
        this.cardObserver = new IntersectionObserver(
          es => {
            this.stageVisible = es[es.length - 1].isIntersecting;
          },
          { threshold: 0.5 },
        );
        this.cardObserver.observe(el);
      } else this.stageVisible = true;
    }
  };
  private onWheel = (ev: WheelEvent) => {
    if (Math.abs(ev.deltaX) <= Math.abs(ev.deltaY)) return;
    ev.preventDefault();
    const count = this.cardCount || 0;
    if (!count) return;
    this.app.autoplay.pauseAfterInput();
    this.app.cancel(this.wheelTimer);
    this.wheelTimer = this.app.delay(() => {
      this.wheelLocked = false;
      this.wheelDelta = 0;
      if (this.app.state.dragX) this.app.setState({ dragX: 0, dragging: false });
    }, 180);
    if (this.wheelLocked) return;
    const W = this.cardW || 268,
      ci = this.app.state.cardIdx;
    this.wheelDelta = (this.wheelDelta || 0) - ev.deltaX;
    if (Math.abs(this.wheelDelta) > W * 0.28) {
      const dir = this.wheelDelta < 0 ? 1 : -1;
      this.wheelLocked = true;
      this.wheelDelta = 0;
      this.app.setState({ dragX: 0, dragging: false });
      this.stepCard(dir, count);
      return;
    }
    let dx = this.wheelDelta;
    if ((ci === 0 && dx > 0) || (ci >= count - 1 && dx < 0)) dx *= 0.3;
    this.app.setState({ dragX: dx, dragging: true });
  };
  private probe(src: string) {
    if (this.probed.has(src)) return;
    this.probed.add(src);
    const im = new Image();
    im.addEventListener('error', () => this.app.setState(st => ({ cardErr: { ...st.cardErr, [src]: true } })), {
      once: true,
      signal: this.app.signal,
    });
    im.src = src;
  }
  stepCard(dir: number, count: number, auto = false) {
    if (!auto) this.app.autoplay.pauseAfterInput();
    const ci = this.app.state.cardIdx,
      ni = Math.max(0, Math.min(count - 1, ci + dir));
    if (ni === ci) {
      this.app.setState({ dragX: 0, dragging: false });
      return;
    }
    const reduce = this.app.reducedMotion();
    this.app.cancel(this.flyTimer);
    this.app.setState({ cardIdx: ni, dragX: 0, dragging: false, fly: reduce ? null : { i: ci, dir } });
    if (!reduce) this.flyTimer = this.app.delay(() => this.app.setState({ fly: null }), 190);
  }
  preload() {
    const card = this.currentDeck;
    if (card && this.app.selectedId) {
      for (let i = 0; i < card.count; i++) this.probe(card.pattern.replace('{n}', String(i + 1).padStart(2, '0')));
    }
  }
  view(e: Entry, activeCard: string | undefined, layout: string) {
    const br = activeCard ? e.flow.cards[activeCard] : e.briefing,
      count = br?.count ?? 0;
    const touch = layout !== 'desktop' || window.matchMedia('(hover: none)').matches;
    const navOn = touch || this.app.state.navVis;
    const reduceMotion = this.app.reducedMotion();
    const hasKeyboardFocus = (el: Element) => !!el.closest && !!el.closest('[aria-roledescription="carousel"]') && el.matches(':focus-visible');
    const ci = Math.min(this.app.state.cardIdx, Math.max(0, count - 1));
    this.cardCount = count;
    this.currentDeck = br;
    const altAt = (i: number) => (br.alts && br.alts[i]) || `Card ${i + 1} of ${count}. Text description not added yet.`;
    return {
      lockOn:
        !!(activeCard && br && br.preview != null && Math.min(this.app.state.cardIdx, Math.max(0, count - 1)) >= br.preview) &&
        !this.app.state.dragging &&
        !this.app.state.fly,
      lockText: (br && br.lockText) || '',
      cardPosLabel: 'Card ' + (ci + 1) + ' of ' + count,
      cardOpenLabel: br ? `Card ${ci + 1} of ${count}: ${altAt(ci)} ${br.agents ? 'Open preview.' : 'Continue in Messages.'}` : '',
      prevDisabled: ci === 0,
      nextDisabled: ci >= count - 1,
      prevOpacity: navOn && ci > 0 ? 1 : 0,
      nextOpacity: navOn && ci < count - 1 ? 1 : 0,
      prevPe: navOn && ci > 0 ? 'auto' : 'none',
      nextPe: navOn && ci < count - 1 ? 'auto' : 'none',
      navTrans: reduceMotion ? 'none' : 'opacity .15s ease',
      navShow: (ev: React.SyntheticEvent) => {
        if (ev && ev.type === 'focus') this.cardFocused = true;
        else this.cardHovered = true;
        if (!this.app.state.navVis) this.app.setState({ navVis: true });
      },
      navHide: () => {
        this.cardHovered = false;
        this.app.autoplay.scheduleAdvance();
        if (this.app.state.navVis && !(document.activeElement && hasKeyboardFocus(document.activeElement))) this.app.setState({ navVis: false });
      },
      navBlur: (ev: React.FocusEvent<HTMLElement>) => {
        if (!ev.currentTarget.contains(ev.relatedTarget)) {
          this.cardFocused = false;
          this.app.autoplay.scheduleAdvance();
          this.app.setState({ navVis: false });
        }
      },
      prev: () => this.stepCard(-1, count),
      next: () => this.stepCard(1, count),
      openCard: () => {
        if (this.swiped) {
          this.swiped = false;
          return;
        }
        if (br && br.agents && br.agents[ci]) {
          this.app.navigation.open(br.agents[ci]);
          return;
        }
        this.app.messages.start(e);
      },
      onPDown: (ev: React.PointerEvent) => {
        if (ev.button !== 0) return;
        if (ev.pointerType === 'touch') this.app.autoplay.pauseAfterInput();
        this.swiped = false;
        this.drag = { x: ev.clientX, y: ev.clientY, moved: false, lx: 0, lt: performance.now(), v: 0 };
      },
      onPMove: (ev: React.PointerEvent) => {
        const p = this.drag;
        if (!p) return;
        const z = this.app.zoom || 1,
          dx = (ev.clientX - p.x) / z,
          dy = (ev.clientY - p.y) / z;
        if (!p.moved) {
          if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
          if (Math.abs(dy) > Math.abs(dx)) {
            this.drag = null;
            return;
          }
          p.moved = true;
          this.app.autoplay.pauseAfterInput();
          try {
            ev.currentTarget.setPointerCapture(ev.pointerId);
          } catch {}
        }
        const now = performance.now();
        p.v = (dx - p.lx) / Math.max(1, now - p.lt);
        p.lx = dx;
        p.lt = now;
        let d = dx;
        if ((ci === 0 && d > 0) || (ci >= count - 1 && d < 0)) d *= 0.3;
        this.app.setState({ dragX: d, dragging: true });
      },
      onPUp: () => {
        const p = this.drag;
        this.drag = null;
        if (!p || !p.moved) return;
        this.swiped = true;
        this.app.delay(() => {
          this.swiped = false;
        }, 50);
        const W = this.cardW || 268,
          dx = this.app.state.dragX;
        const dir = dx < -W * 0.22 || p.v < -0.5 ? 1 : dx > W * 0.22 || p.v > 0.5 ? -1 : 0;
        if (dir) this.stepCard(dir, count);
        else this.app.setState({ dragX: 0, dragging: false });
      },
      stageCursor: this.app.state.dragging ? 'grabbing' : 'pointer',
      // Entries without a briefing deck, like booking, get an empty one. Their carousel never renders.
      ...deck(this.app.state, br ?? { count: 0, pattern: '', alts: [] }, ci, this.cardW || 268, reduceMotion),
      onCardKey: (ev: React.KeyboardEvent) => {
        if (ev.key === 'ArrowRight') {
          ev.preventDefault();
          this.stepCard(1, count);
        }
        if (ev.key === 'ArrowLeft') {
          ev.preventDefault();
          this.stepCard(-1, count);
        }
      },
    } as const;
  }
}
