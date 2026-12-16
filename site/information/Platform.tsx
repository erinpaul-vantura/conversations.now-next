import { iconButton } from '../shell/controls';
import type { Controller } from '@/site/controller';
import { Article } from '@/site/information/Article';

export function Platform({ info, desktop, platRef, theme, closePlatform }: NonNullable<ReturnType<Controller['view']>['platform']>) {
  return (
    <div ref={platRef} data-vt-theme={theme}
      style={{
        position: 'fixed', inset: '0', zIndex: '95', background: 'var(--bg)', color: 'var(--ink)',
        fontFamily: "'SF Pro Text',-apple-system,BlinkMacSystemFont,system-ui,sans-serif",
      }}>
      <section aria-labelledby="vt-info-h"
        style={{
          position: 'absolute', inset: '0', overflowY: 'auto', scrollbarGutter: 'stable', overscrollBehavior: 'contain',
          padding: '80px 24px 56px', boxSizing: 'border-box',
        }}>
        <Article info={info} desktop={desktop} platform />
      </section>
      <button type="button" onClick={closePlatform} aria-label="Back" title="Back" className="vt-hover-control vt-focus-ring"
        style={{
          position: 'absolute', top: '16px', left: '16px', zIndex: '2', ...iconButton,
        }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"
          strokeLinejoin="round" aria-hidden="true">
          <path d="M15 5l-7 7 7 7" />
        </svg>
      </button>
    </div>
  );
}
