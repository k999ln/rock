import { h } from './dom.js';
import { outlineMarkdown, outlineNotes, readPage } from './core.js';

export const TEXT = {
  ja: {
    read: 'このページを調べる', copy: 'Markdown で写す', title: '題の文字数', description: '説明の文字数', headings: '見出しの数', images: '画像（alt なし）', links: 'リンクの数',
    noTitle: '題（title）がありません。', noDescription: '説明（meta description）がありません。', noH1: 'h1 がありません。', manyH1: 'h1 が 2 つ以上あります。',
    skippedLevel: '見出しの段が飛んでいます（例: h2 の次が h4）。', imagesWithoutAlt: 'alt の無い画像があります。', noLang: 'ページの言語（lang）がありません。', noindex: 'robots に noindex があります。',
  },
  en: {
    read: 'Check this page', copy: 'Copy as Markdown', title: 'Title length', description: 'Description length', headings: 'Headings', images: 'Images (no alt)', links: 'Links',
    noTitle: 'There is no title.', noDescription: 'There is no meta description.', noH1: 'There is no h1.', manyH1: 'There are two or more h1 headings.',
    skippedLevel: 'A heading level is skipped (for example h2 then h4).', imagesWithoutAlt: 'Some images have no alt.', noLang: 'The page has no lang attribute.', noindex: 'robots contains noindex.',
  },
};

export function mount(root, ctx) {
  const stats = h('dl', { class: 'stats', id: 'stats' });
  const notes = h('ul', { class: 'list warn', id: 'notes' });
  const outline = h('ul', { class: 'list', id: 'outline' });
  let last = null;
  const read = h('button', {
    type: 'button', class: 'primary', 'data-action': 'read',
    onclick: () => ctx.run(async () => {
      const page = await ctx.inPage(readPage);
      last = page;
      const rows = [['title', Array.from(page.title).length], ['description', Array.from(page.description).length], ['headings', page.headings.length], ['images', `${page.images}（${page.imagesWithoutAlt}）`], ['links', page.links]];
      stats.replaceChildren(...rows.flatMap(([key, value]) => [h('dt', {}, ctx.t(key)), h('dd', { 'data-stat': key }, String(value))]));
      notes.replaceChildren(...outlineNotes(page).map((note) => h('li', { 'data-note': note }, ctx.t(note))));
      outline.replaceChildren(...page.headings.map((heading) => h('li', { class: `indent-${heading.level}` }, `h${heading.level} ${heading.text}`)));
    }),
  }, ctx.t('read'));
  const copy = h('button', { type: 'button', 'data-action': 'copy', onclick: () => ctx.act(async () => { if (last) await ctx.copy(outlineMarkdown(last)); }) }, ctx.t('copy'));
  root.append(h('div', { class: 'row' }, read, copy), stats, notes, outline);
}
