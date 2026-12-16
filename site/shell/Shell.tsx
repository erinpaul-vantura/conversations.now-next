import type { Variables } from '@/site/content';
import type { Controller } from '@/site/controller';
import { Sidebar, sidebarStyle } from '@/site/directory/Sidebar';
import { Directory } from '@/site/directory/Directory';
import { Companion } from '@/site/information/Companion';
import { Platform } from '@/site/information/Platform';
import { Conversation } from '@/site/conversation/Conversation';
import { Handoff } from '@/site/handoff/Handoff';

export function Shell({ frame, sidebar, directory, conversation, companion, platform, handoff }: ReturnType<Controller['view']>) {
  const { dMainRef } = frame, { sideStripRef } = sidebar;
  const viewportStyle: Variables = {
    position: 'relative',
    width: '100%',
    minHeight: frame.frameMinH,
    '--vt-chat-viewport': frame.frameViewportH,
    '--vt-directory-zoom': frame.appZoom,
    '--vt-directory-fallback-h': frame.appMinH,
    overflow: 'clip',
  };
  const surfaceStyle: Variables = {
    isolation: 'isolate',
    transition: 'none',
    ...frame.wx,
    width: frame.appW,
    zoom: frame.appZoom,
    minHeight: frame.contentMinH,
    background: 'var(--bg)',
    color: 'var(--ink)',
    fontFamily: "'SF Pro Text',-apple-system,BlinkMacSystemFont,system-ui,sans-serif",
    borderRadius: '0',
    overflow: 'clip',
  };
  const detail = companion ? <Companion {...companion} /> : conversation && <Conversation {...conversation} />;
  return (
    <>
      {frame.bootShow && (
        <div aria-hidden="true" data-vt-theme={frame.theme} data-vt-boot-overlay="1"
          style={{
            position: 'fixed', inset: '0', zIndex: '300', colorScheme: 'light dark', background: frame.bootBg, display: 'flex',
            alignItems: 'center', justifyContent: 'center', opacity: frame.bootOp, transition: frame.bootTrans, pointerEvents: frame.bootPe,
          }} />
      )}
      <div data-vt-mobile-chat={frame.mobileChat ? '1' : '0'} data-vt-mobile-directory={frame.mobileDirectory ? frame.theme : '0'}
        style={viewportStyle}>
        <div data-vt-dir-reveal={frame.dirReveal} onAnimationEnd={frame.finishDirReveal}
          style={{ position: 'relative', zIndex: '1', marginLeft: '0px', width: frame.scrW, paddingTop: '0px' }}>
          <div data-vt-theme={frame.convTheme}
            style={surfaceStyle}>
            {frame.desktop && (
              <div style={{ display: 'flex', flexDirection: 'column', height: frame.appMinH }}>
                <div style={{ flex: 'none', height: '12px', display: 'flex' }}>
                  <div ref={sideStripRef}
                    style={sidebarStyle(sidebar)} />
                  <div style={{ flex: '1' }} />
                </div>
                <div style={{ flex: '1', minHeight: '0', display: 'flex' }}>
                  <Sidebar panel={sidebar} directory={directory} />
                  <main ref={dMainRef}
                    style={{
                      flex: '1', minWidth: '0', opacity: sidebar.mainO, transform: 'none', transition: sidebar.mainTrans, overflowY: 'auto',
                      overscrollBehavior: 'none', scrollbarWidth: 'thin', scrollbarColor: 'var(--line) transparent',
                      background: 'var(--bg)', marginTop: '-12px', paddingTop: '12px', position: 'relative',
                    }}>
                    {detail || (
                      <section className="sr-only">
                        <h2>Welcome to conversations.now</h2>
                        <p>Start a conversation with a creator or brand you follow. Choose a conversation from the directory on the left.</p>
                      </section>
                    )}
                  </main>
                </div>
              </div>
            )}
            {!frame.desktop && (
              <>
                {frame.showingList && <Directory directory={directory} frame={frame} />}
                {detail}
              </>
            )}
            {platform && <Platform {...platform} />}
            {handoff && <Handoff {...handoff} />}
          </div>
        </div>
      </div>
    </>
  );
}
