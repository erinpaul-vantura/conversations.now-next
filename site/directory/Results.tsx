import type { DirectoryModel } from './listing';

type ResultsProps = DirectoryModel['results'];

function columns({ desktop, desktopDirectory, layout, view }: ResultsProps) {
  if (view === 'list') {
    if (desktop) return 'repeat(auto-fill,minmax(max(320px, calc((100% - 72px) / 4)),1fr))';
    return layout === 'tablet' ? 'repeat(2,minmax(0,1fr))' : 'minmax(0,1fr)';
  }
  if (desktop) return `repeat(auto-fill,minmax(${desktopDirectory ? 140 : 96}px,1fr))`;
  return layout === 'tablet' ? 'repeat(auto-fill,minmax(120px,1fr))' : 'repeat(3,minmax(0,1fr))';
}

export function Results(results: ResultsProps) {
  const { desktop, layout, rows, view } = results;
  const list = view === 'list';
  const avatar = desktop ? 56 : 60;
  const gap = desktop ? '4px 24px' : layout === 'tablet' ? '4px 20px' : '4px';
  return (
    <>
      <p role="status" aria-live="polite"
        className="sr-only">
        {results.resultsText}
      </p>
      {results.isEmpty && (
        <div style={{ padding: desktop ? '20px 8px' : '16px 2px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ fontSize: desktop ? '15px' : '16px', fontWeight: '600' }}>{results.emptyTitle}</div>
          <div style={{ fontSize: desktop ? '14px' : '15px', lineHeight: '1.45', color: 'var(--muted)' }}>{results.emptyText}</div>
        </div>
      )}
      <ul aria-label="Creators and brands" className={list ? 'directory-list' : 'directory-grid'}
        style={{ gridTemplateColumns: columns(results), gap: list ? gap : 4, margin: list && !desktop ? '0 -6px' : 0 }}>
        {rows.map(row => (
          <li key={row.id}>
            <button type="button" data-vt-row={row.id} aria-current={desktop ? row.current : undefined} onClick={row.open}
              className={desktop ? 'vt-hover-selection' : 'vt-press-selection'}
              style={{
                background: row.bg,
                padding: list ? (desktop ? '10px' : '10px 6px') : (desktop ? '10px 4px' : '8px 2px'),
                transition: list || !desktop ? 'background-color .12s ease' : undefined,
              }}>
              <span aria-hidden="true" className="directory-avatar"
                style={{ width: list ? avatar : desktop ? 88 : 'min(92px, 100%)', backgroundImage: row.img }} />
              {list ? (
                <>
                  <span className="directory-summary" style={{ padding: desktop ? 0 : '4px 0' }}>
                    <span className="directory-name" style={{ fontSize: desktop ? 16 : 17 }}>
                      {row.tA}<span style={{ color: 'var(--accent-text, var(--accent))' }}>{row.tB}</span>
                    </span>
                    <span className="directory-description" style={{ fontSize: desktop ? 14 : 15 }}>{row.desc}</span>
                  </span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
                    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ color: 'var(--muted)' }}>
                    <path d="M9 6l6 6-6 6" />
                  </svg>
                </>
              ) : (
                <span className="directory-name" style={{ fontSize: desktop ? 13 : 14 }}>{row.shortName}</span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
