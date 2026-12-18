import { clientById } from './clients';
import type { Content } from './content';
import type { createBrowserRoutes } from './routes';

export type Routes = ReturnType<typeof createBrowserRoutes>;
export type State = {
  bootDone: boolean; bootOut?: boolean; dirIntro: boolean; sideHidden: boolean; sideW: number; data: Content | null;
  q: string; cat: string; view: 'list' | 'grid'; menu: 'cat' | 'plus' | 'more' | null; infoPage: string | null;
  appearance: string; selId: string | null; dirView: boolean; w: number; h: number; saved: string[]; cardIdx: number; dragX: number;
  dragging: boolean; fly: { i: number; dir: number } | null; cardErr: Record<string, boolean>; navVis: boolean;
  uiSize: number; customBg: boolean; directoryLoadFailed?: boolean; chatMore?: boolean; hdrW?: number[]; hdrCtaS: number;
  pillHover?: boolean;
  play: { id: string; n: number; typing: boolean; from?: number } | null; paths: Record<string, (string | number)[]>;
  rxHide?: string | null; replyVis?: string | null; copied?: string | null; fadeH: { ct: number; cb: number; lt: number; lb: number };
  cPanel: { id: string; view: string } | null; handoff: string | null; hoIn?: boolean;
  hoPhrase?: string | null; hoGeo?: { xTop?: string; xLeft?: string };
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
  const bootDone = !routes.shouldPlayBoot();
  return {
    bootDone, dirIntro: routes.isDirectory() && bootDone, data: null,
    w: document.documentElement.clientWidth || window.innerWidth, h: window.innerHeight,
    appearance: appearance === 'system' || appearance === 'dark' ? appearance : 'light',
    sideHidden: clientById(routes.read().selId)?.defaultSidebarHidden === true || stored('side-hidden') === '1',
    ...preferences(),
    selId: null, dirView: false, q: '', cat: 'all', menu: null,
    infoPage: null, cPanel: null, handoff: null,
    play: null, paths: {}, cardIdx: 0, dragX: 0, dragging: false, fly: null, cardErr: {}, navVis: false,
    hdrCtaS: 1, fadeH: { ct: 0, cb: 0, lt: 0, lb: 0 },
  };
}

function preferences(): Pick<State, 'saved' | 'view' | 'sideW' | 'uiSize' | 'customBg'> {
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
