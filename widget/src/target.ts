import { byId, copyButton, el, link, loadFlow, params, sms } from './shared';

const heading = byId('h');
const sub = byId('p');
const actions = byId('a');
const avatar = byId('av');
const disclosure = byId('disclosure');

loadFlow().then(({ branches, end, theme }) => {
  const root = document.documentElement;
  root.dataset.scheme = theme.scheme ?? 'wall';
  if (theme.tint && CSS.supports('color', theme.tint)) root.style.setProperty('--tint', theme.tint);
  if (theme.wallpaper && /\.(png|jpe?g|webp|svg)(?:[?#]|$)/i.test(theme.wallpaper)) {
    root.style.setProperty('--wall', `url("${encodeURI(theme.wallpaper)}")`);
  }
  if (theme.avatar && /\.(png|jpe?g|webp|svg)(?:[?#]|$)/i.test(theme.avatar)) {
    avatar.style.backgroundImage = `url("${encodeURI(theme.avatar)}")`;
    avatar.hidden = false;
  } else {
    avatar.classList.add('txt');
    avatar.textContent = theme.avatar || theme.name[0];
    avatar.hidden = false;
  }

  const branch = branches.find(b => b.key === params.get('b'));
  if (params.has('b') && !branch) throw Error('Unknown branch');
  const action = branch?.end ?? end;

  heading.textContent = theme.name;
  if (action.type === 'text') {
    sub.textContent = 'Continue in Messages with “' + action.phrase + '” ready to send.';
    const secondary = el('div', 'secondary');
    secondary.append(
      copyButton('Copy number', action.number),
      copyButton('Copy message', action.phrase),
    );
    actions.append(link('Continue in Messages', sms(action), 'btn primary'), secondary);
  } else if (action.type === 'demo') {
    sub.textContent = 'This agent isn’t connected to Messages yet.';
    const disabled = el('button', 'btn primary', action.label ?? 'Messages unavailable in demo');
    disabled.disabled = true;
    actions.append(disabled);
  } else {
    sub.textContent = 'Continue on the web.';
    const next = link(action.label ?? 'Continue', action.url, 'btn primary');
    next.target = '_self';
    actions.append(next);
  }

  if (theme.legal) disclosure.append(el('p', 'legal', theme.legal));
  const links = el('div', 'links');
  if (theme.terms) links.append(link('Terms of Use', theme.terms, ''));
  if (theme.terms && theme.privacy) links.append(' · ');
  if (theme.privacy) links.append(link('Privacy Policy', theme.privacy, ''));
  if (links.childElementCount) disclosure.append(links);
}).catch(() => {
  avatar.hidden = true;
  heading.textContent = 'This link is not valid';
  sub.textContent = 'Check the link or scan the QR code again.';
});
