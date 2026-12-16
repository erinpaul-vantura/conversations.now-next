import { Fragment } from 'react';
import type { article } from './articleData';

type ArticleData = ReturnType<typeof article>;

function Segments({ parts }: { parts: ArticleData['paras'][number]['segs'] }) {
  return parts.map(({ t, lk, br, href }, index) => {
    if (lk) return <a key={index} href={href} className="vt-hover-underline"
      style={{ color: 'var(--accent-text, var(--accent))', textDecoration: 'none' }}>{t}</a>;
    if (br) return <mark key={index} style={{
      padding: '1px 4px', borderRadius: '5px', background: 'color-mix(in srgb, #F5B400 22%, transparent)',
      color: 'var(--ink)', WebkitBoxDecorationBreak: 'clone', boxDecorationBreak: 'clone',
    }}>{t}</mark>;
    return t;
  });
}

export function Article({ info, desktop, platform }: { info: ArticleData; desktop: boolean; platform?: boolean }) {
  return (
    <>
      {info.isEntry && <div className="entry-placeholder" title="Entry Page" style={{ width: '100%', height: '560px' }} />}
      {!info.isEntry && (
        <div style={{ maxWidth: '640px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h1 id="vt-info-h" tabIndex={-1}
            style={{
              fontFamily: "'SF Pro Display','SF Pro Text',-apple-system,system-ui,sans-serif", margin: '12px 0 0',
              fontSize: desktop || platform ? '30px' : '26px', fontWeight: '600', letterSpacing: '-0.015em', lineHeight: '1.15',
              outline: 'none',
            }}>
            {info.title}
          </h1>
          {info.draft && (
            <span
              style={{
                alignSelf: 'flex-start', marginTop: '-6px', padding: '4px 10px', borderRadius: '999px', background: 'var(--field)',
                boxShadow: 'inset 0 0 0 0.5px var(--line)', color: 'var(--ink2)', fontSize: '12px', fontWeight: '600',
                letterSpacing: '0.01em',
              }}>
              {info.draft}
            </span>
          )}
          {info.applies && (
            <p style={{ margin: '-4px 0 0', fontSize: '14px', fontWeight: '500', color: 'var(--ink2)' }}>{info.applies}</p>
          )}
          {info.rows.length > 0 && (
            <dl
              style={{
                margin: '0', padding: '14px 16px', borderRadius: '16px', background: 'var(--field)', display: 'flex',
                flexDirection: 'column', gap: '12px',
              }}>
              {info.rows.map((r, rIndex) => (
                <Fragment key={rIndex}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <dt style={{ fontSize: '13px', fontWeight: '500', color: 'var(--ink2)' }}>{r.label}</dt>
                    <dd style={{ margin: '0', fontSize: '16px', lineHeight: '1.5', color: 'var(--ink)', textWrap: 'pretty' }}>
                      {r.href && (
                        <a href={r.href} target="_blank" rel="noopener noreferrer" className="vt-hover-underline"
                          style={{ color: 'var(--accent-text, var(--accent))', textDecoration: 'none' }}>
                          {r.value}
                        </a>
                      )}
                      <Segments parts={r.segs} />
                    </dd>
                  </div>
                </Fragment>
              ))}
            </dl>
          )}
          {info.paras.map((p, pIndex) => (
            <Fragment key={pIndex}>
              <p style={{ margin: '0', fontSize: '16px', lineHeight: '1.55', color: 'var(--ink2)', textWrap: 'pretty' }}>
                <Segments parts={p.segs} />
              </p>
            </Fragment>
          ))}
          {info.sections.map((s, sIndex) => (
            <Fragment key={sIndex}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
                {s.h && (
                  <h2
                    style={{
                      margin: '0', fontSize: '18px', fontWeight: '600', letterSpacing: '-0.01em', lineHeight: '1.3',
                      color: 'var(--ink)',
                    }}>
                    {s.h}
                  </h2>
                )}
                {s.p.map((p, pIndex) => (
                  <Fragment key={pIndex}>
                    <p style={{ margin: '0', fontSize: '16px', lineHeight: '1.55', color: 'var(--ink2)', textWrap: 'pretty' }}>
                      <Segments parts={p.segs} />
                    </p>
                  </Fragment>
                ))}
              </div>
            </Fragment>
          ))}
          {info.links.map((l, lIndex) => (
            <Fragment key={lIndex}>
              <a href={l.href} target="_blank" rel="noopener noreferrer" className="vt-hover-accent"
                style={{
                  alignSelf: 'flex-start', fontSize: '16px', color: 'var(--accent-text, var(--accent))', textDecoration: 'underline',
                  textUnderlineOffset: '2px',
                }}>
                {l.label}
              </a>
            </Fragment>
          ))}
          {info.coLinks.length > 0 && (
            <div
              style={{
                marginTop: '8px', borderRadius: '16px', background: 'var(--field)', boxShadow: 'inset 0 0 0 0.5px var(--line)',
                overflow: 'hidden', display: 'flex', flexDirection: 'column',
              }}>
              {info.coLinks.map((c, cIndex) => (
                <Fragment key={cIndex}>
                  <div style={{ borderTop: c.bt, margin: '0 16px' }} />
                  <button type="button" onClick={c.open} className="vt-hover-tint vt-focus-inset"
                    style={{
                      display: 'flex', alignItems: 'center', gap: '12px', width: '100%', minHeight: '56px', padding: '0 16px',
                      border: 'none', background: 'none', font: 'inherit', fontSize: '16px', color: 'var(--ink)', textAlign: 'left',
                      cursor: 'pointer',
                    }}>
                    <span>{c.label}</span>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
                      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
                      style={{ flex: 'none', marginLeft: 'auto', color: 'var(--muted)' }}>
                      <path d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </Fragment>
              ))}
            </div>
          )}
          {info.flags.map((f, fIndex) => (
            <Fragment key={fIndex}>
              <div role="note"
                style={{
                  display: 'flex', flexDirection: 'column', gap: '4px', padding: '14px 16px', borderRadius: '14px',
                  border: '1px dashed color-mix(in srgb, var(--ink) 24%, transparent)', fontSize: '14px', lineHeight: '1.45',
                  color: 'var(--ink2)',
                }}>
                <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--muted)' }}>To complete</span>
                <span>{f}</span>
              </div>
            </Fragment>
          ))}
        </div>
      )}
    </>
  );
}
