import { tint } from '@/site/shell/fades';
import type { Variables } from '@/site/content';
import type { DirectoryModel } from './listing';
import type { SidebarModel } from './sidebarMotion';
import { Filters } from '@/site/directory/Filters';
import { Search } from '@/site/directory/Search';
import { MoreMenu } from '@/site/directory/MoreMenu';
import { Results } from '@/site/directory/Results';

export function sidebarStyle(panel: SidebarModel['panel']): Variables {
  return {
    '--side': panel.dirSide,
    flex: 'none',
    width: panel.sideW,
    marginLeft: panel.sideML,
    visibility: panel.sideVis,
    transition: panel.sideTrans,
    background: 'var(--side)',
    borderRight: '1px solid var(--line)',
  };
}

export function Sidebar({ panel, directory }: { panel: SidebarModel['panel'] & { listMask: string }; directory: DirectoryModel }) {
  const { asideRef } = panel, { dListRef } = directory;
  return (
    <aside ref={asideRef} aria-label="Directory"
      style={{
        ...sidebarStyle(panel), backdropFilter: 'var(--side-blur, none)', WebkitBackdropFilter: 'var(--side-blur, none)',
        position: 'relative', overflow: 'hidden', minHeight: 0, display: 'flex', flexDirection: 'column',
      }}>
      <div
        style={{
          position: 'absolute', top: '0', left: '0', right: '0', zIndex: '3', pointerEvents: 'none', boxSizing: 'border-box',
          height: panel.hdrH, display: 'flex', flexDirection: panel.hdrDir, alignItems: panel.hdrAlign, gap: panel.hdrGap, padding: '6px 20px 12px',
        }}>
        <div aria-hidden="true"
          style={{
            position: 'absolute', left: '0', right: '0', top: '0', bottom: '0', zIndex: '-1', pointerEvents: 'none',
            opacity: 'var(--tint-fade, 1)', background: tint('bottom', 'side'),
          }} />
        <Search {...directory.search} />
        <Filters {...directory.filters} />
      </div>
      <div ref={dListRef} data-vt-scroll="1"
        style={{
          WebkitMaskImage: panel.listMask, maskImage: panel.listMask, flex: '1', minHeight: '0', overflowY: 'auto',
          overscrollBehavior: 'none', scrollbarWidth: 'thin', scrollbarColor: 'var(--line) transparent',
          padding: `${panel.hdrH} 12px 88px`, scrollPaddingTop: panel.hdrH,
        }}>
        <Results {...directory.results} />
      </div>
      <div
        style={{
          position: 'absolute', left: '0', right: '0', bottom: '0', zIndex: '3', pointerEvents: 'none', boxSizing: 'border-box',
          height: '62px', padding: `0 ${panel.dBarPr} 6px 20px`, display: 'flex', flexDirection: 'column', justifyContent: 'center',
          gap: '4px',
        }}>
        <div aria-hidden="true"
          style={{
            position: 'absolute', left: '0', right: '0', top: '-28px', bottom: '0', zIndex: '-1', pointerEvents: 'none',
            opacity: 'var(--tint-fade, 1)', background: tint('top', 'side'),
          }} />
        <div
          style={{
          pointerEvents: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px',
        }}>
          <MoreMenu {...directory.menu} />
        </div>
      </div>
      <div role="separator" aria-orientation="vertical" aria-label="Resize sidebar" aria-valuemin={panel.sideMin} aria-valuemax={panel.sideMax}
        aria-valuenow={panel.sideWNum} tabIndex={0} title="Drag to resize" onPointerDown={panel.onSideDown} onKeyDown={panel.onSideKey}
        onDoubleClick={panel.onSideReset} className="vt-hover-resize vt-focus-resize"
        style={{
          display: panel.sideSepDisp, position: 'absolute', top: '0', right: '0', bottom: '0', width: '8px', zIndex: '5',
          cursor: 'col-resize', touchAction: 'none', outline: 'none',
        }} />
    </aside>
  );
}
