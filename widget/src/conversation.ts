import type { Branch, Flow, Reply } from './flow';
import { carousel } from './deck';
import { ARROW, reactions } from './icons';
import { byId, cloneTemplate, el, link } from './shared';

export function conversation(flow: Flow, show: (root?: Branch) => void) {
  const chat = byId('chat'), spacer = el('div', 'spacer');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const visited = new Set<Branch>();
  let root: Branch | undefined, timer: number;
  let mobile = false;

  function fade() {
    chat.classList.toggle('more-below', chat.scrollTop + chat.clientHeight < chat.scrollHeight - spacer.offsetHeight - 6);
  }
  function latest() {
    const item = spacer.previousElementSibling as HTMLElement | null;
    if (!item) return;
    const top = item.offsetTop + item.offsetHeight + parseFloat(getComputedStyle(chat).paddingBottom) - chat.clientHeight;
    if (top > chat.scrollTop) chat.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
    fade();
  }
  chat.onscroll = fade;
  new ResizeObserver(latest).observe(chat);
  document.fonts.ready.then(latest);
  function add(node: HTMLElement) {
    chat.insertBefore(node, spacer);
    latest();
    return node;
  }
  function wording(raw: string) {
    const text = mobile && Object.hasOwn(flow.mobileCopy, raw) ? flow.mobileCopy[raw] : raw;
    return text.length > 24 ? text.replace(/ (\S+)\s*$/, '\u00a0$1') : text;
  }
  function bubble(text?: string, reply?: Reply) {
    const row = el('div', reply ? 'row out' : 'row in');
    const body = el('div', 'b');
    if (text === undefined) {
      body.classList.add('typing');
      body.innerHTML = '<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>';
      body.ariaLabel = flow.theme.name + ' is typing';
    } else {
      body.dataset.text = text;
      body.textContent = wording(text);
    }
    const react = reply?.react;
    if (react) {
      row.classList.add('reacted');
      const icon = el('span', 'rx');
      icon.innerHTML = reactions[react];
      icon.role = 'img';
      icon.ariaLabel = flow.theme.name + ' reacted: ' + react;
      body.append(icon);
    }
    row.append(body);
    return add(row);
  }

  function choices(options?: Reply[]) {
    const wrap = cloneTemplate('replies'), chips = wrap.querySelector('.chips')!;
    function append(chip: HTMLElement) {
      chip.style.animationDelay = chips.childElementCount * 110 + 'ms';
      chips.append(chip);
    }
    const available: (Reply | Branch)[] = options?.length ? options : flow.branches.filter(b => !visited.has(b));
    for (const node of available) {
      const button = el('button', 'chip', node.label);
      button.onclick = () => {
        if ('key' in node) {
          root = node;
          visited.add(node);
        }
        // Preserve the scroll position while replies replace the choices.
        spacer.style.transition = 'none';
        spacer.style.height = wrap.offsetHeight + 16 + 'px';
        wrap.remove();
        play(node);
      };
      append(button);
    }
    const end = root?.end ?? flow.end;
    const label = root?.final ?? flow.cta;
    const primary = end.type === 'link' ? link(label, end.url, 'chip primary') : el('button', 'chip primary', label);
    if (end.type !== 'link') primary.onclick = () => show(root);
    primary.insertAdjacentHTML('beforeend', ARROW);
    append(primary);
    add(wrap);
    spacer.style.transition = '';
    spacer.style.height = '0px';
  }

  function* say(messages: Reply['reply'], opening = false) {
    const lines = typeof messages === 'string' ? [messages] : messages ?? [];
    for (const [i, text] of lines.entries()) {
      const dots = reduced ? null : bubble();
      yield (opening && !i ? 550 : 500) + Math.min(880, text.length * 11);
      dots?.remove();
      bubble(text);
      yield 240;
    }
  }
  function* turn(node?: Reply) {
    if (node) {
      bubble(node.label, node);
      yield node.react ? 1900 : 500;
      yield* say(node.reply);
      if (node.card) {
        const branch = root;
        add(carousel(flow.cards[node.card], flow.cta, () => show(branch), reduced));
        yield 900;
      }
      yield* say(node.after);
    } else {
      yield 450;
      yield* say(flow.opener, true);
    }
    yield 300;
    choices(node?.options);
  }
  // Only one pending step. Restart discards the old iterator and its timer.
  function play(node?: Reply) {
    clearTimeout(timer);
    const steps = turn(node);
    function advance() {
      const step = steps.next();
      if (!step.done) timer = window.setTimeout(advance, reduced ? 0 : step.value);
    }
    advance();
  }
  function restart() {
    visited.clear();
    root = undefined;
    spacer.style.height = '0px';
    chat.replaceChildren(spacer);
    chat.scrollTop = 0;
    play();
  }
  function layout(narrow: boolean) {
    mobile = narrow;
    for (const b of chat.querySelectorAll<HTMLElement>('.b[data-text]')) {
      b.firstChild!.nodeValue = wording(b.dataset.text!);
    }
    latest();
  }
  return { restart, layout, start: () => show(root) };
}
