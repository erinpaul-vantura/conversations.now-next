import { bookingId, type Content } from './content';
import type { createBrowserRoutes } from './routes';

export type Routes = ReturnType<typeof createBrowserRoutes>;
export type State = {
  bootDone: boolean; bootOut?: boolean; bootBar?: boolean; dirIntro: boolean; sideHidden: boolean; sideW: number; data: Content | null;
  q: string; cat: string; view: string; catOpen: boolean; plusOpen: boolean; moreOpen: boolean; infoPage: string | null;
  appearance: string; selId: string | null; dirView: boolean; w: number; h: number; saved: string[]; cardIdx: number; dragX: number;
  dragging: boolean; fly: { i: number; dir: number } | null; autoOn: boolean; cardErr: Record<string, boolean>; navVis: boolean;
  uiSize: number; customBg: boolean; directoryLoadFailed?: boolean; chatMore?: boolean; hdrW?: number[]; hdrCtaS: number;
  edgeHover?: boolean; pillHover?: boolean; pillFocus?: boolean; hdrSwap?: boolean; cmpHover?: boolean;
  play: { id: string; n: number; typing: boolean; from?: number } | null; paths: Record<string, (string | number)[]>;
  rxHide?: string | null; replyVis?: string | null; copied?: string | null; fadeH: { ct: number; cb: number; lt: number; lb: number };
  cPanel: { id: string; view: string; from: unknown } | null; handoff: string | null; hoIn?: boolean;
  hoPhrase?: string | null; hoQr?: boolean; hoGeo?: { xTop?: string; xLeft?: string };
};

export function storePreference(key: string, value: string) {
  try {
    localStorage.setItem('vantura-' + key, value);
  } catch {}
}
function stored(key: string) {
  try {
    return localStorage.getItem('vantura-' + key);
  } catch {
    return null;
  }
}
export function initialState(routes: Routes): State {
  const appearance = stored('appearance');
  return {
    bootDone: !routes.shouldPlayBoot(), dirIntro: routes.isDirectory() && !routes.shouldPlayBoot(),
    // The booking homepage opens with the sidebar closed.
    sideHidden: routes.read().selId === bookingId || stored('side-hidden') === '1', sideW: 388, data: null, q: '', cat: 'all', view: 'list', catOpen: false, plusOpen: false,
    moreOpen: false, infoPage: null, appearance: appearance === 'system' || appearance === 'dark' ? appearance : 'light', selId: null,
    dirView: false, w: document.documentElement.clientWidth || window.innerWidth, h: window.innerHeight, saved: [], cardIdx: 0, dragX: 0,
    dragging: false, fly: null, autoOn: true, cardErr: {}, navVis: false, uiSize: 1, customBg: true, hdrCtaS: 1, play: null, paths: {},
    fadeH: { ct: 0, cb: 0, lt: 0, lb: 0 }, cPanel: null, handoff: null,
  };
}
export function preferences() {
  let saved: unknown;
  try {
    saved = JSON.parse(stored('saved') || '[]');
  } catch {}
  return {
    saved: Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : [],
    view: stored('view') === 'grid' ? 'grid' : 'list', sideW: parseInt(stored('side-w') || '') === 512 ? 512 : 388,
    uiSize: parseInt(stored('ui-size') || '') === 0 ? 0 : 1, customBg: stored('custom-bg') !== '0',
  };
}
