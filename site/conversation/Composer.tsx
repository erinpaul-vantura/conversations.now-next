import { iconButton, tintedGlass } from '../shell/controls';
import { tint } from '@/site/shell/fades';
import type { Chat } from './conversationView';

export function Composer(composer: Chat['composer']) {
  const { desktop } = composer;
  return (
    <div data-vt-plus="1"
      style={{
        position: 'absolute', left: '0', right: '0', bottom: '0', zIndex: '4', pointerEvents: 'none',
        padding: desktop ? '8px 16px 14px' : `8px ${composer.chatX} ${composer.footPb}`,
      }}>
      <div aria-hidden="true"
        style={{
          position: 'absolute', left: '0', right: '0', top: '-28px', bottom: '0', zIndex: '-1', pointerEvents: 'none',
          opacity: 'var(--tint-fade, 1)', background: tint('top', 'bg'),
        }} />
      <div
        style={{
          position: 'relative', width: '100%', maxWidth: desktop ? '800px' : '100%', margin: '0 auto', display: 'flex',
          flexDirection: 'column', gap: '8px',
        }}>
        <button data-vt-down="1" type="button" aria-label="Scroll down" title="Scroll down" tabIndex={composer.scrollDownTab}
          aria-hidden={composer.scrollDownHidden} onClick={composer.scrollChatDown} className="vt-hover-control vt-press-field vt-focus-ring"
          style={{
            position: 'absolute', left: '50%', bottom: 'calc(100% + 10px)', ...iconButton, marginLeft: '-22px',
            opacity: composer.scrollDownOp, pointerEvents: composer.scrollDownPe, transform: composer.scrollDownTf,
            transition: 'opacity .25s ease, transform .25s ease',
          }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"
            strokeLinejoin="round" aria-hidden="true">
            <path d="M12 5v14M6 13l6 6 6-6" />
          </svg>
        </button>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <button type="button" onClick={composer.start} onMouseEnter={composer.cmpEnter} onMouseLeave={composer.cmpLeave} onFocus={composer.cmpEnter}
            onBlur={composer.cmpLeave} aria-label={composer.askLabel}
            className="vt-hover-border vt-press-light vt-focus-ring"
            style={{
              flex: '1', minWidth: '0', height: '40px', display: 'flex', alignItems: 'center', gap: '8px', padding: '0 4px 0 16px',
              borderRadius: '999px', border: '1px solid color-mix(in srgb, var(--ink) 14%, transparent)',
              ...tintedGlass, boxShadow: '0 1px 4px rgba(0,0,0,0.06)', pointerEvents: 'auto',
              color: 'var(--ink)', font: 'inherit', fontSize: '16px', textAlign: 'left', cursor: 'pointer', margin: '0',
            }}>
            <span
              style={{
                flex: '1', minWidth: '0', display: 'flex', alignItems: 'center', whiteSpace: 'nowrap', overflow: 'hidden',
                color: 'var(--muted)',
              }}>
              {composer.ask}
              <span aria-hidden="true" data-vt-caret="1"
                style={{
                  display: 'none', animation: 'vtCaret 1.1s steps(1) infinite', flex: 'none', width: '2px', height: '20px', marginLeft: '2px',
                  borderRadius: '1px', background: 'var(--accent)',
                }} />
            </span>
            <span aria-hidden="true"
              style={{
                flex: 'none', width: '32px', height: '32px', borderRadius: '50%', background: composer.cmpArrowBg, color: composer.cmpArrowInk,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'background-color .3s ease, color .3s ease',
              }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"
                strokeLinejoin="round">
                <path d="M12 19V5M6 11l6-6 6 6" />
              </svg>
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
