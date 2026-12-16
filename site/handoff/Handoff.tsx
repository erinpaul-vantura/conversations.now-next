import { iconButton } from '../shell/controls';
import type { Variables } from '@/site/content';
import type { Messages } from './messages';

export function Handoff(dialog: ReturnType<Messages['view']>) {
  const { hoPanelRef, hoCloseRef } = dialog;
  const dialogStyle: Variables = {
    '--wx-img': dialog.wx.img,
    '--wx-bg': dialog.wx.bg,
    '--wx-side': dialog.wx.side,
    '--wx-menu': dialog.wx.menu,
    position: 'fixed',
    inset: '0',
    zIndex: '100',
    background: 'var(--bg)',
    color: 'var(--ink)',
    fontFamily: "'SF Pro Text',-apple-system,BlinkMacSystemFont,system-ui,sans-serif",
    clipPath: 'none',
    opacity: dialog.op,
    transition: dialog.trans,
  };
  return (
    <div ref={hoPanelRef} role="dialog" aria-modal="true" aria-label={dialog.openLabel} onKeyDown={dialog.trap} data-vt-theme={dialog.theme}
      style={dialogStyle}>
      <div
        style={{
          position: 'absolute', left: '0px', top: '0px', right: '0', bottom: '0', overflowY: 'auto', overscrollBehavior: 'contain',
          background: 'var(--bg)', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '72px 24px 32px',
          boxSizing: 'border-box',
        }}>
        <div
          style={{
            margin: 'auto 0', width: '100%', maxWidth: '360px', display: 'flex', flexDirection: 'column', alignItems: 'center',
            gap: '24px', textAlign: 'center', opacity: dialog.op, transform: dialog.cTf, transition: dialog.cTrans,
          }}>
          {!dialog.real && (
            <p style={{ margin: '0', fontSize: '13px', lineHeight: '1.45', color: 'var(--muted)' }}>
              {"This agent isn't connected yet. The number is fictional and Messages won't open."}
            </p>
          )}
          {!dialog.showQr && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
              <span aria-hidden="true"
                style={{
                  width: '96px', height: '96px', borderRadius: '50%', backgroundColor: 'var(--img)', backgroundImage: dialog.agentImg,
                  backgroundSize: '104% 104%', backgroundPosition: 'center', boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
                }} />
              <p
                style={{ margin: '6px 0 0', fontSize: '22px', fontWeight: '600', letterSpacing: '-0.02em', color: 'var(--ink)' }}>
                {dialog.agentName}
              </p>
            </div>
          )}
          {dialog.showQr && (
            <>
              {dialog.real && (
                <>
                  <a href={dialog.smsHref} onClick={dialog.launch} aria-label={dialog.qrAlt} className="vt-focus-far"
                    style={{
                      display: 'block', cursor: 'pointer', position: 'relative', flex: 'none', width: '232px', height: '232px',
                      padding: '16px', borderRadius: '28px', backgroundColor: '#FFFFFF', backgroundImage: dialog.qrBg,
                      backgroundSize: '232px 232px', backgroundPosition: 'center', backgroundRepeat: 'no-repeat',
                      backgroundOrigin: 'content-box', boxSizing: 'content-box',
                      boxShadow: '0 1px 2px rgba(0,0,0,0.06), 0 12px 32px rgba(0,0,0,0.1)',
                    }}>
                    <span aria-hidden="true"
                      style={{
                        position: 'absolute', left: '50%', top: '50%', width: dialog.iconSz, height: dialog.iconSz,
                        transform: 'translate(-50%,-50%)', borderRadius: '50%', backgroundColor: '#FFFFFF', backgroundImage: dialog.agentImg,
                        backgroundSize: '104% 104%', backgroundPosition: 'center',
                        boxShadow: '0 0 2px rgba(0,0,0,0.12), 0 0 8px rgba(0,0,0,0.14)',
                      }} />
                  </a>
                  {dialog.showQr && (
                    <p
                      style={{ margin: '-10px 0 0', fontSize: '14px', fontWeight: '500', lineHeight: '1.35', color: 'var(--ink2)' }}>
                      Scan to text from your phone
                    </p>
                  )}
                </>
              )}
              {!dialog.real && (
                <div role="img" aria-label="QR code not available for demo agents"
                  style={{
                    flex: 'none', width: '232px', height: '232px', borderRadius: '28px',
                    border: '1.5px dashed color-mix(in srgb, var(--ink) 24%, transparent)', display: 'flex', alignItems: 'center',
                    justifyContent: 'center', fontSize: '13px', color: 'var(--muted)',
                  }}>
                  No QR for demo agents
                </div>
              )}
            </>
          )}
          <div
            style={{
              width: '100%', maxWidth: '320px', display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: '4px',
            }}>
            {dialog.real && (
              <a href={dialog.smsHref} onClick={dialog.launch} className="vt-hover-primary vt-focus-offset"
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center', height: '52px', borderRadius: '26px',
                  background: 'var(--accent)', color: '#FFFFFF', fontSize: '17px', fontWeight: '600', textDecoration: 'none',
                  cursor: 'pointer',
                }}>
                <span style={{ lineHeight: '20px' }}>{dialog.openLabel}</span>
              </a>
            )}
            {!dialog.real && (
              <button type="button" disabled aria-disabled="true"
                style={{
                  height: '52px', border: 'none', borderRadius: '26px',
                  background: 'color-mix(in srgb, var(--accent) 35%, var(--field))', color: '#FFFFFF', font: 'inherit',
                  fontSize: '17px', fontWeight: '600', cursor: 'not-allowed',
                }}>
                {dialog.openLabel}
              </button>
            )}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '2px' }}>
              <button type="button" onClick={dialog.terms} className="vt-hover-ink vt-focus-rounded"
                style={{
                  minHeight: '44px', padding: '0 6px', border: 'none', background: 'none', font: 'inherit', fontSize: '13px',
                  color: 'var(--ink2)', textDecoration: 'underline', textUnderlineOffset: '2px',
                  textDecorationColor: 'color-mix(in srgb, var(--ink2) 45%, transparent)', cursor: 'pointer',
                }}>
                Terms of Use
              </button>
              <span aria-hidden="true" style={{ fontSize: '13px', color: 'var(--ink2)' }}>
                ·
              </span>
              <button type="button" onClick={dialog.privacy} className="vt-hover-ink vt-focus-rounded"
                style={{
                  minHeight: '44px', padding: '0 6px', border: 'none', background: 'none', font: 'inherit', fontSize: '13px',
                  color: 'var(--ink2)', textDecoration: 'underline', textUnderlineOffset: '2px',
                  textDecorationColor: 'color-mix(in srgb, var(--ink2) 45%, transparent)', cursor: 'pointer',
                }}>
                Privacy Policy
              </button>
            </div>
          </div>
        </div>
      </div>
      <button ref={hoCloseRef} type="button" aria-label="Close" title="Close" onClick={dialog.close}
        className="vt-hover-control vt-focus-ring"
        style={{
          position: 'absolute', top: dialog.xTop, left: dialog.xLeft, zIndex: '2', ...iconButton,
        }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"
          aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </div>
  );
}
