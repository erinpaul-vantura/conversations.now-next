import { iconButton } from '../shell/controls';
import { Actions } from '../conversation/Actions';
import type { Controller } from '@/site/controller';
import { Article } from '@/site/information/Article';

type CompanionProps = NonNullable<ReturnType<Controller['view']>['companion']>;
export function Companion({ desktop, info, actions, closeInfo, infoBackAria, appMinH, mHdrTop, mHdrX, mPadX }: CompanionProps) {
  const back = (
    <button type="button" onClick={closeInfo} aria-label={infoBackAria} title="Back"
      className="vt-hover-control vt-press-field vt-focus-ring"
      style={{ flex: 'none', ...iconButton, pointerEvents: desktop ? undefined : 'auto' }}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M15 5l-7 7 7 7" />
      </svg>
    </button>
  );
  return (
    <div
      style={{
        position: 'relative', height: desktop ? 'calc(100% + 12px)' : appMinH, marginTop: desktop ? '-12px' : undefined,
        minHeight: '0', background: desktop ? undefined : 'var(--bg)',
      }}>
      <section aria-labelledby="vt-info-h"
        style={{
          position: 'relative', height: desktop ? '100%' : appMinH, minHeight: '0', overflowY: 'auto',
          overscrollBehavior: 'contain', scrollbarWidth: 'thin', scrollbarColor: 'var(--line) transparent',
          background: 'transparent', padding: desktop ? '76px 48px 48px' : `calc(${mHdrTop} + 56px) ${mPadX} 40px`,
        }}>
        <Article info={info} desktop={desktop} />
      </section>
      <div
        style={{
          position: 'absolute', top: desktop ? '18px' : mHdrTop, left: desktop ? '16px' : mHdrX,
          right: desktop ? '16px' : mHdrX, zIndex: '3', display: 'flex', alignItems: 'flex-start',
          justifyContent: 'space-between', gap: desktop ? '12px' : '8px', pointerEvents: 'none',
        }}>
        {desktop ? <div style={{ pointerEvents: 'auto', display: 'flex' }}>{back}</div> : back}
        <Actions {...actions} />
      </div>
    </div>
  );
}
