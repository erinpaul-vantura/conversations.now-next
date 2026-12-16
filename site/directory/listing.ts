import { storePreference } from '../state';
import type { Controller } from '../controller';
import { createRef } from 'react';
import { type Entry, iconUrl, splitTitle } from '../content';

export class Listing {
  constructor(private readonly app: Controller) {}
  readonly dListRef = createRef<HTMLDivElement>();

  toggleSave(id: string) {
    const saved = this.app.state.saved.includes(id) ? this.app.state.saved.filter(x => x !== id) : [...this.app.state.saved, id];
    this.app.setState({ saved });
    storePreference('saved', JSON.stringify(saved));
  }

  view(layout: string, desktopDirectory: boolean, appMinH: string) {
    const isDesktop = layout === 'desktop', selectedId = this.app.selectedId;
    const { data: d, q, cat, view, catOpen, saved } = this.app.state;
    const entries = d?.entries ?? [];
    const cats = d?.categories ?? [];
    const catOf = (id: string) => cats.find(c => c.id === id) || { name: '' };
    const byId = (id: string) => entries.find(e => e.id === id);
    const featured = d?.featured ?? [];
    const ordered = [
      ...entries.filter(e => e.pinned),
      ...featured.map(byId).filter((x): x is Entry => !!x && !x.pinned),
      ...entries.filter(e => !e.pinned && !featured.includes(e.id)),
    ];
    const ql = q.trim().toLowerCase();
    const matchQ = (e: Entry) =>
      !ql || [e.title, e.publisher, e.description, e.shortDescription, catOf(e.category).name].join(' ').toLowerCase().includes(ql);
    const pool = cat === 'saved' ? saved.map(byId).filter((x): x is Entry => !!x) : ordered;
    const shown = pool.filter(matchQ).filter(e => cat === 'all' || cat === 'saved' || e.category === cat);
    const catLabel = cat === 'all' ? 'All conversations' : cat === 'saved' ? 'Saved' : catOf(cat).name || 'All conversations';
    const categoryOption = (id: string, name: string, bookmark: boolean) => {
      const on = cat === id;
      return {
        name,
        bookmark,
        checked: on,
        checkOp: on ? 1 : 0,
        bg: on ? 'var(--sel)' : 'transparent',
        select: () => {
          this.app.setState({ cat: id, catOpen: false });
          if (this.app.menus.menuTrigger) this.app.menus.menuTrigger.focus();
        },
      };
    };
    const catTop = [categoryOption('all', 'All conversations', false), categoryOption('saved', 'Saved', true)];
    const catList = cats.map(c => categoryOption(c.id, c.name, false));
    const setView = (v: string) => () => {
      this.app.setState({ view: v });
      storePreference('view', v);
    };
    const viewSelected = (v: string) => view === v;
    const rows = shown.map(e => {
      const on = isDesktop && selectedId === e.id;
      return {
        id: e.id, ...splitTitle(e.title), shortName: e.displayName || e.title, desc: e.shortDescription || e.description,
        img: d ? iconUrl(d, e) : 'none', bg: on ? 'var(--sel)' : 'transparent', current: on, open: () => this.app.navigation.open(e.id),
      };
    });
    const emptySaved = cat === 'saved' && !saved.length;
    const resultsText = d ? `${shown.length} result${shown.length === 1 ? '' : 's'}` : 'Loading';
    const emptyTitle = this.app.state.directoryLoadFailed
      ? 'Couldn’t load conversations'
      : emptySaved
        ? 'Nothing saved yet'
        : 'No matches';
    const emptyText = this.app.state.directoryLoadFailed
      ? 'Refresh the page to try again.'
      : emptySaved
        ? 'Open a conversation, tap ⋯ in the top corner, and choose Save conversation. Saved conversations stay on this device.'
        : `Nothing matches${ql ? ` “${q.trim()}”` : ''}${cat !== 'all' ? ` in ${catLabel}` : ''}. Try another search or category.`;
    return {
      mListRef: this.app.navigation.mListRef, dListRef: this.dListRef, menu: this.app.menus.view(isDesktop),
      tbStyle:
        layout === 'tablet' || desktopDirectory
          ? { display: 'grid', gridTemplateColumns: 'minmax(0,1.3fr) minmax(0,1fr)', alignItems: 'center', gap: '12px' }
          : { display: 'flex', flexDirection: 'column' as const, gap: '12px' },
      search: {
        desktop: isDesktop, hdrSearchFlex: desktopDirectory ? '1' : 'none',
        q, hasQuery: !!q,
        onQuery: (ev: React.ChangeEvent<HTMLInputElement>) => {
          this.app.setState({ q: ev.target.value });
        },
        clearQuery: () => this.app.setState({ q: '' }),
      },
      filters: {
        desktop: isDesktop, hdrCatW: desktopDirectory ? '300px' : 'auto', onMenuKey: this.app.menus.onMenuKey,
        catLabel, catTop, catList, catOpen, catExpanded: catOpen ? 'true' : 'false', catAria: 'Show: ' + catLabel,
        toggleCat: (ev: React.MouseEvent<HTMLElement>) => {
          this.app.menus.menuTrigger = ev.currentTarget;
          this.app.setState(st => ({ catOpen: !st.catOpen, plusOpen: false }));
        },
        menuMax: Math.round(parseFloat(appMinH) * (isDesktop ? 0.62 : 0.5)) + 'px',
        listPressed: viewSelected('list') ? 'true' : 'false',
        gridPressed: viewSelected('grid') ? 'true' : 'false',
        setList: setView('list'),
        setGrid: setView('grid'),
        listBg: viewSelected('list') ? 'var(--soft)' : 'transparent',
        gridBg: viewSelected('grid') ? 'var(--soft)' : 'transparent',
        listColor: viewSelected('list') ? 'var(--accent-text)' : 'var(--muted)',
        gridColor: viewSelected('grid') ? 'var(--accent-text)' : 'var(--muted)',
      },
      results: {
        desktop: isDesktop,
        dListCols: 'repeat(auto-fill,minmax(max(320px, calc((100% - 72px) / 4)),1fr))',
        dTileMin: desktopDirectory ? '140px' : '96px',
        listCols: desktopDirectory
          ? 'repeat(auto-fill,minmax(max(340px, calc((100% - 84px) / 4)),1fr))'
          : layout === 'tablet'
            ? 'repeat(2,minmax(0,1fr))'
            : 'minmax(0,1fr)',
        listGap: desktopDirectory ? '6px 28px' : layout === 'tablet' ? '4px 20px' : '4px',
        gridCols: desktopDirectory
          ? 'repeat(auto-fill,minmax(140px,1fr))'
          : layout === 'tablet'
            ? 'repeat(auto-fill,minmax(120px,1fr))'
            : 'repeat(3,minmax(0,1fr))',
        isList: view === 'list', isGrid: view === 'grid', rows, resultsText, emptyTitle, emptyText,
        isEmpty: this.app.state.directoryLoadFailed || (!!d && shown.length === 0),
      },
    } as const;
  }
}
export type DirectoryModel = ReturnType<Listing['view']>;
