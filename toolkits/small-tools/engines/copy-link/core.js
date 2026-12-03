/** ページの題と URL を、貼る先に合わせた形にする（決まった式）。 */
export const LINK_FORMATS = ['markdown', 'plain', 'html', 'title', 'url'];

const escapeHtml = (text) => text.replace(/&/gu, '&amp;').replace(/</gu, '&lt;').replace(/>/gu, '&gt;').replace(/"/gu, '&quot;');
/** Markdown のリンクの題で意味を持つ記号を、文字として出す。 */
const escapeMarkdown = (text) => text.replace(/([\\[\]])/gu, '\\$1');
/** Markdown のリンクの URL で、括弧と空白が切れ目にならないようにする。 */
const escapeMarkdownUrl = (url) => url.replace(/\(/gu, '%28').replace(/\)/gu, '%29').replace(/ /gu, '%20');

export function formatLink(kind, page) {
  const title = String(page.title ?? '').replace(/\s+/gu, ' ').trim() || String(page.url ?? '');
  const url = String(page.url ?? '');
  if (kind === 'markdown') return `[${escapeMarkdown(title)}](${escapeMarkdownUrl(url)})`;
  if (kind === 'plain') return `${title}\n${url}`;
  if (kind === 'html') return `<a href="${escapeHtml(url)}">${escapeHtml(title)}</a>`;
  if (kind === 'title') return title;
  if (kind === 'url') return url;
  throw new Error(`unknown format ${kind}`);
}
