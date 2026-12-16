import type { Controller } from '../controller';
import { createRef } from 'react';

export class Menus {
  constructor(private readonly app: Controller) {}
  menuTrigger?: HTMLElement;
  private previousMenus = { catOpen: false, moreOpen: false, plusOpen: false };
  readonly moreRef = createRef<HTMLButtonElement>();

  closeMenus(refocus: boolean) {
    if (!this.app.state.catOpen && !this.app.state.plusOpen && !this.app.state.moreOpen) return false;
    this.app.setState({ catOpen: false, plusOpen: false, moreOpen: false });
    if (refocus && this.menuTrigger) this.menuTrigger.focus();
    return true;
  }
  onMenuKey = (ev: React.KeyboardEvent<HTMLElement>) => {
    const items = [...ev.currentTarget.querySelectorAll<HTMLElement>('[role^="menuitem"]')];
    const i = items.findIndex(el => el === document.activeElement),
      n = items.length;
    const go = (j: number) => {
      ev.preventDefault();
      items[(j + n) % n]?.focus();
    };
    if (ev.key === 'ArrowDown') go(i + 1);
    else if (ev.key === 'ArrowUp') go(i - 1);
    else if (ev.key === 'Home') go(0);
    else if (ev.key === 'End') go(n - 1);
    else if (ev.key === 'Tab') this.app.setState({ catOpen: false, plusOpen: false, moreOpen: false });
  };
  listen(signal: AbortSignal) {
    document.addEventListener(
      'pointerdown',
      ev => {
        const t = ev.target;
        if (!(t instanceof Element)) return;
        if (this.app.state.catOpen && !t.closest('[data-vt-cat]')) this.app.setState({ catOpen: false });
        if (this.app.state.plusOpen && !t.closest('[data-vt-more]')) this.app.setState({ plusOpen: false });
        if (this.app.state.moreOpen && !t.closest('[data-vt-moremenu]')) this.app.setState({ moreOpen: false });
      },
      { signal },
    );
  }
  focusNewMenu() {
    for (const key of ['catOpen', 'plusOpen', 'moreOpen'] as const) {
      if (this.app.state[key] && !this.previousMenus[key]) {
        const menu = document.querySelector('[data-vt-menu="' + key.slice(0, -4) + '"]');
        const item =
          menu?.querySelector<HTMLElement>('[aria-checked="true"]') || menu?.querySelector<HTMLElement>('[role^="menuitem"]');
        item?.focus();
      }
      this.previousMenus[key] = this.app.state[key];
    }
  }
  actions() {
    const { plusOpen } = this.app.state;
    return {
      onMenuKey: this.onMenuKey, plusOpen, plusExpanded: plusOpen ? 'true' : 'false',
      togglePlus: (ev: React.MouseEvent<HTMLElement>) => {
        this.menuTrigger = ev.currentTarget;
        this.app.setState(st => ({ plusOpen: !st.plusOpen, catOpen: false }));
      },
    } as const;
  }
  view(isDesktop: boolean) {
    const openInfo = (view: string) => () => this.app.navigation.openPlatform(view);
    return {
      desktop: isDesktop, moreRef: this.moreRef, onMenuKey: this.onMenuKey,
      moreOpen: this.app.state.moreOpen, moreExpanded: this.app.state.moreOpen ? 'true' : 'false',
      toggleMore: (ev: React.MouseEvent<HTMLElement>) => {
        this.menuTrigger = ev.currentTarget;
        this.app.setState(st => ({ moreOpen: !st.moreOpen, catOpen: false, plusOpen: false }));
      },
      platItems: [
        ['about', 'About'],
        ['terms', 'Terms of Use'],
        ['privacy', 'Privacy Policy'],
        ['help', 'Contact / Support'],
      ].map(([k, label]) => ({ label, open: openInfo(k) })),
    } as const;
  }
}
