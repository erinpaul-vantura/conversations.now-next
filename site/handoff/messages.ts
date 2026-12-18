import { clientById } from '../clients';
import type { Controller } from '../controller';
import { createRef } from 'react';
import { type Entry, type Content, iconUrl, wallpaperStyle } from '../content';
import { qrImage } from './qr';

export class Messages {
  constructor(private readonly app: Controller) {}
  private handoffTrigger: Element | null = null;
  private previousHandoff?: string | null;
  private qr?: { text: string; qrBg: string; iconSz: string };
  private handoffClosing = false;
  private lastStart = 0;
  private lastLaunch = 0;
  private handoffTimer?: number;
  readonly hoPanelRef = createRef<HTMLDivElement>();
  readonly hoCloseRef = createRef<HTMLButtonElement>();

  private configuration(e: Entry) {
    const m = e.messaging;
    // Only a build with the verified flag can launch SMS, as in the handoff. The hostname alone no longer enables it.
    const num = String(m.destination || '');
    const ver = m.verified === true && /^\+[1-9]\d{7,14}$/.test(num) && !/^\+1\d{3}55501\d{2}$/.test(num);
    const real = clientById(e.id)?.messagingEnabled === true && ver;
    return {
      real,
      number: real ? num : '+12025550100',
      display: real ? m.display || num : '+1 (202) 555-0100',
      phrase:
        (this.app.state.hoPhrase && this.app.state.handoff === e.id ? this.app.state.hoPhrase : null) ||
        m.startText ||
        'Hey ' + (e.displayName || e.title),
    };
  }
  private smsLink(num: string, phrase: string) {
    const apple = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
    return 'sms:' + num + (apple ? '&' : '?') + 'body=' + encodeURIComponent(phrase);
  }
  private tryLaunch(c: ReturnType<Messages['configuration']>) {
    if (!c.real) return;
    const now = performance.now();
    if (this.lastLaunch && now - this.lastLaunch < 1000) return;
    this.lastLaunch = now;
    try {
      window.location.href = this.smsLink(c.number, c.phrase);
    } catch {}
  }
  start(e: Entry, phrase?: string) {
    const client = clientById(e.id);
    // Clients with external handoff (e.g. Cal.com booking) open their configured URL instead of Messages.
    if (client?.handoff.kind === 'external') {
      this.app.routes.openExternal(client.handoff.url, client.handoff.forwardUtm);
      return;
    }
    const now = performance.now();
    if (this.lastStart && now - this.lastStart < 600) return;
    this.lastStart = now;
    if (!this.app.state.handoff) this.handoffTrigger = document.activeElement;
    if (this.app.state.handoff !== e.id) {
      const path = this.app.routes.companion(e.id, 'messages');
      if (path) this.app.routes.push(path, this.app.navigation.routeContext({ handoff: { hoPhrase: phrase || null } }));
      this.app.autoplay.pause();
      this.handoffClosing = false;
      this.app.cancel(this.handoffTimer);
      this.app.setState({ handoff: e.id, hoPhrase: phrase || null, hoIn: false }, this.enter);
      if (/iPhone|iPad|iPod|Macintosh|Android/.test(navigator.userAgent)) {
        const c0 = this.configuration(e);
        this.tryLaunch({ ...c0, phrase: phrase || c0.phrase });
      }
    }
  }
  private closePosition() {
    const zoom = this.app.zoom || 1;
    const button = [...document.querySelectorAll<HTMLElement>('[aria-label="More actions"]')].find(
      el => el.offsetParent !== null && !el.closest('[role="dialog"]'),
    );
    if (!button) return {};
    const r = button.getBoundingClientRect();
    return { xTop: (r.top / zoom).toFixed(1) + 'px', xLeft: (r.left / zoom).toFixed(1) + 'px' };
  }
  enter = () => {
    const id = this.app.state.handoff;
    this.app.setState({ hoGeo: this.closePosition() }, () =>
      this.app.frame(() =>
        this.app.frame(() => {
          if (this.app.state.handoff === id && !this.handoffClosing) this.app.setState({ hoIn: true });
        }),
      ),
    );
    if (!this.listeningForHandoff) {
      this.listeningForHandoff = true;
      window.addEventListener(
        'resize',
        () => {
          if (this.app.state.handoff) this.app.setState({ hoGeo: this.closePosition() });
        },
        { signal: this.app.signal },
      );
    }
  };
  private listeningForHandoff = false;
  closeHandoff = (navigate = true) => {
    if (!this.app.state.handoff || this.handoffClosing) return;
    const href = window.location.href;
    this.handoffClosing = true;
    this.app.setState({ hoIn: false });
    this.app.cancel(this.handoffTimer);
    this.handoffTimer = this.app.delay(
      () => {
        this.handoffClosing = false;
        if (navigate !== false && window.location.href === href) this.app.navigation.dismissRoute();
        else
          this.app.setState({ handoff: null }, () => {
            this.app.autoplay.scheduleAdvance();
            this.app.header.restartCycle();
          });
      },
      this.app.reducedMotion() ? 220 : 320,
    );
    const t = this.handoffTrigger;
    this.handoffTrigger = null;
    if (t instanceof HTMLElement && t.isConnected) this.app.delay(() => t.focus(), 0);
  };
  private trapFocus = (ev: React.KeyboardEvent) => {
    if (ev.key !== 'Tab') return;
    const p = this.hoPanelRef.current;
    if (!p) return;
    const f = [...p.querySelectorAll<HTMLElement>('button:not([disabled]),a[href]')];
    if (!f.length) return;
    const a = f[0],
      z = f[f.length - 1];
    if (ev.shiftKey && document.activeElement === a) {
      ev.preventDefault();
      z.focus();
    } else if (!ev.shiftKey && document.activeElement === z) {
      ev.preventDefault();
      a.focus();
    }
  };
  view(he: Entry, data: Content, theme: string, isDesktop: boolean) {
    const c = this.configuration(he),
      text = 'SMSTO:' + c.number + ':' + c.phrase;
    if (c.real && this.qr?.text !== text) this.qr = { text, ...qrImage(text) };
    const reducedMotion = this.app.reducedMotion(),
      on = !!this.app.state.hoIn,
      G = this.app.state.hoGeo;
    return {
      hoPanelRef: this.hoPanelRef, hoCloseRef: this.hoCloseRef,
      real: c.real,
      theme: this.app.state.customBg && he.wallpaper ? 'wallx' : theme,
      wx: wallpaperStyle(he),
      xTop: G?.xTop || '16px',
      xLeft: G?.xLeft || 'calc(100% - 60px)',
      op: on ? 1 : 0,
      trans: reducedMotion
        ? 'opacity .2s ease'
        : on
          ? 'opacity .3s cubic-bezier(.25,.1,.25,1)'
          : 'opacity .24s cubic-bezier(.4,0,.6,1) .06s',
      cTf: on || reducedMotion ? 'none' : 'translateY(10px) scale(.97)',
      cTrans: reducedMotion
        ? 'opacity .2s ease'
        : on
          ? 'opacity .34s ease .1s, transform .5s cubic-bezier(.2,.8,.2,1) .1s'
          : 'opacity .16s ease, transform .2s cubic-bezier(.4,0,1,1)',
      showQr: isDesktop,
      agentImg: iconUrl(data, he),
      agentName: he.title, qrBg: c.real ? this.qr?.qrBg : 'none', iconSz: this.qr?.iconSz || '43.0px',
      qrAlt: 'QR code: text ' + c.phrase + ' to ' + c.display,
      smsHref: c.real ? this.smsLink(c.number, c.phrase) : '#',
      openLabel: !c.real ? 'Messages unavailable in demo' : isDesktop ? 'Text ' + he.title : 'Continue in Messages',
      launch: (ev: React.MouseEvent) => {
        ev.preventDefault();
        this.tryLaunch(c);
      },
      terms: () => this.app.navigation.openCompanion(he.id, 'terms'),
      privacy: () => this.app.navigation.openCompanion(he.id, 'privacy'),
      close: () => this.closeHandoff(),
      trap: this.trapFocus,
    } as const;
  }
  // A direct route can arrive several commits before its content and dialog refs.
  focusDialog() {
    const id = this.hoCloseRef.current ? this.app.state.handoff : null;
    if (id && id !== this.previousHandoff) this.app.delay(() => this.hoCloseRef.current?.focus(), 0);
    this.previousHandoff = id;
  }
  cancelClose() {
    this.handoffClosing = false;
    this.app.cancel(this.handoffTimer);
  }
}
