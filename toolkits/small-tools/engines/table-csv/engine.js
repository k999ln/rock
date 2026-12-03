import { h } from './dom.js';
import { readTables, toCsv } from './core.js';

export const TEXT = {
  ja: {
    find: 'このページの表を探す', none: 'このページに表はありません。', table: (n, r, c) => `表 ${n}（${r} 行 × ${c} 列）`,
    copy: 'CSV を写す', save: 'CSV を保存', found: (n) => `${n} 個の表が見つかりました。`,
  },
  en: {
    find: 'Find tables on this page', none: 'There are no tables on this page.', table: (n, r, c) => `Table ${n} (${r} rows × ${c} columns)`,
    copy: 'Copy CSV', save: 'Save CSV', found: (n) => `Found ${n} table(s).`,
  },
};

export function mount(root, ctx) {
  const list = h('ul', { class: 'list', id: 'tables' });
  const find = h('button', {
    type: 'button', class: 'primary', 'data-action': 'find',
    onclick: () => ctx.act(async () => {
      const tables = await ctx.inPage(readTables);
      if (!tables?.length) {
        list.replaceChildren();
        throw new Error(ctx.t('none'));
      }
      list.replaceChildren(...tables.map((table, index) => h('li', { 'data-table': index },
        h('p', {}, ctx.t('table')(index + 1, table.rows.length, table.rows[0].length), table.caption ? ` ${table.caption}` : ''),
        h('div', { class: 'row' },
          h('button', { type: 'button', 'data-action': 'copy', onclick: () => ctx.run(async () => { await ctx.copy(toCsv(table.rows)); }) }, ctx.t('copy')),
          h('button', { type: 'button', 'data-action': 'save', onclick: () => ctx.run(async () => { ctx.download(`table-${index + 1}.csv`, toCsv(table.rows, { bom: true }), 'text/csv'); }) }, ctx.t('save')),
        ))));
      ctx.say(ctx.t('found')(tables.length));
    }),
  }, ctx.t('find'));
  root.append(h('div', { class: 'row' }, find), list);
}
