import { iconButton } from '../shell/controls';
import type { Chat } from './conversationView';

const itemStyle = {
  display: 'flex', alignItems: 'center', gap: '10px', width: '100%', minHeight: '44px', padding: '0 12px',
  border: 'none', borderRadius: '10px', background: 'none', font: 'inherit', fontSize: '15px',
  color: 'var(--ink)', textAlign: 'left', cursor: 'pointer',
} as const;

export function Actions(actions: Chat['header']['actions']) {
  return (
    <div data-vt-more="1"
      style={{ position: 'relative', pointerEvents: 'auto', display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
      <button type="button" aria-label="More actions" title="More actions" aria-haspopup="menu" aria-expanded={actions.plusExpanded}
        onClick={actions.togglePlus} className="vt-hover-control vt-press-field vt-focus-ring"
        style={{ flex: 'none', ...iconButton, pointerEvents: 'auto' }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="5.5" cy="12" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="18.5" cy="12" r="1.8" />
        </svg>
      </button>
      {actions.plusOpen && (
        <div role="menu" data-vt-menu="plus" aria-label={actions.menuLabel} onKeyDown={actions.onMenuKey}
          style={{
            position: 'absolute', zIndex: '6', padding: '6px', borderRadius: '16px', background: 'var(--bg)',
            boxShadow: '0 12px 36px rgba(0,0,0,0.16),inset 0 0 0 1px var(--line)', display: 'flex', flexDirection: 'column',
            gap: '2px', right: '0', top: 'calc(100% + 8px)', minWidth: '240px', maxWidth: 'min(300px, calc(100vw - 32px))',
            textAlign: 'left',
          }}>
          {actions.showCompanionActions && <button type="button" role="menuitem" tabIndex={-1} onClick={actions.plusSave} className="vt-hover-field vt-focus-menu"
            style={itemStyle}>
            <span style={{ display: 'flex', color: actions.saveColor }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill={actions.saveFill} stroke="currentColor" strokeWidth="1.8"
                strokeLinejoin="round" aria-hidden="true">
                <path d="M6 3.5h12v17l-6-4.2-6 4.2z" />
              </svg>
            </span>
            <span>{actions.saveMenuLabel}</span>
          </button>}
          <button type="button" role="menuitem" tabIndex={-1} onClick={actions.share} className="vt-hover-field vt-focus-menu"
            style={itemStyle}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"
              strokeLinejoin="round" aria-hidden="true" style={{ color: 'var(--ink2)' }}>
              <path d="M12 15V3.5M7.5 8L12 3.5 16.5 8" />
              <path d="M8 11H6.5A1.5 1.5 0 0 0 5 12.5v7A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-7a1.5 1.5 0 0 0-1.5-1.5H16" />
            </svg>
            <span>{actions.shareLabel}</span>
          </button>
          {actions.showCompanionActions && <>
          <div role="separator" style={{ height: '1px', margin: '5px 10px', background: 'var(--line)' }} />
          <button type="button" role="menuitem" tabIndex={-1} onClick={actions.openAbout} className="vt-hover-field vt-focus-menu"
            style={itemStyle}>
            <span>About this companion</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"
              strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none', marginLeft: 'auto', color: 'var(--muted)' }}>
              <path d="M9 5l7 7-7 7" />
            </svg>
          </button>
          </>}
        </div>
      )}
    </div>
  );
}
