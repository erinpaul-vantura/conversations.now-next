import type { Controller, Done } from '../controller';
import { createRef } from 'react';
import type { Entry } from '../content';
import { transcript, walkFlow } from './flow';
import { chatEnd } from './bubbles';

export class Playback {
  constructor(private readonly app: Controller) {}
  private replyObserver?: IntersectionObserver;
  private replyIds = new WeakMap<Element, string | null>();
  private followed = new WeakSet<HTMLElement>();
  private playingEntry: string | null = null;
  private playSequence: { kind: string; length: number }[] = [];
  private userScrolled = false;
  private followTop = 0;
  private repliesTimer?: number;
  private playTimer?: number;
  private followTimer?: number;
  private reactionTimer?: number;
  // Per session: threads whose opener already played, reply groups already revealed and each thread's scroll offset.
  private opened = new Set<string>();
  readonly shownReplies = new Set<string>();
  private threadScroll: Record<string, number> = {};
  readonly chatRef = createRef<HTMLDivElement>();

  watchReplies() {
    if (!this.replyObserver)
      this.replyObserver = new IntersectionObserver(
        entries => {
          for (const x of entries) {
            if (!x.isIntersecting) continue;
            const target = x.target,
              id = target.getAttribute('data-vt-replies');
            this.replyObserver?.unobserve(target);
            this.app.cancel(this.repliesTimer);
            this.repliesTimer = this.app.delay(() => {
              // Ignore a group from a thread switched out before its choices became visible.
              if (!id || !target.isConnected || target.getAttribute('data-vt-replies') !== id) return;
              if (!id.startsWith(this.app.selectedId + ':') || this.shownReplies.has(id)) return;
              this.shownReplies.add(id);
              this.app.setState({ replyVis: id });
            }, 300);
          }
        },
        { threshold: 0.5 },
      );
    for (const el of document.querySelectorAll<HTMLElement>('[data-vt-replies]')) {
      const id = el.getAttribute('data-vt-replies');
      if (!id || this.replyIds.get(el) === id || this.shownReplies.has(id)) continue;
      this.replyIds.set(el, id);
      this.replyObserver.unobserve(el);
      this.replyObserver.observe(el);
    }
  }
  syncPlayback() {
    const id = this.app.selectedId;
    if (!id) {
      if (this.playingEntry) {
        this.playingEntry = null;
        this.app.cancel(this.playTimer);
      }
      return;
    }
    if (this.playingEntry === id) return;
    this.playingEntry = id;
    this.userScrolled = false;
    this.followTop = 0;
    this.app.cancel(this.playTimer);
    this.app.cancel(this.followTimer);
    this.app.cancel(this.reactionTimer);
    // Returning to a thread keeps its transcript. Only the first visit plays the opener.
    if (this.opened.has(id) || this.app.state.paths[id]?.length) {
      this.opened.add(id);
      if (this.app.state.play || this.app.state.rxHide) this.app.setState({ play: null, rxHide: null });
      return;
    }
    this.opened.add(id);
    const paths = { ...this.app.state.paths, [id]: [] };
    if (this.app.reducedMotion()) {
      this.app.setState({ play: null, paths });
      return;
    }
    this.app.setState({ play: { id, n: 0, typing: false }, paths }, () => this.playStep(id, 0));
  }
  private playStep(id: string, n: number) {
    const seq = this.playSequence;
    if (this.playingEntry !== id || this.app.selectedId !== id) return;
    if (n >= seq.length) {
      this.app.setState({ play: null });
      return;
    }
    const kind = seq[n].kind,
      len = seq[n].length;
    const go = () =>
      this.app.setState({ play: { id, n: n + 1, typing: false } }, () => {
        this.followChat();
        this.playTimer = this.app.delay(() => this.playStep(id, n + 1), seq[n + 1]?.kind === 'out' ? 770 : 240);
      });
    if (kind === 'out') {
      go();
      return;
    }
    const delay = kind === 'card' ? 1200 : (n === 0 ? 550 : 500) + Math.min(880, len * 11);
    this.app.setState({ play: { id, n, typing: true } }, () => {
      this.followChat();
      this.playTimer = this.app.delay(go, delay);
    });
  }
  private followChat() {
    const el = this.chatRef.current;
    if (!el) return;
    if (!this.followed.has(el)) {
      this.followed.add(el);
      const stop = () => {
        this.userScrolled = true;
        this.followTop = 0;
      };
      el.addEventListener('wheel', stop, { passive: true, signal: this.app.signal });
      el.addEventListener('touchmove', stop, { passive: true, signal: this.app.signal });
      el.addEventListener('keydown', stop, { signal: this.app.signal });
    }
    if (this.userScrolled) return;
    const go = () => {
      if (this.userScrolled) return;
      const t = Math.max(this.followTop || 0, chatEnd(el));
      if (t <= el.scrollTop + 1) return;
      this.followTop = t;
      el.scrollTo({ top: t, behavior: 'smooth' });
    };
    this.app.frame(go);
    this.app.cancel(this.followTimer);
    this.followTimer = this.app.delay(go, 460);
  }
  chooseReply(e: Entry, step: number | string) {
    if (this.app.state.play?.id === e.id) return;
    this.app.cancel(this.playTimer);
    const id = e.id,
      from = this.playSequence.length;
    const path = [...(this.app.state.paths[id] ?? []), step],
      paths = { ...this.app.state.paths, [id]: path };
    const { node } = walkFlow(e, path);
    if (!node) return;
    const extra = node.card ? { cardIdx: 0, dragX: 0, dragging: false, fly: null } : {};
    if (this.app.reducedMotion()) {
      this.app.setState({ paths, play: null, ...extra }, () => this.followChat());
      return;
    }
    this.userScrolled = false;
    this.followTop = 0;
    const done = () => this.app.setState({ play: null }, () => this.followChat());
    const show = (n: number, typing: boolean, next: Done, ms: number) => {
      if (this.playingEntry !== id) return;
      this.app.setState({ play: { id, n, typing, from } }, () => {
        this.followChat();
        this.playTimer = this.app.delay(next, ms);
      });
    };
    function play(lines: string[], n: number, after: Done) {
      const advance = (i: number) => {
        if (i === lines.length) {
          after();
          return;
        }
        show(n + i, true, () => show(n + i + 1, false, () => advance(i + 1), 240), 500 + Math.min(880, lines[i].length * 11));
      };
      advance(0);
    }
    this.app.cancel(this.reactionTimer);
    this.app.setState({ paths, rxHide: node.react ? id : null, play: { id, n: from + 1, typing: false, from }, ...extra }, () => {
      this.followChat();
      if (node.react) this.reactionTimer = this.app.delay(() => this.app.setState({ rxHide: null }), 770);
      this.playTimer = this.app.delay(
        () =>
          play(node.reply, from + 1, () => {
            if (!node.card) {
              done();
              return;
            }
            const base = from + 2 + node.reply.length;
            show(base, false, () => play(node.after ?? [], base, done), 900);
          }),
        node.react ? 1900 : 500,
      );
    });
  }

  rememberScroll() {
    this.app.cancel(this.repliesTimer);
    const id = this.app.state.selId,
      chat = this.chatRef.current;
    if (id && chat) this.threadScroll[id] = chat.scrollTop;
  }
  restoreScroll(id: string | null) {
    const chat = this.chatRef.current;
    if (chat) chat.scrollTop = (id && this.threadScroll[id]) || 0;
  }
  prepare(entry: Entry) {
    const { sizes, ...story } = transcript(this.app, entry);
    this.playSequence = sizes;
    return story;
  }
  dispose() {
    this.replyObserver?.disconnect();
  }
}
