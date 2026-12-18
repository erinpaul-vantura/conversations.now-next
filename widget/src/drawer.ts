// Capture only the grip on the host. The iframe keeps native chat scrolling.
export function drawer(panel: HTMLElement, shade: HTMLElement, close: () => void) {
  const grip = panel.querySelector<HTMLElement>('.grip')!;
  let drag: { id: number; start: number; height: number; samples: PointerEvent[] } | undefined;

  function reset(animate = false) {
    drag = undefined;
    panel.classList.toggle('return', animate);
    shade.classList.toggle('return', animate);
    panel.style.transform = shade.style.opacity = '';
  }
  // A native fling can otherwise consume the next launcher tap on WebKit.
  grip.addEventListener('touchmove', e => {
    if (drag && e.cancelable) e.preventDefault();
  }, { passive: false });

  grip.onpointerdown = e => {
    if (!e.isPrimary || e.button) return;
    reset();
    grip.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, start: e.clientY, height: panel.offsetHeight, samples: [e] };
  };
  grip.onpointermove = e => {
    if (!drag || drag.id !== e.pointerId) return;
    const { start, height, samples } = drag;
    const distance = Math.max(0, Math.min(height, e.clientY - start));
    samples.push(e);
    while (samples.length > 1 && e.timeStamp - samples[0].timeStamp > 90) samples.shift();
    panel.style.transform = `translateY(${distance}px)`;
    shade.style.opacity = String(1 - distance / height);
  };
  grip.onpointerup = e => {
    if (!drag || drag.id !== e.pointerId) return;
    const { start, height, samples } = drag;
    if (!grip.offsetWidth || panel.offsetHeight !== height) return reset();
    const distance = e.clientY - start;
    const elapsed = e.timeStamp - samples[0].timeStamp;
    const speed = (e.clientY - samples[0].clientY) / Math.max(1, elapsed);
    drag = undefined;
    if (distance >= height * .22 || (distance > 40 && elapsed < 140 && speed > .7)) close();
    else reset(true);
  };
  grip.onpointercancel = grip.onlostpointercapture = e => {
    if (drag?.id === e.pointerId) reset(true);
  };
  return reset;
}
