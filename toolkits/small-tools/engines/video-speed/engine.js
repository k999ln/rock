import { h } from './dom.js';
import { SPEEDS, applySpeed, clampSpeed } from './core.js';

export const TEXT = {
  ja: { slower: '−0.1', faster: '+0.1', reset: '元の速さに戻す', none: 'このページに動画や音声はありません。', applied: (n, r) => `${n} 本を ${r} 倍にしました。`, now: '今の速さ' },
  en: { slower: '−0.1', faster: '+0.1', reset: 'Back to normal speed', none: 'There is no video or audio on this page.', applied: (n, r) => `Set ${n} item(s) to ${r}×.`, now: 'Current speed' },
};

export function mount(root, ctx) {
  const now = h('dd', { 'data-stat': 'rate' }, '-');
  let current = 1;
  const set = async (rate) => {
    const next = clampSpeed(rate);
    const result = await ctx.inPage(applySpeed, [next]);
    if (!result?.count) throw new Error(ctx.t('none'));
    current = next;
    now.textContent = `${next}×`;
    ctx.say(ctx.t('applied')(result.count, next));
  };
  const presets = SPEEDS.filter((rate) => rate !== 1).map((rate) => h('button', { type: 'button', 'data-rate': rate, onclick: () => ctx.run(() => set(rate)) }, `${rate}×`));
  const fine = [
    h('button', { type: 'button', 'data-action': 'slower', onclick: () => ctx.run(() => set(current - 0.1)) }, ctx.t('slower')),
    h('button', { type: 'button', 'data-action': 'faster', onclick: () => ctx.run(() => set(current + 0.1)) }, ctx.t('faster')),
    // 元に戻す操作は、無料の回数に数えない。
    h('button', { type: 'button', class: 'primary', 'data-action': 'reset', onclick: () => ctx.act(() => set(1)) }, ctx.t('reset')),
  ];
  root.append(h('dl', { class: 'stats' }, h('dt', {}, ctx.t('now')), now), h('div', { class: 'row' }, presets), h('div', { class: 'row' }, fine));
  ctx.act(async () => {
    const state = await ctx.inPage(applySpeed, [null]);
    if (state?.rate) {
      current = clampSpeed(state.rate);
      now.textContent = `${current}×`;
    }
  });
}
