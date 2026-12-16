import { glass } from '../shell/controls';
import type { DirectoryModel } from './listing';

export function MoreMenu(menu: DirectoryModel['menu']) {
  const { desktop, moreRef } = menu;
  const renderLink = (o: (typeof menu.platItems)[number], oIndex: number) => (
    <button key={oIndex} type="button" role="menuitem" tabIndex={-1} onClick={o.open} className="vt-hover-field vt-focus-menu"
      style={{
        flex: 'none', display: 'flex', alignItems: 'center', gap: '10px', width: '100%', minHeight: '44px',
        padding: '2px 12px 0', border: 'none', borderRadius: '10px', background: 'none', font: 'inherit',
        fontSize: desktop ? '14px' : '16px', color: 'var(--ink)', textAlign: 'left', cursor: 'pointer',
      }}>
      {o.label}
    </button>
  );
  return (
    <div data-vt-moremenu="1" style={{ position: 'relative' }}>
      <button ref={moreRef} type="button" aria-haspopup="menu" aria-expanded={menu.moreExpanded} onClick={menu.toggleMore}
        className="vt-hover-glass vt-press-field vt-focus-ring"
        style={{
          display: 'flex', alignItems: 'center', gap: '8px', minHeight: '40px', padding: '0 12px 0 16px', border: 'none',
          borderRadius: '999px', ...glass, font: 'inherit',
          fontSize: '14px', color: 'var(--ink2)', cursor: 'pointer', textAlign: 'left', transition: 'background-color .15s ease',
        }}>
        <span>More</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="5.5" cy="12" r="1.7" />
          <circle cx="12" cy="12" r="1.7" />
          <circle cx="18.5" cy="12" r="1.7" />
        </svg>
      </button>
      {menu.moreOpen && (
        <div role="menu" data-vt-menu="more" aria-label="More" onKeyDown={menu.onMenuKey}
          style={{
            position: 'absolute', zIndex: '6', left: '0', bottom: 'calc(100% + 8px)', width: '264px', maxHeight: '60vh',
            overflowY: 'auto', overscrollBehavior: 'contain', padding: '6px', borderRadius: '16px', background: 'var(--bg)',
            boxShadow: '0 12px 36px rgba(0,0,0,0.16),inset 0 0 0 1px var(--line)', display: 'flex', flexDirection: 'column',
            gap: '2px', textAlign: 'left',
          }}>
          <div role="presentation"
            style={{ flex: 'none', padding: '6px 12px 4px', fontSize: '12px', fontWeight: '500', color: 'var(--muted)' }}>
            conversations.now
          </div>
          {menu.platItems.map(renderLink)}
          <div style={{ padding: '8px 12px 6px', fontSize: '12px', lineHeight: '1.4', color: 'var(--muted)' }}>
            {'Operated by '}
            <a href="https://vantura.ai" target="_blank" rel="noopener noreferrer" className="vt-hover-link"
              style={{
                color: 'inherit', textDecoration: 'underline', textDecorationColor: 'transparent', textUnderlineOffset: '2px',
                transition: 'color .15s ease, text-decoration-color .15s ease',
              }}>
              Vantura
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
