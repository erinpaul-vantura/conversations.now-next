import type { Deck } from './flow';
import { cloneTemplate, el } from './shared';

export function carousel(deck: Deck, cta: string, activate: () => void, reduced: boolean) {
  const row = cloneTemplate('carousel');
  const get = (selector: string) => row.querySelector<HTMLElement>(selector)!;
  const group = get('.deck'), live = get('.sr');
  const face = get('.open-card'), prev = get('.prev'), next = get('.next');
  group.ariaLabel = deck.label ?? 'Cards';
  const cards = Array.from({ length: deck.count }, (_, i) => {
    const card = el('div', 'card');
    const src = deck.pattern.replace('{n}', String(i + 1).padStart(2, '0'));
    card.style.backgroundImage = `url("${encodeURI(src)}")`;
    card.role = 'img';
    card.ariaLabel = deck.alts?.[i] ?? 'Card ' + (i + 1);
    return card;
  });
  get('.stack').prepend(...cards);
  let at = 0, direction = 1, flyTimer: number, autoTimer: number;
  function render(flying = -1) {
    const width = 268;
    cards.forEach((card, i) => {
      const delta = i - at, depth = Math.min(Math.abs(delta), 3), sign = Math.sign(delta);
      const scale = 1 - depth * .07;
      const shift = sign * (depth * 7 + (1 - scale) * width / 2);
      const fly = i === flying;
      card.ariaHidden = String(delta !== 0);
      Object.assign(card.style, {
        transform: fly ? `translateX(${sign * 72}%) rotate(${sign * 10}deg)`
          : `translateX(${shift}px) rotate(${sign * depth * 1.2}deg) scale(${scale})`,
        opacity: Math.abs(delta) > 3 ? 0 : 1,
        zIndex: fly ? 40 : 30 - depth,
        filter: delta && !fly ? `brightness(${1 - depth * .06})` : 'none',
        boxShadow: delta ? '0 2px 8px rgba(0,0,0,.14)' : '0 8px 24px rgba(0,0,0,.18)',
      });
    });
    // Keep the rotated left edge inside the message column.
    const depth = Math.min(at, 3), angle = depth * 1.2 * Math.PI / 180;
    const left = 7 * depth + width * (1 - depth * .07) * (4 / 3 * Math.sin(angle) + 1 - Math.cos(angle)) / 2;
    group.style.transform = `translateX(${left.toFixed(1)}px)`;
    prev.hidden = at === 0;
    next.hidden = at === deck.count - 1;
    live.textContent = `Card ${at + 1} of ${deck.count}`;
    face.ariaLabel = `${live.textContent}. ${deck.alts?.[at] ?? ''} ${cta}`;
  }
  function schedule(delay = 8000) {
    clearTimeout(autoTimer);
    if (reduced || deck.count < 2) return;
    autoTimer = window.setTimeout(() => {
      if (!group.isConnected) return;
      if (document.hidden || !group.offsetWidth || group.closest('[inert]') || group.matches(':hover,:focus-within')) return schedule();
      if (at === deck.count - 1) direction = -1;
      if (!at) direction = 1;
      go(direction, true);
    }, delay);
  }
  function go(step: number, auto = false) {
    schedule(auto ? 8000 : 28000);
    if (!cards[at + step]) return;
    clearTimeout(flyTimer);
    at += step;
    render(reduced ? -1 : at - step);
    if (!reduced) flyTimer = window.setTimeout(render, 190);
  }
  prev.onclick = () => go(-1);
  next.onclick = () => go(1);
  group.onkeydown = e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    go(e.key === 'ArrowLeft' ? -1 : 1);
  };
  let down: PointerEvent | undefined, swiped = false;
  face.onpointerdown = e => {
    face.setPointerCapture(e.pointerId);
    down = e;
    swiped = false;
  };
  face.onpointercancel = () => { down = undefined; };
  face.onpointerup = e => {
    if (!down || e.pointerId !== down.pointerId) return;
    const dx = e.clientX - down.clientX, dy = e.clientY - down.clientY;
    const speed = Math.abs(dx) / Math.max(1, e.timeStamp - down.timeStamp);
    down = undefined;
    swiped = Math.abs(dx) >= 6 && Math.abs(dx) >= Math.abs(dy);
    if (swiped && (Math.abs(dx) > face.offsetWidth * .22 || speed > .5)) go(dx < 0 ? 1 : -1);
  };
  face.onclick = e => { if (!swiped || !e.detail) activate(); };
  render();
  schedule();
  return row;
}
