import type { State } from '../state';

export type Layout = 'desktop' | 'tablet' | 'mobile';

export function viewport({ w, h, uiSize, selId, dirView, infoPage, cPanel }: State, layout: Layout) {
  const desktop = layout === 'desktop', tablet = layout === 'tablet';
  const mobileChat = !desktop && !!selId && !infoPage && !cPanel;
  const mobileDirectory = !desktop && !selId && dirView && !infoPage && !cPanel;
  const minWidth = desktop ? 1024 : 700;
  const scale = desktop ? (uiSize === 0 ? 1 : 1.12) : 1.05;
  const width = layout === 'mobile'
    ? w / Math.min(1.2, Math.max(0.9, w / (393 / 1.05)))
    : Math.max(minWidth, w) / scale;
  const appZoom = w / width, appMinH = h / appZoom + 'px';
  const directoryListH = mobileDirectory ? 'var(--vt-directory-list-h)' : appMinH;
  return {
    mobileChat, mobileDirectory, appZoom, appMinH, directoryListH, appW: width + 'px', scrW: w + 'px', frameViewportH: h + 'px',
    frameMinH: mobileChat ? '0' : mobileDirectory ? 'var(--vt-directory-frame-h)' : '100vh',
    contentMinH: mobileChat ? '0' : directoryListH, mPadX: tablet ? '32px' : '18px', mPadTop: tablet ? '20px' : '14px',
  };
}
