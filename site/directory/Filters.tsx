import { filterGlass } from '../shell/controls';
import type { DirectoryModel } from './listing';

export function Filters(filters: DirectoryModel['filters']) {
  const { desktop } = filters;
  const renderCategory = (o: (typeof filters.catTop)[number], oIndex: number) => (
    <button key={oIndex} type="button" role="menuitemradio" aria-checked={o.checked} tabIndex={-1} onClick={o.select}
      className="vt-hover-field vt-focus-menu"
      style={{
        flex: 'none', display: 'flex', alignItems: 'center', gap: '10px', width: '100%',
        minHeight: desktop ? '40px' : '44px', padding: '0 12px', border: 'none', borderRadius: '10px', background: o.bg,
        font: 'inherit', fontSize: desktop ? '15px' : '16px', color: 'var(--ink)', textAlign: 'left', cursor: 'pointer',
      }}>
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
      <button type="button" aria-haspopup="menu" aria-expanded={filters.catExpanded} aria-label={filters.catAria} onClick={filters.toggleCat}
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
        <button type="button" aria-pressed={filters.listPressed} aria-label="List view" onClick={filters.setList}
          style={{
            width: desktop ? '34px' : '38px', height: desktop ? '34px' : '38px', padding: '0', border: 'none', borderRadius: '50%',
            background: filters.listBg, color: filters.listColor, display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
          }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"
            aria-hidden="true">
            <path d="M5 7h14M5 12h14M5 17h14" />
          </svg>
        </button>
        <button type="button" aria-pressed={filters.gridPressed} aria-label="Grid view" onClick={filters.setGrid}
          style={{
            width: desktop ? '34px' : '38px', height: desktop ? '34px' : '38px', padding: '0', border: 'none', borderRadius: '50%',
            background: filters.gridBg, color: filters.gridColor, display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
          }}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"
            aria-hidden="true">
            <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
            <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
            <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
            <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
          </svg>
        </button>
      </div>
      {filters.catOpen && (
        <div role="menu" data-vt-menu="cat" aria-label="Show conversations" onKeyDown={filters.onMenuKey}
          style={{
            position: 'absolute', zIndex: '6', padding: '6px', borderRadius: '16px', background: 'var(--bg)',
            boxShadow: '0 12px 36px rgba(0,0,0,0.16),inset 0 0 0 1px var(--line)', display: 'flex', flexDirection: 'column',
            gap: '2px', left: '0', right: '0', top: 'calc(100% + 8px)', maxHeight: filters.menuMax, overflowY: 'auto',
            overscrollBehavior: 'contain',
          }}>
          {filters.catTop.map(renderCategory)}
          <div role="separator" style={{ flex: 'none', height: '1px', margin: '5px 10px', background: 'var(--line)' }} />
          {filters.catList.map(renderCategory)}
        </div>
      )}
    </div>
  );
}
