import { filterGlass } from '../shell/controls';
import type { DirectoryModel } from './listing';

export function Filters(filters: DirectoryModel['filters']) {
  const { desktop, triggerRef } = filters;
  const renderCategory = (o: (typeof filters.catTop)[number], oIndex: number) => (
    <button key={oIndex} type="button" role="menuitemradio" aria-checked={o.checked} tabIndex={-1} onClick={o.select}
      className="vt-hover-field vt-focus-menu"
      style={{ flex: 'none', minHeight: desktop ? 40 : 44, background: o.bg, fontSize: desktop ? 15 : 16 }}>
      {o.bookmark && (
        <span style={{ display: 'flex', color: 'var(--ink2)' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
            strokeLinejoin="round" aria-hidden="true">
            <path d="M6 3.5h12v17l-6-4.2-6 4.2z" />
          </svg>
        </span>
      )}
      <span style={{ flex: '1', minWidth: '0' }}>{o.name}</span>
      <span style={{ display: 'flex', color: 'var(--accent)', opacity: o.checkOp }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </span>
    </button>
  );
  return (
    <div data-vt-cat="1"
      style={{
        position: 'relative', pointerEvents: desktop ? 'auto' : undefined, display: 'flex', alignItems: 'center', gap: '8px',
        flex: desktop ? 'none' : undefined, width: desktop ? filters.hdrCatW : undefined,
      }}>
      <button ref={triggerRef} type="button" aria-haspopup="menu" aria-expanded={filters.open} aria-label={'Show: ' + filters.catLabel} onClick={filters.toggle}
        style={{
          flex: '1', minWidth: '0', height: desktop ? '40px' : '44px', display: 'flex', alignItems: 'center', gap: '8px',
          padding: '0 14px 0 16px', border: 'none', borderRadius: desktop ? '20px' : '22px',
          ...filterGlass, font: 'inherit',
          fontSize: desktop ? '15px' : '16px', color: 'var(--ink)', cursor: 'pointer', textAlign: 'left',
        }}>
        <span style={{ flex: '1', minWidth: '0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {filters.catLabel}
        </span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"
          strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none', color: 'var(--ink2)' }}>
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      <div role="group" aria-label="Display"
        style={{
          flex: 'none', display: 'flex', gap: '2px', padding: '3px', borderRadius: desktop ? '20px' : '22px',
          ...filterGlass,
        }}>
        {(['list', 'grid'] as const).map(view => {
          const selected = filters.view === view;
          const size = desktop ? 34 : 38;
          return (
            <button key={view} type="button" aria-pressed={selected} aria-label={view === 'list' ? 'List view' : 'Grid view'}
              onClick={() => filters.setView(view)}
              style={{
                width: size, height: size, padding: 0, border: 'none', borderRadius: '50%', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: selected ? 'var(--soft)' : 'transparent', color: selected ? 'var(--accent-text)' : 'var(--muted)',
              }}>
              {view === 'list' ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"
                  aria-hidden="true">
                  <path d="M5 7h14M5 12h14M5 17h14" />
                </svg>
              ) : (
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"
                  aria-hidden="true">
                  <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
                  <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
                  <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
                  <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
                </svg>
              )}
            </button>
          );
        })}
      </div>
      {filters.open && (
        <div role="menu" data-vt-menu="cat" aria-label="Show conversations" onKeyDown={filters.onMenuKey}
          style={{
            left: '0', right: '0', top: 'calc(100% + 8px)', maxHeight: filters.menuMax, overflowY: 'auto',
            overscrollBehavior: 'contain',
          }}>
          {filters.catTop.map(renderCategory)}
          <div role="separator" style={{ flex: 'none' }} />
          {filters.catList.map(renderCategory)}
        </div>
      )}
    </div>
  );
}
