import type { Controller } from '../controller';
import { createRef } from 'react';
import { chatEnd } from './bubbles';

export class HeaderMotion {
  constructor(private readonly app: Controller) {}
  private nudged?: string;
  private swapPending = false;
  private pulseTimer?: number;
  private pulseInterval?: number;
  private headerTimer?: number;
  private bounceTimer?: number;
  private nudgeTimer?: number;
  private nudgeInterval?: number;
  readonly chevRef = createRef<HTMLSpanElement>();
  readonly hdrNameRef = createRef<HTMLSpanElement>();
  readonly hdrCtaRef = createRef<HTMLSpanElement>();

  measureScroll = () => {
    const el = this.app.playback.chatRef.current;
    const more = !!el && !this.app.state.play && chatEnd(el) - el.scrollTop > 32;
    if (more !== !!this.app.state.chatMore) {
      this.app.setState({ chatMore: more });
      if (!more && el && el.scrollTop > 4) {
        this.app.cancel(this.pulseTimer);
        clearInterval(this.pulseInterval);
        this.pulseTimer = this.app.delay(() => {
          this.pulseDown();
          this.pulseInterval = window.setInterval(this.pulseDown, 10000);
        }, 400);
      }
    }
  };
  measureHeader = () => {
    const a = this.hdrNameRef.current,
      b = this.hdrCtaRef.current;
    if (!a || !b) return;
    const btn = a.closest('button'),
      box = a.parentElement,
      h1 = btn && btn.closest('h1'),
      col = h1 && h1.parentElement;
    const chrome = btn && box ? btn.offsetWidth - box.offsetWidth : 0,
      avail = col ? Math.floor(col.offsetWidth - chrome) : 1e4;
    const nA = a.offsetWidth + 2,
      nB = b.offsetWidth + 2,
      s = nB > avail ? Math.max(0.6, Math.floor((avail / nB) * 1000) / 1000) : 1;
    const w = [Math.min(nA, avail), Math.min(Math.ceil(nB * s), avail)];
    const o = this.app.state.hdrW;
    if (!o || o[0] !== w[0] || o[1] !== w[1] || (this.app.state.hdrCtaS || 1) !== s) this.app.setState({ hdrW: w, hdrCtaS: s });
  };
  private pulseDown = () => {
    if (this.app.state.handoff) return;
    if (document.hidden || this.app.reducedMotion()) return;
    if (this.app.state.chatMore) document.querySelectorAll<HTMLElement>('[data-vt-down]').forEach(b => {
      const el = b.querySelector('svg');
      if (!el || !el.animate || !b.offsetParent) return;
      el.animate([{ translate: '0 0' }, { translate: '0 3px', offset: 0.4 }, { translate: '0 0' }], {
        duration: 800,
        easing: 'cubic-bezier(.4,0,.2,1)',
      });
    });
    document.querySelectorAll<HTMLElement>('[data-vt-go="true"]').forEach(b => {
      const el = b.querySelector('svg:last-of-type');
      if (!el || !el.animate || !b.offsetParent) return;
      el.animate([{ translate: '0 0' }, { translate: '3px 0', offset: 0.4 }, { translate: '0 0' }], {
        duration: 800,
        easing: 'cubic-bezier(.4,0,.2,1)',
      });
    });
  };
  private bounceChevron = () => {
    const el = this.chevRef.current;
    if (el && el.animate)
      el.animate([{ translate: '0 0' }, { translate: '3px 0' }, { translate: '0 0' }], {
        duration: 700,
        easing: 'cubic-bezier(.4,0,.2,1)',
      });
  };
  private headerHeld = () => this.app.state.pillHover || this.app.state.pillFocus;
  private returnHeader = (delay: number) => {
    this.app.cancel(this.headerTimer);
    this.headerTimer = this.app.delay(() => {
      if (this.headerHeld()) {
        this.swapPending = true;
        return;
      }
      this.swapPending = false;
      this.app.setState({ hdrSwap: false });
    }, delay);
  };
  private resumeHeader = () => {
    if (this.swapPending || this.app.state.hdrSwap) this.returnHeader(1200);
    this.restartCycle();
  };
  restartCycle = () => {
    this.app.cancel(this.nudgeTimer);
    clearInterval(this.nudgeInterval);
    this.app.cancel(this.pulseTimer);
    clearInterval(this.pulseInterval);
    this.nudgeTimer = this.app.delay(() => {
      this.nudge();
      this.nudgeInterval = window.setInterval(this.nudge, 10000);
    }, 10000);
    this.pulseTimer = this.app.delay(() => {
      this.pulseDown();
      this.pulseInterval = window.setInterval(this.pulseDown, 10000);
    }, 7000);
  };
  private nudge = () => {
    const el = this.chevRef.current;
    if (
      !el ||
      document.hidden ||
      this.app.state.handoff ||
      this.headerHeld() ||
      this.app.state.hdrSwap ||
      this.app.reducedMotion()
    )
      return;
    this.app.setState({ hdrSwap: true });
    this.app.cancel(this.bounceTimer);
    this.bounceTimer = this.app.delay(this.bounceChevron, 650);
    this.returnHeader(5300);
  };
  update() {
    const nudgeKey = this.app.state.data ? (this.app.state.selId || 'default') + ':' + this.app.layout() : null;
    if (nudgeKey && nudgeKey !== this.nudged) {
      this.nudged = nudgeKey;
      this.app.cancel(this.nudgeTimer);
      clearInterval(this.nudgeInterval);
      this.app.cancel(this.headerTimer);
      this.app.cancel(this.bounceTimer);
      this.swapPending = false;
      if (this.app.state.hdrSwap) this.app.setState({ hdrSwap: false });
      this.nudgeTimer = this.app.delay(() => {
        this.nudge();
        this.nudgeInterval = window.setInterval(this.nudge, 10000);
      }, 3000);
      this.app.cancel(this.pulseTimer);
      clearInterval(this.pulseInterval);
      this.pulseTimer = this.app.delay(() => {
        this.pulseDown();
        this.pulseInterval = window.setInterval(this.pulseDown, 10000);
      }, 10000);
    }
  }
  dispose() {
    clearInterval(this.nudgeInterval);
    clearInterval(this.pulseInterval);
  }
  view(isDesktop: boolean) {
    const reducedMotion = this.app.reducedMotion(),
      on = !reducedMotion && !!this.app.state.pillHover;
    const fadeOut = 'opacity .35s ease, transform .35s ease';
    const fadeIn = 'opacity .5s ease .35s, transform .6s cubic-bezier(.2,.8,.2,1) .35s';
    return {
      chevRef: this.chevRef, pillTitle: isDesktop ? 'Get started' : '',
      pillEnter: () => {
        if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) this.app.setState({ pillHover: true });
      },
      pillLeave: () => this.app.setState({ pillHover: false }, this.resumeHeader),
      pillFocus: (ev: React.FocusEvent<HTMLElement>) => {
        let kb = true;
        try {
          kb = ev.currentTarget.matches(':focus-visible');
        } catch {}
        if (kb) this.app.setState({ pillFocus: true });
      },
      pillBlur: () => {
        if (this.app.state.pillFocus) this.app.setState({ pillFocus: false }, this.resumeHeader);
      },
      hdrNameO: on ? 0 : 1,
      hdrCtaTf: (this.app.state.hdrCtaS || 1) < 1 ? 'scale(' + this.app.state.hdrCtaS.toFixed(3) + ')' : 'none',
      hdrCtaO: on ? 1 : 0,
      hdrNameTrans: reducedMotion ? 'none' : on ? fadeOut : fadeIn,
      hdrCtaTrans: reducedMotion ? 'none' : on ? fadeIn : fadeOut,
      chevColor: on ? 'var(--ink)' : reducedMotion ? 'var(--accent)' : 'var(--muted)',
      pillTrans: reducedMotion ? 'background-color .15s ease' : 'background-color .8s ease, color .8s ease',
      hdrNameRef: this.hdrNameRef,
      hdrCtaRef: this.hdrCtaRef,
      hdrW: !reducedMotion && this.app.state.hdrW ? (on ? this.app.state.hdrW[1] : this.app.state.hdrW[0]) + 'px' : 'auto',
      hdrWTrans: reducedMotion ? 'none' : 'width .8s cubic-bezier(.2,.8,.2,1)',
    } as const;
  }
  composer() {
    return {
      scrollDownOp: this.app.state.chatMore ? 1 : 0, scrollDownPe: this.app.state.chatMore ? 'auto' : 'none',
      scrollDownTf: this.app.state.chatMore ? 'none' : 'translateY(6px)',
      scrollDownTab: this.app.state.chatMore ? 0 : -1, scrollDownHidden: !this.app.state.chatMore,
      scrollChatDown: () => {
        const el = this.app.playback.chatRef.current;
        if (!el) return;
        const reducedMotion = this.app.reducedMotion();
        el.scrollTo({ top: chatEnd(el), behavior: reducedMotion ? 'auto' : 'smooth' });
      },
      cmpArrowBg: this.app.state.cmpHover ? 'var(--accent)' : 'color-mix(in srgb, var(--ink) 16%, transparent)',
      cmpArrowInk: this.app.state.cmpHover ? '#FFFFFF' : 'var(--ink2)',
      cmpEnter: () => this.app.setState({ cmpHover: true }),
      cmpLeave: () => this.app.setState({ cmpHover: false }),
    } as const;
  }
}
