import { h } from './dom.js';
import { LINK_FORMATS, formatLink } from './core.js';

export const TEXT = {
  ja: { markdown: 'Markdown のリンク', plain: '題と URL（2 行）', html: 'HTML のリンク', title: '題だけ', url: 'URL だけ', out: '写した文字' },
  en: { markdown: 'Markdown link', plain: 'Title and URL (2 lines)', html: 'HTML link', title: 'Title only', url: 'URL only', out: 'Copied text' },
};

export function mount(root, ctx) {
  const out = h('textarea', { rows: 3, id: 'out', readonly: true, 'aria-label': ctx.t('out') });
  const buttons = LINK_FORMATS.map((kind, index) => h('button', {
    type: 'button', class: index === 0 ? 'primary' : '', 'data-format': kind,
    onclick: () => ctx.run(async () => {
      const page = await ctx.inPage(() => ({ title: document.title, url: location.href }));
      out.value = formatLink(kind, page);
      await ctx.copy(out.value);
    }),
  }, ctx.t(kind)));
  root.append(h('div', { class: 'row' }, buttons), out);
}
