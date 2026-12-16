import type { Controller } from '../controller';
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
  private sequence: ReturnType<typeof walkFlow>['messages'] = [];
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
  // The intro and subsequent replies share a timeline. Only newly appended
  // messages animate, and a card arrives without a typing indicator.
  private playStep(id: string, n: number, from = 0) {
    if (this.playingEntry !== id || this.app.selectedId !== id) return;
    const message = this.sequence[n];
    if (!message) {
      this.app.setState({ play: null }, from ? () => this.followChat() : undefined);
      return;
    }
    const reveal = () => {
      this.app.setState({ play: { id, n: n + 1, typing: false, from } }, () => {
        this.followChat();
        const delay = message.card && from ? 900 : this.sequence[n + 1]?.out ? 770 : 240;
        this.playTimer = this.app.delay(() => this.playStep(id, n + 1, from), delay);
      });
    };
    if (message.out || (message.card && from)) return reveal();
    const delay = message.card ? 1200 : (n === 0 ? 550 : 500) + Math.min(880, message.text.length * 11);
    this.app.setState({ play: { id, n, typing: true, from } }, () => {
      this.followChat();
      this.playTimer = this.app.delay(reveal, delay);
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
      from = this.sequence.length;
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
    this.app.cancel(this.reactionTimer);
    this.app.setState({ paths, rxHide: node.react ? id : null, play: { id, n: from + 1, typing: false, from }, ...extra }, () => {
      this.followChat();
      if (node.react) this.reactionTimer = this.app.delay(() => this.app.setState({ rxHide: null }), 770);
      this.playTimer = this.app.delay(() => this.playStep(id, from + 1, from), node.react ? 1900 : 500);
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
    const { sequence, ...story } = transcript(this.app, entry);
    this.sequence = sequence;
    return story;
  }
  dispose() {
    this.replyObserver?.disconnect();
  }
}
