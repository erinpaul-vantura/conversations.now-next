import { tint } from '@/site/shell/fades';
import type { DirectoryModel } from './listing';
import type { viewport } from '../shell/viewport';
import { Filters } from '@/site/directory/Filters';
import { Search } from '@/site/directory/Search';
import { MoreMenu } from '@/site/directory/MoreMenu';
import { Results } from '@/site/directory/Results';

type ListFrame = Pick<ReturnType<typeof viewport>, 'directoryListH' | 'mPadX' | 'mPadTop'>;
export function Directory({ directory, frame }: { directory: DirectoryModel; frame: ListFrame }) {
  const { mListRef } = directory;
  return (
    <div ref={mListRef}
      style={{
        minHeight: frame.directoryListH, padding: `0 ${frame.mPadX}`, display: 'flex', flexDirection: 'column', gap: '12px',
      }}>
      <div
        style={{
          position: 'sticky', top: '0px', zIndex: '3', margin: '0 -' + frame.mPadX, padding: `${frame.mPadTop} ${frame.mPadX} 10px`,
        }}>
        <div aria-hidden="true"
          style={{
            position: 'absolute', left: '0', right: '0', top: '0', height: '0px', zIndex: '-1', pointerEvents: 'none',
            background: 'var(--bg)',
          }} />
        <div aria-hidden="true"
          style={{
            position: 'absolute', left: '0', right: '0', top: '0px', bottom: '0', zIndex: '-1', pointerEvents: 'none',
            opacity: 'var(--tint-fade, 1)', background: tint('bottom', 'bg'),
          }} />
        <div style={directory.tbStyle}>
          <Search {...directory.search} />
          <Filters {...directory.filters} />
        </div>
      </div>
      <Results {...directory.results} />
      <div
        style={{
          position: 'sticky', bottom: '0', zIndex: '2', margin: `auto -${frame.mPadX} 0`, padding: '10px 20px 14px',
          display: 'flex', flexDirection: 'column', gap: '8px',
        }}>
        <div aria-hidden="true"
          style={{
            position: 'absolute', left: '0', right: '0', top: '-28px', bottom: '0', zIndex: '-1', pointerEvents: 'none',
            opacity: 'var(--tint-fade, 1)', background: tint('top', 'bg'),
          }} />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
          <MoreMenu {...directory.menu} />
        </div>
      </div>
    </div>
  );
}
