import qrcode from 'qrcode-generator';
export function qrImage(text: string) {
  const q = qrcode(0, 'H');
  q.addData(text);
  q.make();
  const n = q.getModuleCount(),
    ink = '#111214',
    K = Math.ceil(n * 0.15),
    C = (n - 1) / 2;
  const inF = (x: number, y: number) =>
    (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7) || (Math.abs(x - C) <= K && Math.abs(y - C) <= K);
  let p = '';
  const D = (x: number, y: number) => x >= 0 && y >= 0 && x < n && y < n && !inF(x, y) && q.isDark(y, x),
    R = 0.38,
    F = 0.3,
    A = (k: number, ex: number, ey: number) => (k ? 'A' + R + ' ' + R + ' 0 0 1 ' + ex + ' ' + ey : '');
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++)
      if (D(x, y)) {
        const u = D(x, y - 1),
          dn = D(x, y + 1),
          l = D(x - 1, y),
          rt = D(x + 1, y),
          tl = !u && !l ? R : 0,
          tr = !u && !rt ? R : 0,
          br = !dn && !rt ? R : 0,
          bl = !dn && !l ? R : 0;
        p += 'M' + (x + tl) + ' ' + y + 'H' + (x + 1 - tr) + A(tr, x + 1, y + tr)
          + 'V' + (y + 1 - br) + A(br, x + 1 - br, y + 1) + 'H' + (x + bl) + A(bl, x, y + 1 - bl)
          + 'V' + (y + tl) + A(tl, x + tl, y) + 'Z';
      }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++)
      if (!D(x, y) && !inF(x, y))
        for (const [dx, dy] of [
          [1, 1],
          [-1, 1],
          [-1, -1],
          [1, -1],
        ]) {
          const cx = dx > 0 ? x : x + 1,
            cy = dy > 0 ? y : y + 1;
          if (D(x - dx, y) && D(x, y - dy) && D(x - dx, y - dy))
            p +=
              'M' +
              cx +
              ' ' +
              cy +
              'L' +
              (cx + dx * F) +
              ' ' +
              cy +
              'A' +
              F +
              ' ' +
              F +
              ' 0 0 ' +
              (dx * dy > 0 ? 0 : 1) +
              ' ' +
              cx +
              ' ' +
              (cy + dy * F) +
              'Z';
        }
  p = '<path d="' + p + '"/>';
  const fin = (x: number, y: number) =>
    '<rect x="' + (x + .5) + '" y="' + (y + .5) + '" width="6" height="6" rx="1.5" fill="none" stroke="' + ink +
    '" stroke-width="1"/><rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="3" height="3" rx=".8"/>';
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n + ' ' + n + '"><g fill="' + ink + '">' +
    p + fin(0, 0) + fin(n - 7, 0) + fin(0, n - 7) + '</g></svg>';
  return {
    iconSz: (((2 * K + 1) / n) * 232 - 8).toFixed(1) + 'px',
    qrBg: 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")',
  };
}
