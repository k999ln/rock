import { h } from './dom.js';
import { TRANSFORM_IDS, TRANSFORMS } from './core.js';

export const TEXT = {
  ja: { kind: '変換の種類', input: '変換する文字', output: '変換した文字', convert: '変換する', copy: '結果を写す', empty: '文字がありません。', failed: 'この文字は変換できません（形を確かめてください）。' },
  en: { kind: 'Conversion', input: 'Text to convert', output: 'Converted text', convert: 'Convert', copy: 'Copy the result', empty: 'There is no text.', failed: 'This text cannot be converted (check its format).' },
};

export function mount(root, ctx) {
  const preset = ctx.params.get('t');
  const select = h('select', { id: 'kind', 'aria-label': ctx.t('kind') },
    TRANSFORM_IDS.map((id) => h('option', { value: id, selected: id === preset }, TRANSFORMS[id][ctx.lang] ?? TRANSFORMS[id].en)));
  const input = h('textarea', { rows: 5, id: 'in', 'aria-label': ctx.t('input'), placeholder: ctx.t('input') });
  const output = h('textarea', { rows: 5, id: 'out', readonly: true, 'aria-label': ctx.t('output'), placeholder: ctx.t('output') });
  const convert = h('button', {
    type: 'button', class: 'primary', 'data-action': 'convert',
    onclick: () => ctx.run(async () => {
      if (!input.value) throw new Error(ctx.t('empty'));
      try {
        output.value = TRANSFORMS[select.value].run(input.value);
      } catch {
        throw new Error(ctx.t('failed'));
      }
    }),
  }, ctx.t('convert'));
  const copy = h('button', { type: 'button', 'data-action': 'copy', onclick: () => ctx.act(async () => { if (output.value) await ctx.copy(output.value); }) }, ctx.t('copy'));
  root.append(h('div', { class: 'row' }, select), input, h('div', { class: 'row' }, convert, copy), output);
}
