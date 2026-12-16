import type { Controller } from '../controller';
import type { Row, Draft } from '../content';

function segments(text: string) {
  return text
    .split(/(\[[^\]]*\]|[\w.+-]+@[\w-]+\.[a-z]{2,})/i)
    .filter(Boolean)
    .map(t => {
      const br = t.startsWith('[') && t.endsWith(']'),
        lk = !br && /^[\w.+-]+@[\w-]+\.[a-z]{2,}$/i.test(t);
      return { t, br, lk, href: lk ? 'mailto:' + t : '' };
    });
}

const titles: Record<string, string> = {
  help: 'Contact / Support', support: 'Contact / Support', about: 'About', privacy: 'Privacy Policy',
  terms: 'Terms of Use',
};
export function article(app: Controller) {
  const { data, cPanel, infoPage } = app.state;
  const pf = data?.platform,
    entry = data?.entries.find(e => e.id === cPanel?.id);
  const view = infoPage || cPanel?.view || '';
  const isEntry = view.startsWith('p:');
  const site = pf?.name || 'conversations.now';
  const rows: Row[] = [],
    paras: string[] = [],
    links: { label: string; href: string }[] = [],
    flags: string[] = [];
  let title = titles[view] || '',
    applies = '',
    draft = '',
    doc: Draft | undefined;
  const coLinks: { label: string; bt: string; open: () => void }[] = [];
  const vars: Record<string, string> = {};
  if (infoPage) {
    doc = pf?.drafts[view];
    draft = pf?.draftLabel || '';
    if (view === 'help') applies = 'For ' + site;
    if (view === 'privacy' || view === 'terms') applies = 'Applies to ' + site;
    if (view === 'privacy' && pf?.privacyRequests) links.push(pf.privacyRequests);
    if (!doc) {
      if (view === 'about')
        paras.push(
          'Vantura is a directory of creators and brands you can text in Messages. Browse by topic, preview a sample conversation and continue in Messages when you’re ready.',
          'Conversations shown on each listing are samples for illustration and aren’t written by the creator.',
          'Operated by Vantura.',
        );
      if (view === 'help') {
        paras.push('Get help using ' + site + ', or let us know about a listing that looks wrong.');
        flags.push('Platform support destination (email address or contact form).', 'Route for reporting a listing.');
      }
      if (view === 'terms' || view === 'privacy') flags.push('Approved ' + site + ' ' + title + ' text or link.');
    }
    if (doc?.title) paras.push(doc.title);
  } else if (entry && !isEntry) {
    const co = entry.companion,
      name = entry.title,
      brand = co.brand || entry.publisher || name;
    doc = co.drafts?.[view] || pf?.agentTemplates[view];
    draft = co.draftLabel || '';
    Object.assign(vars, { Agent: name, Creator: brand, CreatorShort: brand, Operator: pf?.operator || 'Vantura Inc.' }, co.vars);
    applies = view === 'support' ? 'For ' + name : 'Applies to ' + name;
    if (view === 'about') {
      title = 'About this companion';
      applies = name;
      rows.push({ label: 'Purpose', value: co.purpose || entry.description }, { label: 'Brand', value: brand });
      if (co.operator) rows.push({ label: 'Operated by', value: co.operator, href: co.operatorUrl || pf?.operatorUrl });
      paras.push(
        co.automatedNote ||
          name +
            ' is an automated companion. Replies are generated automatically, so this isn’t a personal conversation with ' +
            brand +
            '.',
      );
      if (co.scope) paras.push(co.scope);
      for (const key of ['terms', 'privacy', 'support'])
        coLinks.push({
          label: titles[key], bt: coLinks.length ? '0.5px solid var(--line)' : 'none', open: () => app.navigation.openCompanion(entry.id, key, 'about'),
        });
    }
  }
  rows.push(...(doc?.meta ?? []));
  paras.push(...(doc?.intro ?? []));
  const fill = (s: string) => s.replace(/\{(\w+)\}/g, (match, k) => vars[k] ?? match);
  const paragraphs = (a: string[]) => a.map(x => ({ segs: segments(fill(x)) }));
  return {
    title, applies, draft, flags, links, coLinks, isEntry,
    rows: rows.map(r => ({ ...r, value: fill(r.value), href: r.href || '', segs: r.href ? [] : segments(fill(r.value)) })),
    paras: paragraphs(paras),
    sections: (doc?.sections ?? []).map(s => ({ h: fill(s.h || ''), p: paragraphs(s.p ?? []) })),
  };
}
