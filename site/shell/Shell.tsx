import type { Variables } from '@/site/content';
import type { Controller } from '@/site/controller';
import { Sidebar } from '@/site/directory/Sidebar';
import { Directory } from '@/site/directory/Directory';
import { EmptyConversation } from '@/site/directory/EmptyConversation';
import { Companion } from '@/site/information/Companion';
import { Platform } from '@/site/information/Platform';
import { Conversation } from '@/site/conversation/Conversation';
import { Handoff } from '@/site/handoff/Handoff';

export function Shell({ frame, sidebar, directory, conversation, companion, platform, handoff, empty }: ReturnType<Controller['view']>) {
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
    '--wx-img': frame.wx.img,
    '--wx-bg': frame.wx.bg,
    '--wx-side': frame.wx.side,
    '--wx-react': frame.wx.react,
    '--wx-toast': frame.wx.toast,
    '--wx-menu': frame.wx.menu,
    width: frame.appW,
    zoom: frame.appZoom,
    minHeight: frame.contentMinH,
    background: 'var(--bg)',
    color: 'var(--ink)',
    fontFamily: "'SF Pro Text',-apple-system,BlinkMacSystemFont,system-ui,sans-serif",
    borderRadius: '0',
    overflow: 'clip',
  };
  const stripStyle: Variables = {
    '--side': sidebar.dirSide,
    flex: 'none',
    width: sidebar.sideW,
    marginLeft: sidebar.sideML,
    visibility: sidebar.sideVis,
    transition: sidebar.sideTrans,
    background: 'var(--side)',
    borderRight: '1px solid var(--line)',
  };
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
                    style={stripStyle} />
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
                    {companion && <Companion {...companion} />}
                    {conversation && <Conversation {...conversation} />}
                    {empty && <EmptyConversation />}
                  </main>
                </div>
              </div>
            )}
            {!frame.desktop && (
              <>
                {frame.showingList && <Directory directory={directory} frame={frame} />}
                {companion && <Companion {...companion} />}
                {conversation && <Conversation {...conversation} />}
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
