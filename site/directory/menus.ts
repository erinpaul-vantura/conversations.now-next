import type { Controller } from '../controller';
import type { State } from '../state';
import { createRef } from 'react';

export class Menus {
  constructor(private readonly app: Controller) {}
  readonly triggers = {
    cat: createRef<HTMLButtonElement>(),
    more: createRef<HTMLButtonElement>(),
    plus: createRef<HTMLButtonElement>(),
  };
  private previous: State['menu'] = null;

  closeMenus(refocus: boolean) {
    const { menu } = this.app.state;
    if (!menu) return false;
    this.app.setState({ menu: null });
    if (refocus) this.triggers[menu].current?.focus();
    return true;
  }
  control(name: NonNullable<State['menu']>) {
    return {
      open: this.app.state.menu === name,
      onMenuKey: this.onMenuKey,
      triggerRef: this.triggers[name],
      toggle: () => {
        this.app.setState(({ menu }) => ({ menu: menu === name ? null : name }));
      },
    };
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
    else if (ev.key === 'Tab') this.closeMenus(false);
  };
  listen(signal: AbortSignal) {
    document.addEventListener('pointerdown', ev => {
      const { menu } = this.app.state;
      if (menu && ev.target instanceof Node && !this.triggers[menu].current?.parentElement?.contains(ev.target)) this.closeMenus(false);
    }, { signal });
  }
  focusNewMenu() {
    const { menu } = this.app.state;
    if (menu === this.previous) return;
    this.previous = menu;
    if (!menu) return;
    const panel = document.querySelector(`[data-vt-menu="${menu}"]`);
    const item = panel?.querySelector<HTMLElement>('[aria-checked="true"]')
      ?? panel?.querySelector<HTMLElement>('[role^="menuitem"]');
    item?.focus();
  }
  view(desktop: boolean) {
    return {
      ...this.control('more'), desktop,
      platItems: [
        ['about', 'About'],
        ['terms', 'Terms of Use'],
        ['privacy', 'Privacy Policy'],
        ['help', 'Contact / Support'],
      ].map(([k, label]) => ({ label, open: () => this.app.navigation.openPlatform(k) })),
    } as const;
  }
}
