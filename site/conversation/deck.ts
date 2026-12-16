import type { State } from '../state';
import type { Card } from '../content';

// The top card tracks the pointer directly. Cards below it interpolate toward their next resting positions.
export function deck(state:State, br:Card, ci:number, W:number, reduceMotion:boolean){
  const count=br.count;
  const cardSrcAt=(i:number)=>br.pattern.replace('{n}', String(i+1).padStart(2,'0'));
  const H = (W * 4) / 3,
    k = Math.min(ci, 3),
    sc = 1 - k * 0.07;
  const shift = k
    ? 7 * k + (H / 2) * sc * Math.sin((1.2 * k * Math.PI) / 180) + (W / 2) * sc * (1 - Math.cos((1.2 * k * Math.PI) / 180))
    : 0;
  const dx = state.dragX || 0,
    dragging = !!state.dragging,
    fly = state.fly;
  const sgn = dx < 0 ? 1 : -1,
    canMove = dx !== 0 && !(sgn === 1 && ci >= count - 1) && !(sgn === -1 && ci <= 0);
  const prog = Math.min(1, Math.abs(dx) / W);
  const pose = (d: number) => {
    const a = Math.min(Math.abs(d), 3),
      sg = Math.sign(d),
      sc = 1 - a * 0.07;
    return {
      x: sg * (a * 7 + ((1 - sc) * W) / 2), r: sg * a * 1.2, s: sc, o: Math.abs(d) > 3 ? 0 : 1,
      z: 30 - Math.min(Math.abs(d), 10), b: 1 - a * 0.06,
    };
  };
  const lerp = (A: ReturnType<typeof pose>, B: ReturnType<typeof pose>, t: number) => ({
    x: A.x + (B.x - A.x) * t, r: A.r + (B.r - A.r) * t, s: A.s + (B.s - A.s) * t, o: A.o + (B.o - A.o) * t, z: A.z,
    b: A.b + (B.b - A.b) * t,
  });
  const cards = Array.from({ length: count }, (_, i) => {
    const d = i - ci;
    let P;
    if (fly && fly.i === i) P = { x: -fly.dir * W * 0.72, r: -fly.dir * 10, s: 1, o: 1, z: 40, b: 1 };
    else if (d === 0 && dx) P = { x: dx, r: dx * 0.045, s: 1, o: 1, z: 40, b: 1 };
    else if (canMove) P = lerp(pose(d), pose(d - sgn), prog);
    else P = pose(d);
    const src = cardSrcAt(i),
      bg = state.cardErr[src] ? 'none' : `url("${src}")`;
    const lk = br.preview != null && i >= br.preview;
    return {
      inner: {
        position: 'absolute', inset: lk ? '-10%' : '0', backgroundImage: bg, backgroundSize: 'cover',
        backgroundPosition: 'center', filter: lk ? 'blur(14px) brightness(.8)' : 'none',
      },
      style: {
        position: 'absolute',
        inset: '0',
        overflow: 'hidden',
        borderRadius: '7.22% / 5.42%',
        backgroundColor: bg === 'none' || lk ? 'var(--img)' : 'transparent',
        boxShadow: d === 0 ? '0 8px 24px rgba(0,0,0,0.18)' : '0 2px 8px rgba(0,0,0,0.14)',
        transformOrigin: '50% 50%',
        transform: `translateX(${P.x}px) rotate(${P.r}deg) scale(${P.s})`,
        opacity: P.o,
        zIndex: P.z,
        filter: P.b < 1 ? `brightness(${P.b})` : 'none',
        transition:
          dragging || reduceMotion ? 'none' : 'transform .5s cubic-bezier(.2,.8,.2,1), opacity .3s ease, filter .3s ease',
        willChange: 'transform',
        pointerEvents: 'none',
      },
    } as const;
  });

  return {cards,deckTf:'translateX('+shift.toFixed(1)+'px)',deckTrans:reduceMotion?'none':'transform .5s cubic-bezier(.2,.8,.2,1)'};
}
