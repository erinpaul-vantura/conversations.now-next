import qrcode from 'qrcode-generator';

// Round the data modules only. Preserve the three square finder patterns.
export function draw(box: HTMLElement, text: string) {
  const qr = qrcode(0, 'H');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  let path = '';
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (!qr.isDark(y, x)) continue;
      const finder = (x < 7 && (y < 7 || y >= n - 7)) || (y < 7 && x >= n - 7);
      path += finder ? `M${x} ${y}h1v1h-1z` :
        `M${x + .04} ${y + .5}a.46.46 0 1 0 .92 0a.46.46 0 1 0 -.92 0`;
    }
  }
  box.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 ${n} ${n}" role="img" aria-label="QR code"><path d="${path}"/></svg>`);
}
