import { h } from './dom.js';
import { countText } from './core.js';

export const TEXT = {
  ja: {
    selection: '選んだ文字を数える',
    count: '下の文字を数える',
    paste: 'ここに文字を貼っても数えられます',
    chars: '文字数（空白と改行を含む）',
    charsNoSpace: '文字数（空白と改行を除く）',
    lines: '行数',
    words: '英単語の数',
    bytes: 'バイト数（UTF-8）',
    sheets: '原稿用紙（400 字）の目安',
    noSelection: 'ページの文字を選んでから押してください。',
    empty: '文字がありません。',
  },
  en: {
    selection: 'Count the selected text',
    count: 'Count the text below',
    paste: 'You can also paste text here',
    chars: 'Characters (with spaces)',
    charsNoSpace: 'Characters (no spaces)',
    lines: 'Lines',
    words: 'Words',
    bytes: 'Bytes (UTF-8)',
    sheets: 'Manuscript pages (400 chars)',
    noSelection: 'Select text on the page first.',
    empty: 'There is no text.',
  },
};

const ORDER = ['chars', 'charsNoSpace', 'lines', 'words', 'bytes', 'sheets'];

export function mount(root, ctx) {
  const input = h('textarea', { rows: 5, id: 'text', 'aria-label': ctx.t('paste'), placeholder: ctx.t('paste') });
  const out = h('dl', { class: 'stats', id: 'stats' });
  const show = (text) => {
    const result = countText(text);
    out.replaceChildren(...ORDER.flatMap((key) => [h('dt', {}, ctx.t(key)), h('dd', { 'data-stat': key }, String(result[key]))]));
  };
  const buttons = [];
  if (!ctx.web) {
    buttons.push(h('button', {
      type: 'button', class: 'primary', 'data-action': 'selection',
      onclick: () => ctx.run(async () => {
        const text = await ctx.inPage(() => String(getSelection()));
        if (!text) throw new Error(ctx.t('noSelection'));
        input.value = text;
        show(text);
      }),
    }, ctx.t('selection')));
  }
  buttons.push(h('button', {
    type: 'button', class: ctx.web ? 'primary' : '', 'data-action': 'count',
    onclick: () => ctx.run(async () => {
      if (!input.value) throw new Error(ctx.t('empty'));
      show(input.value);
    }),
  }, ctx.t('count')));
  root.append(h('div', { class: 'row' }, buttons), input, out);
}
