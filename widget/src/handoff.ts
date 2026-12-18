import type { Branch, Flow } from './flow';
import { apple, byId, copyButton, el, link, runtimeConfig, sms } from './shared';

const ua = navigator.userAgent;
const inApp = /Instagram|FBAN|FBAV|LinkedInApp/.test(ua);
const phone = !inApp && (/iPhone|iPod|Android/.test(ua) || (apple && navigator.maxTouchPoints > 1));

function qr(payload: string, caption: string, hasLink = false, fallbackUrl?: string) {
  const box = el('div', 'qr'), hint = el('p', 'cap', caption);
  const image = byId('av').style.backgroundImage;
  if (image) {
    const logo = el('span', 'logo');
    logo.style.backgroundImage = image;
    box.append(logo);
  }
  const encoded = /^https?:\/\//i.test(payload) ? new URL(payload).href : payload;
  import('./qr').then(module => module.draw(box, encoded)).catch(() => {
    if (hasLink) box.remove();
    else box.replaceWith(link('Open link', fallbackUrl ?? payload));
    hint.textContent = 'QR code unavailable';
  });
  return [box, hint];
}

export function handoff(flow: Flow) {
  const { theme } = flow;
  const sheet = byId('sheet'), fallback = byId('fallback'), back = byId('back');
  const links = el('div', 'links');
  if (theme.terms) links.append(link('Terms of Use', theme.terms, ''));
  if (theme.terms && theme.privacy) links.append(' · ');
  if (theme.privacy) links.append(link('Privacy Policy', theme.privacy, ''));
  if (theme.legal) byId('disclosure').append(el('p', 'legal', theme.legal));
  if (links.childElementCount) byId('disclosure').append(links);

  let opener: HTMLElement | null, branch: Branch | undefined;
  function toggle(active: boolean) {
    byId('app').classList.toggle('handoff', active);
    byId('chat').inert = active;
    byId('close').hidden = active;
    sheet.hidden = back.hidden = !active;
    fallback.hidden = !active || !fallback.childElementCount;
    const target = active ? back : opener;
    target?.focus({ preventScroll: true });
  }
  function show(root?: Branch) {
    if (sheet.hidden) opener = document.activeElement as HTMLElement;
    branch = root;
    const end = root?.end ?? flow.end;
    const body = byId('sheetBody');
    fallback.replaceChildren();
    sheet.classList.remove('messages');
    const isMobileLayout = byId('app').classList.contains('mobile') || phone;
    if (end.type === 'text') {
      const targetUrl = runtimeConfig().targetUrl ?? ('/' + flow.id + '/t');
      const target = new URL(targetUrl, location.origin);
      if (root?.end) target.searchParams.set('b', root.key);
      const label = 'Text ' + theme.name;
      sheet.ariaLabel = label;
      fallback.append(
        copyButton('Copy ' + (end.display ?? end.number), end.number),
        copyButton('Copy “' + end.phrase + '”', end.phrase),
        link('Open text instructions', target.href),
      );
      if (isMobileLayout) {
        sheet.classList.add('messages');
        const logo = byId('av').cloneNode(true) as HTMLElement;
        logo.removeAttribute('id');
        body.replaceChildren(logo, el('h2', '', theme.name), link('Continue in Messages', inApp ? target.href : sms(end)));
      } else {
        body.replaceChildren(...qr('SMSTO:' + end.number + ':' + end.phrase, 'Scan to text from your phone', false, target.href));
        if (apple) body.append(link(label, sms(end)));
      }
    } else if (end.type === 'demo') {
      const label = end.label ?? 'Messages unavailable in demo';
      sheet.ariaLabel = label;
      const note = el('p', 'demo-note', 'This agent isn’t connected yet. Messages won’t open in demo mode.');
      const disabledBtn = el('button', 'big', label);
      disabledBtn.disabled = true;
      if (isMobileLayout) {
        sheet.classList.add('messages');
        const logo = byId('av').cloneNode(true) as HTMLElement;
        logo.removeAttribute('id');
        body.replaceChildren(note, logo, el('h2', '', theme.name), disabledBtn);
      } else {
        const box = el('div', 'demo-qr', 'No QR for demo agents');
        box.role = 'img';
        box.ariaLabel = 'QR code not available for demo agents';
        body.replaceChildren(note, box, disabledBtn);
      }
    } else if (end.type === 'qr') {
      sheet.ariaLabel = 'Scan to continue';
      body.replaceChildren(...qr(end.url, 'Scan with your phone camera', true), link('Open link', end.url));
    } else {
      const label = end.label ?? 'Open link';
      sheet.ariaLabel = label;
      body.replaceChildren(el('p', 'cap', 'Continue on the web'), link(label, end.url));
    }
    sheet.scrollTop = 0;
    toggle(true);
  }
  back.onclick = () => toggle(false);
  return { show, resize: () => { if (!sheet.hidden) show(branch); } };
}
