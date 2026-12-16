import { storePreference } from '../state';
import type { Controller, Done } from '../controller';
import { createRef } from 'react';

export class SidebarMotion {
  constructor(private readonly app: Controller) {}
  private wasDirectory?: boolean;
  private releaseResize?: Done;
  readonly asideRef = createRef<HTMLElement>();
  readonly sideStripRef = createRef<HTMLDivElement>();

  private setSideW(w: number) {
    const v = w >= 450 ? 512 : 388;
    if (v === this.app.state.sideW) return;
    this.app.setState({ sideW: v });
    storePreference('side-w', String(v));
  }
  private onSideDown = (ev: React.PointerEvent) => {
    ev.preventDefault();
    const x0 = ev.clientX,
      w0 = this.app.state.sideW,
      z = this.app.zoom || 1;
    const move = (e: PointerEvent) => {
      const w = w0 + (e.clientX - x0) / z;
      if (w < 300 && this.app.selectedId && !this.app.state.sideHidden) {
        up();
        this.toggleSide();
        return;
      }
      this.setSideW(w);
    };
    const up = () => {
      this.releaseResize = undefined;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
    this.releaseResize = up;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };
  private onSideKey = (ev: React.KeyboardEvent) => {
    if (ev.key === 'ArrowLeft' || ev.key === 'Home') {
      ev.preventDefault();
      this.setSideW(388);
    } else if (ev.key === 'ArrowRight' || ev.key === 'End') {
      ev.preventDefault();
      this.setSideW(512);
    }
  };
  toggleSide = () => {
    const v = !this.app.state.sideHidden;
    this.app.setState({ sideHidden: v });
    storePreference('side-hidden', v ? '1' : '0');
  };
  listen(signal: AbortSignal) {
    document.addEventListener(
      'pointerdown',
      ev => {
        const t = ev.target;
        if (!(t instanceof Element)) return;
        if (
          ev.button !== 0 ||
          this.app.layout() !== 'desktop' ||
          this.app.desktopDirectory ||
          !this.app.selectedId ||
          this.app.state.sideHidden ||
          this.app.state.handoff ||
          this.app.state.infoPage
        )
          return;
        if (!this.app.navigation.dMainRef.current?.contains(t) || this.asideRef.current?.contains(t)) return;
        if (
          !t.closest('button,a,input,textarea,select,label,[role="menu"],[role="dialog"],[role="separator"]') &&
          !document.querySelector('[role="menu"]')
        )
          this.toggleSide();
      },
      { signal },
    );
    window.addEventListener(
      'keydown',
      ev => {
        if (
          (ev.metaKey || ev.ctrlKey) &&
          !ev.altKey &&
          !ev.shiftKey &&
          ev.key === '\\' &&
          this.app.layout() === 'desktop' &&
          this.app.selectedId &&
          !this.app.state.handoff
        ) {
          ev.preventDefault();
          this.toggleSide();
        }
      },
      { signal },
    );
  }
  update() {
    const a = this.asideRef.current,
      dd = !!this.app.desktopDirectory;
    if (a && this.wasDirectory === false && dd && !this.app.reducedMotion() && a.animate) {
      const kf = [{ opacity: 0 }, { opacity: 1 }],
        o = { duration: 380, easing: 'ease' };
      a.animate(kf, o);
      const st = this.sideStripRef.current;
      if (st) st.animate(kf, o);
    }
    this.wasDirectory = dd;
  }
  dispose() {
    this.releaseResize?.();
  }
  view(desktopDirectory: boolean, selectedId: string | null) {
    const directoryChanged = this.wasDirectory !== undefined && this.wasDirectory !== desktopDirectory;
    const hidden = !desktopDirectory && !!selectedId && (!!this.app.state.sideHidden || (!!this.app.state.cPanel && !this.app.state.infoPage)),
      reducedMotion = this.app.reducedMotion() || desktopDirectory || directoryChanged,
      tr = reducedMotion ? 'none' : 'margin-left .44s cubic-bezier(.32,.72,0,1)';
    return {
      panel: {
        dBarPr: desktopDirectory ? '19px' : '20px',
        asideRef: this.asideRef, sideStripRef: this.sideStripRef,
        sideSepDisp: desktopDirectory ? 'none' : 'block', mainO: desktopDirectory ? 0 : 1,
        mainTrans: this.app.reducedMotion() ? 'none' : desktopDirectory ? 'opacity .2s ease' : 'opacity .45s ease .2s',
        sideW: desktopDirectory ? '100%' : this.app.state.sideW + 'px',
        dirSide: desktopDirectory ? 'var(--bg)' : 'inherit',
        hdrH: desktopDirectory ? '64px' : '110px', hdrDir: desktopDirectory ? 'row' : 'column', hdrAlign: desktopDirectory ? 'center' : 'stretch',
        hdrGap: desktopDirectory ? '8px' : '12px',
        sideML: hidden ? 'calc(-' + this.app.state.sideW + 'px - 1px)' : '0px',
        sideVis: hidden ? 'hidden' : 'visible',
        sideTrans: hidden ? (reducedMotion ? 'none' : tr + ', visibility 0s linear .44s') : tr,
        sideWNum: this.app.state.sideW, sideMin: 388, sideMax: 512, onSideDown: this.onSideDown, onSideKey: this.onSideKey,
        onSideReset: () => this.setSideW(388),
      },
      toggle: {
        sideExpanded: hidden ? 'false' : 'true',
        sideHid: hidden,
        sideBtnOp: hidden || this.app.state.edgeHover ? 1 : 0,
        sideBtnPe: hidden || this.app.state.edgeHover ? 'auto' : 'none',
        edgeTrans: reducedMotion ? 'none' : 'opacity .2s ease, transform .28s cubic-bezier(.2,.8,.2,1)',
        edgeIn: () => {
          if (!this.app.state.edgeHover) this.app.setState({ edgeHover: true });
        },
        edgeOut: () => {
          if (this.app.state.edgeHover) this.app.setState({ edgeHover: false });
        },
        sideToggleLabel: hidden ? 'Show sidebar' : 'Hide sidebar',
        sideToggleTitle: (hidden ? 'Show sidebar' : 'Hide sidebar') + ' (⌘\\)',
        sideToggle: this.toggleSide,
      },
    } as const;
  }
}
export type SidebarModel = ReturnType<SidebarMotion['view']>;
