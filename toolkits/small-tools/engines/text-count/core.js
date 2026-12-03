/** 文字の数え方（決まった式）。見た目の 1 文字（絵文字や結合文字も 1 つ）で数える。 */
const segmenter = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('ja', { granularity: 'grapheme' }) : null;

export const graphemes = (text) => (segmenter ? [...segmenter.segment(text)].map((part) => part.segment) : Array.from(text));

export function countText(text) {
  const all = graphemes(text);
  const noSpace = all.filter((char) => !/^\s+$/u.test(char));
  return {
    chars: all.length,
    charsNoSpace: noSpace.length,
    lines: text.length ? text.split(/\r\n|\r|\n/u).length : 0,
    words: (text.match(/[A-Za-z0-9À-ɏ]+(?:['’-][A-Za-z0-9À-ɏ]+)*/gu) ?? []).length,
    bytes: new TextEncoder().encode(text).length,
    sheets: Math.ceil(noSpace.length / 400),
  };
}
