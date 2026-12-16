import type { CSSProperties } from 'react';
import type { Branch, Entry } from '../content';
import type { Controller } from '../controller';
import { bubbleStyle, type Bubble } from './bubbles';

type Message = { text: string; out?: boolean; reaction?: string; card?: string };
type Choice = { label: string; step?: number | string; phrase?: string; primary?: boolean; shimmer?: boolean };

// Numeric steps select the current answers. 'b' jumps to another root branch,
// while a deep-linked 'S' branch omits the question and most of the greeting.
export function walkFlow(e: Entry, path: (number | string)[]) {
  const { opener, branches, cta } = e.flow;
  const greeting = String(path[0]).startsWith('S') ? opener.slice(0, 1) : opener;
  const messages: Message[] = greeting.map(text => ({ text }));
  const visited = new Set<number>();
  let options = branches,
    root: Branch | undefined,
    node: Branch | undefined;
  for (const step of path) {
    const jump = typeof step === 'string',
      i = jump ? Number(step.slice(1)) : step;
    const branch = (jump ? branches : options)[i];
    if (!branch) continue;
    if (jump || options === branches) {
      root = branch;
      visited.add(i);
    }
    node = branch;
    if (!jump || !step.startsWith('S')) messages.push({ text: branch.label, out: true, reaction: branch.react });
    for (const text of branch.reply) messages.push({ text });
    if (branch.card) messages.push({ card: branch.card, text: '' });
    for (const text of branch.after ?? []) messages.push({ text });
    options = branch.options ?? [];
  }
  const choices: Choice[] = [];
  if (options.length) {
    options.forEach(({ label }, step) => choices.push({ label, step }));
    if (cta) choices.push({ label: cta, primary: true });
  } else {
    branches.forEach(({ label }, i) => {
      if (!visited.has(i)) choices.push({ label, step: 'b' + i });
    });
    choices.push({
      label: root?.final || 'Text ' + e.title, primary: true, phrase: root?.finalPhrase, shimmer: messages.some(m => m.card),
    });
  }
  return { messages, choices, node };
}

