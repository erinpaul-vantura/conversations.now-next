import { Fragment } from 'react';
import type { Chat } from './conversationView';

export function Carousel(carousel: Chat['transcript']['carousel']) {
  const { desktop, stageRef } = carousel;
  return (
    <div role="group" aria-roledescription="carousel" aria-label="Sample cards" onKeyDown={carousel.onCardKey} onMouseEnter={carousel.navShow}
      onMouseLeave={carousel.navHide} onFocus={carousel.navShow} onBlur={carousel.navBlur}
      style={{
        alignSelf: 'flex-start', width: desktop ? 'min(268px,100%)' : `min(${carousel.cardW},100%)`, margin: '14px 0 0',
        display: carousel.cardDisp, animation: carousel.cardAnim, transformOrigin: '0 100%', flexDirection: 'column', gap: '8px',
      }}>
      <div style={{ position: 'relative', transform: carousel.deckTf, transition: carousel.deckTrans }}>
        <div ref={stageRef} onPointerDown={carousel.onPDown} onPointerMove={carousel.onPMove} onPointerUp={carousel.onPUp}
          onPointerCancel={carousel.onPUp}
          style={{
            position: 'relative', isolation: 'isolate', width: '100%', aspectRatio: '3/4', touchAction: 'pan-y',
            userSelect: 'none', WebkitUserSelect: 'none',
          }}>
          {carousel.cards.map((c, cIndex) => (
            <Fragment key={cIndex}>
              <div aria-hidden="true" style={c.style}>
                <div style={c.inner} />
              </div>
            </Fragment>
          ))}
          {carousel.lockOn && (
            <div aria-hidden="true"
              style={{
                position: 'absolute', inset: '0', zIndex: '45', display: 'flex', flexDirection: 'column', alignItems: 'center',
                justifyContent: 'center', gap: '10px', padding: '24px', boxSizing: 'border-box', pointerEvents: 'none',
                animation: 'vtIn .3s ease both',
              }}>
              <span
                style={{
                  width: '44px', height: '44px', borderRadius: '50%', background: 'rgba(255,255,255,0.22)',
                  backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
                  boxShadow: 'inset 0 0 0 0.5px rgba(255,255,255,0.3)', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', color: '#FFFFFF',
                }}>
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                  strokeLinecap="round" strokeLinejoin="round">
                  <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
                  <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
                </svg>
              </span>
              <span
                style={{
                  maxWidth: '200px', fontSize: '15px', fontWeight: '600', lineHeight: '1.3', textAlign: 'center',
                  color: '#FFFFFF', textShadow: '0 1px 10px rgba(0,0,0,0.35)',
                }}>
                {carousel.lockText}
              </span>
            </div>
          )}
          <button type="button" aria-label={carousel.cardOpenLabel} onClick={carousel.openCard} className="vt-focus-offset"
            style={{
              position: 'absolute', inset: '0', zIndex: '50', padding: '0', border: 'none', borderRadius: '7.22% / 5.42%',
              background: 'transparent', cursor: carousel.stageCursor,
            }} />
        </div>
        <button type="button" aria-label="Previous card" disabled={carousel.prevDisabled} onClick={carousel.prev}
          style={{
            position: 'absolute', top: '50%', left: '-22px', zIndex: '2', width: '44px', height: '44px', marginTop: '-22px',
            padding: '0', border: 'none', background: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', opacity: carousel.prevOpacity, pointerEvents: carousel.prevPe, transition: carousel.navTrans,
          }}>
          <span
            style={{
              width: '28px', height: '28px', borderRadius: '50%', background: 'var(--bg)', color: 'var(--ink)',
              border: '1px solid var(--line)', boxShadow: '0 1px 4px rgba(0,0,0,0.16)', display: 'flex', alignItems: 'center',
              justifyContent: 'center',
            }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"
              strokeLinejoin="round" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </span>
        </button>
        <button type="button" aria-label="Next card" disabled={carousel.nextDisabled} onClick={carousel.next}
          style={{
            position: 'absolute', top: '50%', right: '-22px', zIndex: '2', width: '44px', height: '44px', marginTop: '-22px',
            padding: '0', border: 'none', background: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', opacity: carousel.nextOpacity, pointerEvents: carousel.nextPe, transition: carousel.navTrans,
          }}>
          <span
            style={{
              width: '28px', height: '28px', borderRadius: '50%', background: 'var(--bg)', color: 'var(--ink)',
              border: '1px solid var(--line)', boxShadow: '0 1px 4px rgba(0,0,0,0.16)', display: 'flex', alignItems: 'center',
              justifyContent: 'center',
            }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"
              strokeLinejoin="round" aria-hidden="true">
              <path d="M9 5l7 7-7 7" />
            </svg>
          </span>
        </button>
      </div>
      <span aria-live="polite"
        style={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
        {carousel.cardPosLabel}
      </span>
    </div>
  );
}
