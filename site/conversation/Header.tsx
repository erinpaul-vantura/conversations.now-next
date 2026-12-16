import { glass, iconButton } from '../shell/controls';
import { Actions } from './Actions';
import { tint } from '@/site/shell/fades';
import type { Chat } from './conversationView';

export function Header(header: Chat['header']) {
  const { desktop, toggle, chevRef, hdrCtaRef, hdrNameRef } = header;
  return (
    <header
      style={{
        position: 'absolute', top: '0', left: '0', right: '0', zIndex: '3', pointerEvents: 'none', display: 'grid',
        gridTemplateColumns: desktop ? '96px minmax(0,1fr) 96px' : header.hdrCols, alignItems: 'start', gap: desktop ? '12px' : '8px',
        boxSizing: desktop ? 'border-box' : undefined, height: desktop ? '110px' : undefined,
        padding: desktop ? '6px 16px 0' : `${header.mHdrTop} ${header.mHdrX} 12px`,
      }}>
      <div aria-hidden="true"
        style={{ position: 'absolute', left: '0', right: '0', top: '0', bottom: '0', zIndex: '-1', pointerEvents: 'none' }}>
        <div style={{ position: 'absolute', inset: '0', opacity: 'var(--tint-fade, 1)', background: tint('bottom', 'bg') }} />
      </div>
      {desktop ? (
        <div onMouseEnter={toggle.edgeIn} onMouseLeave={toggle.edgeOut} style={{ pointerEvents: 'auto', display: 'flex', alignSelf: 'start' }}>
          {toggle.sideHid && (
            <button type="button" onClick={toggle.sideToggle} onFocus={toggle.edgeIn} onBlur={toggle.edgeOut} aria-label={toggle.sideToggleLabel}
              aria-expanded={toggle.sideExpanded} title={toggle.sideToggleTitle} className="vt-hover-control vt-press-field vt-focus-ring"
              style={{
                opacity: toggle.sideBtnOp, pointerEvents: toggle.sideBtnPe, transition: toggle.edgeTrans, flex: 'none', ...iconButton,
              }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"
                strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="4.5" width="18" height="15" rx="3.5" />
                <path d="M9.5 4.5v15" />
              </svg>
            </button>
          )}
        </div>
      ) : (
        <div>
          <button type="button" aria-label={header.backAria} onClick={header.back} className="vt-hover-control"
            style={{ flex: 'none', ...iconButton, pointerEvents: 'auto', textDecoration: 'none' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"
              strokeLinejoin="round" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
        </div>
      )}
      <div style={{ minWidth: '0', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
        <span data-vt-avatar={desktop ? '1' : undefined} aria-hidden="true"
          style={{
            visibility: desktop ? 'visible' : undefined, flex: 'none', position: 'relative', zIndex: '1',
            width: desktop ? '64px' : header.mIcon, height: desktop ? '64px' : header.mIcon, marginBottom: desktop ? '-7px' : '-6px',
            borderRadius: '50%', boxShadow: '0 1px 3px rgba(0,0,0,0.14)', backgroundColor: 'var(--img)', backgroundImage: header.img,
            backgroundSize: '104% 104%', backgroundPosition: 'center',
          }} />
        <h1
          style={{
            margin: '0', maxWidth: '100%', fontSize: '18px', fontWeight: '600',
            letterSpacing: desktop ? '-0.01em' : '-0.015em', lineHeight: '1.2',
          }}>
          <button data-vt-cta="1" type="button" aria-label={header.openLabel} title={header.pillTitle} onClick={header.start}
            onMouseEnter={header.pillEnter} onMouseLeave={header.pillLeave} onFocus={header.pillFocus} onBlur={header.pillBlur}
            className="vt-press-field vt-focus-ring vt-hit-target"
            style={{
              position: 'relative', display: 'inline-flex', alignItems: 'center', gap: '4px', maxWidth: '100%', minHeight: '38px',
              padding: '6px 12px 6px 16px', border: 'none', borderRadius: '19px', ...glass,
              pointerEvents: 'auto', color: 'var(--ink)', font: 'inherit', letterSpacing: 'inherit', textAlign: 'center',
              cursor: 'pointer', transition: header.pillTrans,
            }}>
            <span
              style={{
                display: 'grid', gridTemplateColumns: '100%', justifyItems: 'center', minWidth: '0', width: header.hdrW,
                transition: header.hdrWTrans, clipPath: 'inset(-12px 0 -12px 0)',
              }}>
              <span ref={hdrNameRef}
                style={{
                  gridArea: '1/1', whiteSpace: 'nowrap', textBox: 'trim-both cap alphabetic', paddingBlock: '1px',
                  opacity: header.hdrNameO, transform: 'none', filter: 'none', transition: header.hdrNameTrans,
                }}>
                {header.tA}
                <span style={{ color: 'var(--accent-text, var(--accent))' }}>{header.tB}</span>
              </span>
              <span ref={hdrCtaRef} aria-hidden="true"
                style={{
                  gridArea: '1/1', whiteSpace: 'nowrap', textBox: 'trim-both cap alphabetic', paddingBlock: '1px',
                  opacity: header.hdrCtaO, transform: header.hdrCtaTf, filter: 'none', transition: header.hdrCtaTrans,
                }}>
                {header.cta}
              </span>
            </span>
            <span ref={chevRef} aria-hidden="true"
              style={{ flex: 'none', display: 'flex', color: header.chevColor, transform: 'none', transition: 'transform .18s ease, color .8s ease' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"
                strokeLinejoin="round">
                <path d="M9 6l6 6-6 6" />
              </svg>
            </span>
          </button>
        </h1>
      </div>
      <Actions {...header.actions} />
    </header>
  );
}
