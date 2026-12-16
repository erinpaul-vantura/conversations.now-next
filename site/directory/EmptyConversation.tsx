const preview = [
  { sent: false, maxWidth: 'min(70%, 470px)', marginTop: '0', borderRadius: '24px',
    text: 'Morning. Today’s read is a short one, about five minutes, with three ideas worth keeping and a couple of questions to think about.' },
  { sent: false, maxWidth: 'min(40%, 260px)', marginTop: '0', borderRadius: '24px 24px 24px 6px',
    text: 'Want to start?' },
  { sent: true, maxWidth: 'min(62%, 420px)', marginTop: '14px', borderRadius: '24px',
    text: 'Yes, I have a few minutes before my next call. Go for it.' },
  { sent: true, maxWidth: 'min(30%, 200px)', marginTop: '0', borderRadius: '24px 24px 6px 24px',
    text: 'Send it over' },
  { sent: false, maxWidth: 'min(66%, 440px)', marginTop: '14px', borderRadius: '24px 24px 24px 6px',
    text: 'First idea: small routines compound faster than big resolutions. The trick is making the first step easy enough that skipping it feels silly.' },
  { sent: true, maxWidth: 'min(68%, 460px)', heart:true, marginTop: '22px', borderRadius: '24px',
    text: 'That’s the opposite of how I usually do it. I go all in for a week and then drop it completely.' },
  { sent: true, maxWidth: 'min(36%, 230px)', marginTop: '0', borderRadius: '24px 24px 6px 24px',
    text: 'Any examples?' },
  { sent: false, maxWidth: 'min(58%, 400px)', marginTop: '14px', borderRadius: '24px',
    text: 'Two minutes of reading before bed. Once that sticks, it grows on its own.' },
  { sent: false, maxWidth: 'min(44%, 290px)', marginTop: '0', borderRadius: '24px 24px 24px 6px',
    text: 'Want a reminder tomorrow?' },
  { sent: true, maxWidth: 'min(34%, 220px)', marginTop: '14px', borderRadius: '24px 24px 6px 24px',
    text: 'Yes please' },
];

export function EmptyConversation() {
  return (
    <section aria-labelledby="vt-empty-h"
      style={{
        position: 'relative', height: '100%', minHeight: '0', overflow: 'hidden', display: 'flex', alignItems: 'center',
        justifyContent: 'center', padding: '40px 24px', boxSizing: 'border-box',
      }}>
      <div aria-hidden="true" inert={true}
        style={{
          position: 'absolute', inset: '0', pointerEvents: 'none', userSelect: 'none', filter: 'blur(7px)', opacity: '0.42',
        }}>
        <div
          style={{
            position: 'absolute', inset: '0', padding: '40px 16px 90px', display: 'flex', flexDirection: 'column',
            justifyContent: 'flex-end', gap: '4px', overflow: 'hidden',
          }}>
          {preview.map(({sent,maxWidth,marginTop,borderRadius,text,heart}) => (
            <div key={text} style={{
              position:'relative',flex:'none',alignSelf:sent?'flex-end':'flex-start',maxWidth,marginTop,
              padding:'12px 16px',borderRadius,background:sent?'var(--accent)':'var(--bubble)',
              color:sent?'#FFFFFF':'var(--ink)',fontSize:'16px',lineHeight:'1.45',
            }}>
              {heart && (<span
              style={{
                position: 'absolute', top: '-18px', left: '-14px', width: '32px', height: '32px', borderRadius: '50%',
                background: 'var(--bubble)', boxShadow: '0 0 0 2px var(--bg)', display: 'flex', alignItems: 'center',
                justifyContent: 'center', color: '#FF3B5C',
              }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                <path
                  d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.2 5.3 3.1 1.7-1.9 3.2-3.1 5.3-3.1 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z" />
              </svg>
            </span>)}
              {text}
            </div>
          ))}
        </div>
        <div
          style={{
            position: 'absolute', left: '0', right: '0', top: '0', height: '90px', pointerEvents: 'none',
            background: 'linear-gradient(to bottom, var(--bg) 0%, color-mix(in srgb, var(--bg) 92%, transparent) 25%, color-mix(in srgb, var(--bg) 60%, transparent) 55%, color-mix(in srgb, var(--bg) 20%, transparent) 80%, transparent 100%)',
          }} />
        <div
          style={{
            position: 'absolute', left: '0', right: '0', bottom: '0', height: '100px', pointerEvents: 'none',
            background: 'linear-gradient(to top, var(--bg) 0%, color-mix(in srgb, var(--bg) 92%, transparent) 25%, color-mix(in srgb, var(--bg) 60%, transparent) 55%, color-mix(in srgb, var(--bg) 20%, transparent) 80%, transparent 100%)',
          }} />
        <div style={{ position: 'absolute', top: '21px', left: '0', right: '0', display: 'flex', justifyContent: 'center' }}>
          <div
            style={{
              width: '150px', height: '34px', borderRadius: '17px',
              background: 'color-mix(in srgb, var(--field) 80%, transparent)',
            }} />
        </div>
        <div
          style={{
            position: 'absolute', top: '18px', right: '16px', width: '40px', height: '40px', borderRadius: '50%',
            background: 'color-mix(in srgb, var(--field) 80%, transparent)',
          }} />
        <div
          style={{
            position: 'absolute', left: '16px', right: '16px', bottom: '16px', display: 'flex', alignItems: 'center', gap: '8px',
          }}>
          <div
            style={{
              flex: 'none', width: '40px', height: '40px', borderRadius: '50%',
              background: 'color-mix(in srgb, var(--field) 80%, transparent)',
            }} />
          <div
            style={{
              flex: '1', height: '40px', borderRadius: '20px',
              border: '1px solid color-mix(in srgb, var(--ink) 14%, transparent)',
              background: 'color-mix(in srgb, var(--bg) 58%, transparent)', display: 'flex', alignItems: 'center',
              justifyContent: 'flex-end', padding: '0 4px',
            }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--accent)' }} />
          </div>
        </div>
      </div>
      <div role="dialog" aria-labelledby="vt-empty-h" aria-describedby="vt-empty-d"
        style={{
          position: 'relative', width: '100%', maxWidth: '340px', padding: '22px 20px 18px', borderRadius: '30px',
          background: 'color-mix(in srgb, var(--bg) 70%, transparent)', backdropFilter: 'blur(28px) saturate(170%)',
          WebkitBackdropFilter: 'blur(28px) saturate(170%)',
          boxShadow: 'inset 0 0 0 0.5px color-mix(in srgb, var(--ink) 10%, transparent), 0 10px 30px rgba(0,0,0,0.08)',
          display: 'flex', flexDirection: 'column', boxSizing: 'border-box',
        }}>
        <h2 id="vt-empty-h"
          style={{
            margin: '0 4px', fontSize: '18px', fontWeight: '600', letterSpacing: '-0.01em', lineHeight: '1.3',
            color: 'var(--ink)', textWrap: 'balance',
          }}>
          Welcome to conversations<span style={{ color: 'var(--accent-text, var(--accent))' }}>.now</span>
        </h2>
        <p id="vt-empty-d"
          style={{
            margin: '6px 4px 0', fontSize: '15px', lineHeight: '1.42', color: 'var(--muted)', textWrap: 'pretty',
          }}>
          Start a conversation with a creator or brand you follow. Choose a conversation from the directory on the left.
        </p>
      </div>
    </section>
  );
}
