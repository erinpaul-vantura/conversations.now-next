import type { Controller } from '../controller';
import { createRef } from 'react';
import { chatEnd } from './bubbles';

export class HeaderMotion {
  constructor(private readonly app: Controller) {}
  private nudged?: string;
  private stopPulse?: () => void;
  private stopNudge?: () => void;
  private bounceTimer?: number;
  private keyboardFocus = false;
  readonly chevRef = createRef<HTMLSpanElement>();
  readonly hdrNameRef = createRef<HTMLSpanElement>();
  readonly hdrCtaRef = createRef<HTMLSpanElement>();

  measureScroll = () => {
    const el = this.app.playback.chatRef.current;
    const more = !!el && !this.app.state.play && chatEnd(el) - el.scrollTop > 32;
    if (more !== !!this.app.state.chatMore) {
      this.app.setState({ chatMore: more });
      if (!more && el && el.scrollTop > 4) {
        this.stopPulse?.();
        this.stopPulse = this.repeat(this.pulseDown, 400);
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
  private bounce(el: Element, translate: string, duration: number, offset?: number) {
    el.animate([{ translate: '0 0' }, { translate, offset }, { translate: '0 0' }], {
      duration, easing: 'cubic-bezier(.4,0,.2,1)',
    });
  }
  private pulseDown = () => {
    if (this.app.state.handoff || document.hidden || this.app.reducedMotion()) return;
    for (const button of document.querySelectorAll<HTMLElement>('[data-vt-down], [data-vt-go="true"]')) {
      const down = button.hasAttribute('data-vt-down');
      if (!button.offsetParent || (down && !this.app.state.chatMore)) continue;
      const arrow = button.querySelector('svg:last-of-type');
      if (arrow) this.bounce(arrow, down ? '0 3px' : '3px 0', 800, 0.4);
    }
  };
  private nudge = () => {
    const { handoff, pillHover } = this.app.state;
    if (!this.chevRef.current || document.hidden || handoff || pillHover || this.keyboardFocus || this.app.reducedMotion()) return;
    this.bounceTimer = this.app.delay(() => {
      if (this.chevRef.current) this.bounce(this.chevRef.current, '3px 0', 700);
    }, 650);
  };
  private repeat(action: () => void, initialDelay: number) {
    let interval: number | undefined;
    const timer = this.app.delay(() => {
      action();
      interval = window.setInterval(action, 10000);
    }, initialDelay);
    return () => {
      this.app.cancel(timer);
      clearInterval(interval);
    };
  }
  restartCycle = (nudgeDelay = 10000, pulseDelay = 7000) => {
    this.stopNudge?.();
    this.stopPulse?.();
    this.stopNudge = this.repeat(this.nudge, nudgeDelay);
    this.stopPulse = this.repeat(this.pulseDown, pulseDelay);
  };
  update() {
    const { data, selId } = this.app.state;
    const key = (selId || 'default') + ':' + this.app.layout();
    if (!data || key === this.nudged) return;
    this.nudged = key;
    this.app.cancel(this.bounceTimer);
    this.keyboardFocus = false;
    this.restartCycle(3000, 10000);
  }
  dispose() {
    this.stopNudge?.();
    this.stopPulse?.();
  }
  view() {
    const reducedMotion = this.app.reducedMotion(),
      on = !reducedMotion && !!this.app.state.pillHover;
    const fadeOut = 'opacity .35s ease, transform .35s ease';
    const fadeIn = 'opacity .5s ease .35s, transform .6s cubic-bezier(.2,.8,.2,1) .35s';
    return {
      chevRef: this.chevRef,
      pillEnter: () => {
        if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) this.app.setState({ pillHover: true });
      },
      pillLeave: () => this.app.setState({ pillHover: false }, this.restartCycle),
      pillFocus: (ev: React.FocusEvent<HTMLElement>) => {
        this.keyboardFocus = ev.currentTarget.matches(':focus-visible');
      },
      pillBlur: () => {
        if (this.keyboardFocus) this.restartCycle();
        this.keyboardFocus = false;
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
    } as const;
  }
}
