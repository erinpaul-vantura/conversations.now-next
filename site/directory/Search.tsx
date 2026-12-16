import { glass } from '../shell/controls';
import type { DirectoryModel } from './listing';

export function Search(search: DirectoryModel['search']) {
  const { desktop } = search;
  return (
    <div
      style={{
        position: 'relative', pointerEvents: desktop ? 'auto' : undefined, flex: desktop ? search.hdrSearchFlex : undefined,
        minWidth: desktop ? '0' : undefined, height: desktop ? '40px' : undefined,
      }}>
      <label htmlFor={desktop ? 'vt-q' : 'vt-mq'}
        style={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
        Search by name or topic
      </label>
      <svg width={desktop ? '16' : '17'} height={desktop ? '16' : '17'} viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="2" strokeLinecap="round" aria-hidden="true"
        style={{
          position: 'absolute', zIndex: '1', left: desktop ? '14px' : '15px', top: desktop ? '12px' : '13.5px',
          color: 'var(--muted)', pointerEvents: 'none',
        }}>
        <circle cx="11" cy="11" r="6.5" />
        <path d="M16 16l4 4" />
      </svg>
      <input id={desktop ? 'vt-q' : 'vt-mq'} type="search" autoComplete="off" placeholder="Search by name or topic" value={search.q}
        onChange={search.onQuery}
        style={{
          width: '100%', height: desktop ? '40px' : '44px', padding: desktop ? '0 38px 0 38px' : '0 44px 0 40px', border: 'none',
          borderRadius: desktop ? '20px' : '22px', ...glass, font: 'inherit',
          fontSize: desktop ? '15px' : '16px', color: 'var(--ink)',
        }} />
      {search.hasQuery && (
        <button type="button" aria-label="Clear search" onClick={search.clearQuery}
          style={{
            position: 'absolute', zIndex: '1', right: desktop ? '2px' : '0', top: '0', width: desktop ? '40px' : '44px',
            height: desktop ? '40px' : '44px', border: 'none', background: 'none', cursor: 'pointer', color: 'var(--muted)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"
            aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      )}
    </div>
  );
}
