import type { CSSProperties } from 'react';
export type Bubble = { bubble: CSSProperties; bg: CSSProperties };
const widths = new WeakMap<HTMLElement, string>();
export function refitAfterFonts() {
  document.querySelectorAll<HTMLElement>('[data-vt-fit]').forEach(el => widths.delete(el));
  fitBubbles();
}
export function fitBubbles() {
  const r = document.createRange();
  document.querySelectorAll<HTMLElement>('[data-vt-fit]').forEach(el => {
    if (!el.parentElement) return;
    const ts = [...el.childNodes].filter(
      n =>
        (n.nodeType === 3 && n.textContent?.trim()) ||
        (n instanceof Element && (n.classList.contains('sc-interp') || n.tagName === 'A')),
    );
    if (!ts.length) return;
    const key = ts.map(n => n.textContent).join('') + '|' + el.parentElement.clientWidth;
    if (widths.get(el) === key) return;
    el.style.width = '';
    const meas = () => {
      let rs: DOMRect[] = [];
      ts.forEach(n => {
        r.selectNodeContents(n);
        rs = rs.concat([...r.getClientRects()].filter(x => x.width > 0));
      });
      return rs;
    };
    let rs = meas();
    if (!rs.length) return;
    widths.set(el, key);
    if (new Set(rs.map(x => Math.round(x.top))).size < 2) return;
    const sc = el.getBoundingClientRect().width / (el.offsetWidth || 1) || 1,
      cs = getComputedStyle(el),
      pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    const lines = (x: DOMRect[]) => new Set(x.map(q => Math.round(q.top))).size,
      n0 = lines(rs);
    for (let k = 0; k < 3; k++) {
      const w = (Math.max(...rs.map(x => x.right)) - Math.min(...rs.map(x => x.left))) / sc,
        nw = Math.ceil(w + pad + 1),
        prev = el.style.width;
      if (prev && Math.abs(parseFloat(prev) - nw) < 1) break;
      el.style.width = nw + 'px';
      const rs2 = meas();
      if (lines(rs2) > n0) {
        el.style.width = prev;
        break;
      }
      rs = rs2;
    }
  });
}
export function chatEnd(el: HTMLElement) {
  const max = el.scrollHeight - el.clientHeight;
  const items = [
    ...el.querySelectorAll<HTMLElement>('[data-vt-fit], [data-vt-typing], [data-vt-replies], [aria-roledescription="carousel"]'),
  ].filter(x => x.offsetParent);
  if (!items.length) return max;
  const er = el.getBoundingClientRect(),
    bottom = Math.max(...items.map(x => x.getBoundingClientRect().bottom)) - er.top + el.scrollTop;
  const btn = [...document.querySelectorAll<HTMLElement>('[data-vt-down]')].find(x => x.offsetParent);
  const bar = (btn && btn.parentElement ? btn.parentElement.getBoundingClientRect().top : er.bottom) - er.top;
  return Math.max(0, Math.min(max, Math.round(bottom - (bar - 16))));
}
export function bubbleStyle(out: boolean, tail: boolean, mt: number): Bubble {
  // Geometry from the Figma bubble (36px tall, 15px text), scaled by k to 17px text.
  const R = 20,
    k = (2 * R) / 36,
    D = +(5 * k).toFixed(2),
    G = 'linear-gradient(#000,#000)',
    C = 'radial-gradient(circle closest-side,#000 calc(100% - 0.6px),transparent 100%)',
    S = 2 * R + 'px ' + 2 * R + 'px';
  const T =
    'url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%276 46 18 14%27%3E%3Cpath d=%27M23.089 51.9554C17.5487 56.1686 13.6789 57.6564 7.48355 59.3417C6.87123 59.5082 6.4346 58.7025 6.86804 58.239C9.32176 55.6152 10.0751 52.8727 7.38541 47.2933C7.15329 46.8118 7.60174 46.2657 8.11318 46.4212L22.9004 50.9157C23.3643 51.0567 23.4749 51.662 23.089 51.9554Z%27/%3E%3C/svg%3E")';
  const L = [
    [G, `0 ${R}px`, `100% calc(100% - ${2 * R + D}px)`],
    [G, `${R}px 0`, `calc(100% - ${2 * R}px) calc(100% - ${D}px)`],
    [C, '0 0', S],
    [C, '100% 0', S],
    [C, `100% calc(100% - ${D}px)`, S],
    [C, `0 calc(100% - ${D}px)`, S],
  ];
  if (tail) L.push([T, `${+(6 * k).toFixed(2)}px 100%`, `${+(18 * k).toFixed(2)}px ${+(14 * k).toFixed(2)}px`]);
  const X = 0;
  const img = L.map(l => l[0]).join(','),
    pos = L.map(l => l[1]).join(','),
    size = L.map(l => l[2]).join(',');
  return {
    bubble: {
      position: 'relative', isolation: 'isolate', alignSelf: out ? 'flex-end' : 'flex-start', maxWidth: 'min(78%, 520px)',
      marginTop: mt + 'px', padding: '14px 14px', textBox: 'trim-both cap alphabetic', fontSize: '17px', lineHeight: '22px',
      letterSpacing: '-0.02em', whiteSpace: 'pre-line', textWrap: 'wrap', overflowWrap: 'anywhere', color: out ? '#FFFFFF' : 'var(--ink)',
      cursor: 'pointer',
    },
    bg: {
      position: 'absolute', zIndex: -1, top: 0, bottom: -D + 'px', left: out ? 0 : -X + 'px', right: out ? -X + 'px' : 0,
      transform: out ? 'scaleX(-1)' : 'none', pointerEvents: 'none', background: out ? 'var(--accent)' : 'var(--bubble)',
      backdropFilter: out ? 'none' : 'var(--bubble-blur, none)', WebkitBackdropFilter: out ? 'none' : 'var(--bubble-blur, none)',
      WebkitMaskImage: img, maskImage: img, WebkitMaskPosition: pos, maskPosition: pos, WebkitMaskSize: size, maskSize: size,
      WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat',
    },
  };
}