const verbs: Record<string, string> = { heart: 'loved', like: 'liked', haha: 'laughed at', bang: 'emphasized' };
export function transcript(app: Controller, e: Entry) {
  const path = app.state.paths[e.id] ?? [];
  const { messages, choices } = walkFlow(e, path);
  const cardAt = messages.map(m => !!m.card).lastIndexOf(true);
  const activeCard = messages[cardAt]?.card;
  const play = app.state.play?.id === e.id ? app.state.play : null;
  const shown = play?.n ?? messages.length,
    playing = shown < messages.length;
  const rm = app.reducedMotion(),
    animation = rm ? 'none' : 'vtIn .42s cubic-bezier(.32,.72,0,1) both';
  const typing = playing && play?.typing;
  const lastOut = messages.map(m => !!m.out).lastIndexOf(true);
  const sizes = messages.map((m, i) => ({ kind: i === cardAt ? 'card' : m.out ? 'out' : 'in', length: m.text.length }));
  function shape(i: number, out: boolean, react: boolean): Bubble {
    const hidden = i >= shown && i < messages.length;
    const previous = messages[i - 1];
    const next = i + 1 < shown ? messages[i + 1] : undefined;
    const tail = hidden || i + 1 === cardAt || (!next ? !typing || i === messages.length || out : !!next.out !== out);
    const gap = !previous || hidden ? 0 : i - 1 === cardAt || !!previous.out !== out ? 14 : 4;
    const b = bubbleStyle(out, tail, gap + (!hidden && react ? 20 : 0));
    if (hidden) b.bubble.display = 'none';
    else if (play && i >= (play.from ?? 0)) Object.assign(b.bubble, { animation, transformOrigin: out ? '100% 100%' : '0 100%' });
    return b;
  }
  const rendered = messages.map(({ text, out = false, reaction: r, card }, i) => {
    const style = shape(i, out, !!r);
    const imgStyle: CSSProperties = {
      display: 'block', width: '148px', aspectRatio: '3 / 4', borderRadius: '16px', backgroundColor: 'var(--img)',
      backgroundImage: card ? 'url("' + e.flow.cards[card].pattern.replace('{n}', '01') + '")' : 'none', backgroundSize: 'cover',
      backgroundPosition: 'center', boxShadow: '0 2px 10px rgba(0,0,0,0.18)',
    };
    if (card) {
      Object.assign(style.bubble, { padding: 0, textBox: 'normal', lineHeight: 0 });
      style.bg = { display: 'none' };
    }
    const reactStyle: CSSProperties = {
      position: 'absolute', top: '-20px', left: '-16px', width: '34px', height: '34px', pointerEvents: 'none',
    };
    if (i > cardAt && play && !rm && i >= (play.from ?? 0) && i < shown) reactStyle.animation = 'vtReact .55s cubic-bezier(.32,.72,0,1) .6s both';
    return {
      ...style, text, who: card ? e.title + ' sent a preview' : out ? 'You:' : e.title + ':', img: !!card, imgStyle,
      hasReact: !!r && !(i === lastOut && app.state.rxHide === e.id), reactLabel: r ? e.title + ' ' + verbs[r] + ' this' : '', reactStyle,
      rHeart: r === 'heart', rLike: r === 'like', rHaha: r === 'haha', rBang: r === 'bang',
    };
  });
  const dots = typing ? shape(messages.length, false, false) : null;
  if (dots) {
    const previous = messages[shown - 1];
    Object.assign(dots.bubble, {
      padding: '9px 17.5px', textBox: 'normal', animation, transformOrigin: '0 100%',
      marginTop: !previous ? '0px' : shown - 1 === cardAt || previous.out ? '14px' : '4px',
    });
  }
  const replyKey = e.id + ':conversation:' + path.length,
    vis = app.state.replyVis === replyKey || app.playback.shownReplies.has(replyKey),
    // A group revealed on an earlier visit reappears in place without its entrance.
    restored = vis && app.state.replyVis !== replyKey;
  const replies = choices.map(({ label, step, phrase, primary, shimmer }, i) => {
    const style: CSSProperties = {
      font: 'inherit',
      fontSize: '17px',
      lineHeight: '22px',
      letterSpacing: '-0.02em',
      height: '40px',
      padding: '0 14px',
      display: 'inline-flex',
      alignItems: 'center',
      whiteSpace: 'nowrap',
      boxSizing: 'border-box',
      margin: 0,
      border: 'none',
      borderRadius: '20px',
      backgroundClip: 'padding-box',
      backgroundColor: 'color-mix(in srgb, var(--bg) 85%, transparent)',
      boxShadow: 'inset 0 0 0 1.5px var(--accent)',
      color: 'var(--accent-text)',
      cursor: 'pointer',
      textAlign: 'right',
      opacity: vis ? 1 : 0,
      transform: vis || rm ? 'none' : 'translateY(10px) scale(.94)',
      transformOrigin: '100% 100%',
      pointerEvents: vis ? 'auto' : 'none',
      transition: restored
        ? 'background-color .15s ease, color .15s ease'
        : rm
        ? 'opacity .2s ease'
        : 'opacity .35s ease ' +
          i * 110 +
          'ms, transform .55s cubic-bezier(.32,.72,0,1) ' +
          i * 110 +
          'ms, background-color .15s ease, color .15s ease',
      ...(primary
        ? { gap: '6px', paddingRight: '14px', backgroundColor: 'var(--accent)', color: '#FFFFFF', fontWeight: 600, boxShadow: 'none' }
        : {}),
    };
    return {
      text: label, style, isGo: !!primary, goBounce: !!shimmer, pick: () => (step == null ? app.messages.start(e, phrase) : app.playback.chooseReply(e, step)),
    };
  });
  return {
    sizes, activeCard, welcomePre: rendered[0].text, welcomeBubble: rendered[0].bubble, welcomeBg: rendered[0].bg,
    preMessages: cardAt > 0 ? rendered.slice(1, cardAt) : [], messages: rendered.slice(Math.max(1, cardAt + 1)),
    hasBriefing: !!activeCard, cardDisp: cardAt >= shown ? 'none' : 'flex',
    cardAnim: play && !rm ? 'vtIn .5s cubic-bezier(.32,.72,0,1) both' : 'none', typing: dots, typingLabel: e.title + ' is typing',
    // Choices wait until playback has fully finished, as in the handoff.
    hasReplies: !play && !!choices.length, replyKey, replies,
  };
}
