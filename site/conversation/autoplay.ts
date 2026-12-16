import type { Controller } from '../controller';

export class Autoplay {
  constructor(private readonly app: Controller) {}
  private entryId: string | null = null;
  private direction = 1;
  private autoTimer?: number;
  private resumeTimer?: number;
  private promptTimer?: number;
  private promptIndex = 0;
  private promptDue = 0;
  private remaining = 0;
  private lastAuto = -Infinity;
  private lastPromptStart = -Infinity;

  pauseAfterInput() {
    this.pause();
    this.app.cancel(this.resumeTimer);
    this.resumeTimer = this.app.delay(() => {
      this.resumeTimer = undefined;
      this.scheduleAdvance();
    }, 20000);
  }
  pause() {
    this.app.cancel(this.autoTimer);
  }
  scheduleAdvance(delay = 8000) {
    this.pause();
    if (this.resumeTimer === undefined && !this.app.reducedMotion()) {
      this.autoTimer = this.app.delay(this.autoTick, delay);
    }
  }
  private autoTick = () => {
    const { cards, state } = this.app;
    if (this.app.reducedMotion() || state.handoff || cards.cardCount < 2) return;
    if (document.hidden || !cards.stageVisible || cards.cardHovered || cards.cardFocused || state.dragging) {
      return this.scheduleAdvance();
    }
    const now = performance.now();
    if (now - this.lastPromptStart < 600) return this.scheduleAdvance(700);
    this.lastAuto = now;
    if (state.cardIdx >= cards.cardCount - 1) this.direction = -1;
    else if (state.cardIdx <= 0) this.direction = 1;
    cards.stepCard(this.direction, cards.cardCount, true);
    this.scheduleAdvance();
  };
  // Keep the original carousel cadence without running the old typing animation.
  // Only the start of each prompt affects the next card advance.
  private schedulePrompt(delay: number) {
    this.app.cancel(this.promptTimer);
    const prompts = this.app.state.data?.entries.find(e => e.id === this.entryId)?.prompts;
    if (!prompts?.length || this.app.reducedMotion()) return;
    this.promptDue = performance.now() + delay;
    this.promptTimer = this.app.delay(() => {
      if (document.hidden) return;
      const now = performance.now();
      if (now - this.lastAuto < 600) return this.schedulePrompt(700);
      this.lastPromptStart = now;
      const length = prompts[this.promptIndex].length;
      this.promptIndex = (this.promptIndex + 1) % prompts.length;
      // First character, hold, first deletion, then the pause before the next prompt.
      let duration = 60 + 10000 + 30 + 900;
      for (let i = 1; i < length; i++) duration += Math.floor(75 + Math.random() * 45) + 45;
      this.schedulePrompt(duration);
    }, delay);
  }
  onVisibilityChange = () => {
    if (document.hidden) {
      this.pause();
      this.app.cancel(this.promptTimer);
      this.remaining = Math.max(0, this.promptDue - performance.now());
    } else {
      this.scheduleAdvance();
      this.schedulePrompt(600 + this.remaining);
    }
  };
  update() {
    if (this.entryId === this.app.selectedId) return;
    this.entryId = this.app.selectedId;
    this.pause();
    this.app.cancel(this.resumeTimer);
    this.app.cancel(this.promptTimer);
    this.resumeTimer = undefined;
    this.promptIndex = 0;
    if (!this.entryId) return;
    this.scheduleAdvance();
    this.schedulePrompt(2500);
  }
}
