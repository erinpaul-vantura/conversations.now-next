import type { Controller } from '../controller';

export class Autoplay {
  constructor(private readonly app: Controller) {}
  private autoKey?: string;
  private promptCycle?: { list: string[]; qi: number; n: number; phase: 'wait' | 'type' | 'hold' | 'erase' };
  prompts: string[] = [];
  private autoDir = 0;
  private lastAuto = 0;
  private lastPromptStart = 0;
  private autoTimer?: number;
  private resumeTimer?: number;
  private promptTimer?: number;

  pauseAfterInput = () => {
    this.app.cancel(this.autoTimer);
    this.app.cancel(this.resumeTimer);
    if (this.app.state.autoOn) this.app.setState({ autoOn: false });
    if (!this.app.reducedMotion()) this.resumeTimer = this.app.delay(() => this.app.setState({ autoOn: true }, this.scheduleAdvance), 20000);
  };
  scheduleAdvance = () => {
    this.app.cancel(this.autoTimer);
    if (this.app.state.autoOn && !this.app.reducedMotion()) this.autoTimer = this.app.delay(this.autoTick, 8000);
  };
  private autoTick = () => {
    const count = this.app.cards.cardCount || 0;
    if (this.app.reducedMotion() || !this.app.state.autoOn || count < 2) return;
    if (this.app.state.handoff) return;
    if (document.hidden || !this.app.cards.stageVisible || this.app.cards.cardHovered || this.app.cards.cardFocused || this.app.state.dragging) {
      this.scheduleAdvance();
      return;
    }
    const now = performance.now();
    if (now - (this.lastPromptStart || -1e9) < 600) {
      this.app.cancel(this.autoTimer);
      this.autoTimer = this.app.delay(this.autoTick, 700);
      return;
    }
    this.lastAuto = now;
    const ci = this.app.state.cardIdx;
    if (ci >= count - 1) this.autoDir = -1;
    else if (ci <= 0) this.autoDir = 1;
    this.app.cards.stepCard(this.autoDir || 1, count, true);
    this.autoTimer = this.app.delay(this.autoTick, 8000);
  };
  // Only the scheduling collision with automatic card advance survives
  // from the prompt cycle. The composer itself always shows a fixed label.
  private startPromptCycle = () => {
    this.app.cancel(this.promptTimer);
    this.promptCycle = undefined;

    const list = this.prompts;
    if (!list.length || this.app.reducedMotion()) return;
    this.promptCycle = { list, qi: 0, n: 0, phase: 'wait' };
    this.promptTimer = this.app.delay(this.advancePromptCycle, 2500);
  };
  private advancePromptCycle = () => {
    const t = this.promptCycle;
    if (!t || document.hidden) return;
    const now = performance.now();
    if (t.phase === 'wait') {
      if (now - (this.lastAuto || -1e9) < 600) {
        this.promptTimer = this.app.delay(this.advancePromptCycle, 700);
        return;
      }
      this.lastPromptStart = now;
      t.phase = 'type';
      t.n = 0;
      this.promptTimer = this.app.delay(this.advancePromptCycle, 60);
      return;
    }
    if (t.phase === 'type') {
      const q = t.list[t.qi];
      t.n++;

      if (t.n >= q.length) {
        t.phase = 'hold';
        this.promptTimer = this.app.delay(this.advancePromptCycle, 10000);
      } else this.promptTimer = this.app.delay(this.advancePromptCycle, 75 + Math.random() * 45);
      return;
    }
    if (t.phase === 'hold') {
      t.phase = 'erase';
      this.promptTimer = this.app.delay(this.advancePromptCycle, 30);
      return;
    }
    if (t.phase === 'erase') {
      t.n--;

      if (t.n > 0) {
        this.promptTimer = this.app.delay(this.advancePromptCycle, 45);
        return;
      }
      t.qi = (t.qi + 1) % t.list.length;
      t.phase = 'wait';
      this.promptTimer = this.app.delay(this.advancePromptCycle, 900);
    }
  };
  onVisibilityChange = () => {
    if (document.hidden) {
      this.app.cancel(this.autoTimer);
      this.app.cancel(this.promptTimer);
      return;
    }
    this.scheduleAdvance();
    if (this.promptCycle) {
      this.app.cancel(this.promptTimer);
      this.promptTimer = this.app.delay(this.advancePromptCycle, 600);
    }
  };
  update() {
    const autoKey = this.app.state.data ? this.app.selectedId || '' : '';
    if (autoKey !== this.autoKey) {
      this.autoKey = autoKey;
      this.app.cancel(this.autoTimer);
      this.app.cancel(this.resumeTimer);
      this.app.cancel(this.promptTimer);
      this.promptCycle = undefined;
      if (autoKey) {
        if (!this.app.state.autoOn) this.app.setState({ autoOn: true });
        this.app.delay(() => {
          this.scheduleAdvance();
          this.startPromptCycle();
        }, 0);
      }
    }
  }
  pause() {
    this.app.cancel(this.autoTimer);
  }
}
