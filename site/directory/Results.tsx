import { Fragment } from 'react';
import type { DirectoryModel } from './listing';

export function Results(results: DirectoryModel['results']) {
  const { desktop } = results;
  return (
    <>
      <p role="status" aria-live="polite"
        style={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
        {results.resultsText}
      </p>
      {results.isEmpty && (
        <div style={{ padding: desktop ? '20px 8px' : '16px 2px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ fontSize: desktop ? '15px' : '16px', fontWeight: '600' }}>{results.emptyTitle}</div>
          <div style={{ fontSize: desktop ? '14px' : '15px', lineHeight: '1.45', color: 'var(--muted)' }}>{results.emptyText}</div>
        </div>
      )}
      {results.isList && (
        <ul aria-label="Creators and brands"
          style={{
            listStyle: 'none', margin: desktop ? '0' : '0 -6px', padding: '0', display: 'grid',
            gridTemplateColumns: desktop ? results.dListCols : results.listCols, gap: desktop ? '4px 24px' : results.listGap,
          }}>
          {results.rows.map((r, rIndex) => (
            <Fragment key={rIndex}>
              <li>
                <button type="button" data-vt-row={r.id} aria-current={desktop ? r.current : undefined} onClick={r.open}
                  className={desktop ? 'vt-hover-selection' : 'vt-press-selection'}
                  style={{
                    width: '100%', display: 'grid',
                    gridTemplateColumns: desktop ? '56px minmax(0,1fr) 14px' : '60px minmax(0,1fr) 14px', alignItems: 'center',
                    columnGap: '14px', padding: desktop ? '10px 10px' : '10px 6px', border: 'none', borderRadius: '14px',
                    font: 'inherit', textAlign: 'left', cursor: 'pointer', transition: 'background-color .12s ease',
                    background: r.bg,
                  }}>
                  <span aria-hidden="true"
                    style={{
                      width: desktop ? '56px' : '60px', height: desktop ? '56px' : '60px', borderRadius: '50%',
                      backgroundColor: 'var(--img)', backgroundImage: r.img, backgroundSize: '104% 104%',
                      backgroundPosition: 'center',
                    }} />
                  <span
                    style={{
                      minWidth: '0', display: 'flex', flexDirection: 'column', gap: '2px', padding: desktop ? undefined : '4px 0',
                    }}>
                    <span
                      style={{
                        fontSize: desktop ? '16px' : '17px', fontWeight: '600', color: 'var(--ink)', whiteSpace: 'nowrap',
                        overflow: 'hidden', textOverflow: 'ellipsis',
                      }}>
                      {r.tA}
                      <span style={{ color: 'var(--accent-text, var(--accent))' }}>{r.tB}</span>
                    </span>
                    <span
                      style={{
                        fontSize: desktop ? '14px' : '15px', lineHeight: '1.35', color: 'var(--muted)', display: '-webkit-box',
                        WebkitLineClamp: '2', WebkitBoxOrient: 'vertical', overflow: 'hidden',
                      }}>
                      {r.desc}
                    </span>
                  </span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
                    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ color: 'var(--muted)' }}>
                    <path d="M9 6l6 6-6 6" />
                  </svg>
                </button>
              </li>
            </Fragment>
          ))}
        </ul>
      )}
      {results.isGrid && (
        <ul aria-label="Creators and brands"
          style={{
            listStyle: 'none', margin: '0', padding: '8px 0 0', display: 'grid',
            gridTemplateColumns: desktop ? `repeat(auto-fill,minmax(${results.dTileMin},1fr))` : results.gridCols, gap: '4px',
          }}>
          {results.rows.map((r, rIndex) => (
            <Fragment key={rIndex}>
              <li>
                <button type="button" data-vt-row={r.id} aria-current={desktop ? r.current : undefined} onClick={r.open}
                  className={desktop ? 'vt-hover-selection' : 'vt-press-selection'}
                  style={{
                    width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px',
                    padding: desktop ? '10px 4px' : '8px 2px', border: 'none', borderRadius: '14px', font: 'inherit',
                    cursor: 'pointer', background: r.bg, transition: desktop ? undefined : 'background-color .12s ease',
                  }}>
                  <span aria-hidden="true"
                    style={{
                      width: desktop ? '88px' : 'min(92px, 100%)', height: desktop ? '88px' : undefined, borderRadius: '50%',
                      backgroundColor: 'var(--img)', backgroundImage: r.img, backgroundSize: '104% 104%',
                      backgroundPosition: 'center', aspectRatio: desktop ? undefined : '1',
                    }} />
                  <span
                    style={{
                      maxWidth: '100%', fontSize: desktop ? '13px' : '14px', fontWeight: '500', color: 'var(--ink)',
                      whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                    }}>
                    {r.shortName}
                  </span>
                </button>
              </li>
            </Fragment>
          ))}
        </ul>
      )}
    </>
  );
}
