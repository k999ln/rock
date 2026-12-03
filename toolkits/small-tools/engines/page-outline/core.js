/**
 * ページの題・説明・見出しの並びを読む。
 * readPage はページの中で動かす関数（外の変数を使えない）。outlineNotes と outlineMarkdown は、読んだ結果を決まった式で文字にする。
 * ここで出すのは「入っているか・いくつあるか・順番が飛んでいないか」だけ。検索の順位が上がるかどうかは言わない。
 */
export function readPage() {
  const clean = (text) => String(text ?? '').replace(/\s+/gu, ' ').trim();
  const meta = (selector) => clean(document.querySelector(selector)?.getAttribute('content'));
  const images = [...document.images];
  return {
    url: location.href,
    title: clean(document.title),
    description: meta('meta[name="description" i]'),
    canonical: clean(document.querySelector('link[rel="canonical" i]')?.getAttribute('href')),
    robots: meta('meta[name="robots" i]'),
    lang: clean(document.documentElement.getAttribute('lang')),
    ogTitle: meta('meta[property="og:title"]'),
    ogImage: meta('meta[property="og:image"]'),
    headings: [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].slice(0, 300).map((el) => ({ level: Number(el.tagName[1]), text: clean(el.innerText ?? el.textContent).slice(0, 120) })),
    images: images.length,
    imagesWithoutAlt: images.filter((img) => !img.hasAttribute('alt')).length,
    links: document.links.length,
  };
}

/** 気づいた点（決まった決まりだけ）。返すのは決まりの名前で、画面の言葉は呼ぶ側が持つ。 */
export function outlineNotes(page) {
  const notes = [];
  if (!page.title) notes.push('noTitle');
  if (!page.description) notes.push('noDescription');
  const h1 = page.headings.filter((heading) => heading.level === 1).length;
  if (h1 === 0) notes.push('noH1');
  if (h1 > 1) notes.push('manyH1');
  let previous = 0;
  for (const heading of page.headings) {
    if (previous && heading.level > previous + 1) {
      notes.push('skippedLevel');
      break;
    }
    previous = heading.level;
  }
  if (page.imagesWithoutAlt > 0) notes.push('imagesWithoutAlt');
  if (!page.lang) notes.push('noLang');
  if (/noindex/iu.test(page.robots)) notes.push('noindex');
  return notes;
}

export function outlineMarkdown(page) {
  const head = [
    `# ${page.title || '(no title)'}`,
    '',
    `- URL: ${page.url}`,
    `- title: ${Array.from(page.title).length}`,
    `- description: ${Array.from(page.description).length}${page.description ? ` — ${page.description}` : ''}`,
    `- canonical: ${page.canonical || '-'}`,
    `- robots: ${page.robots || '-'}`,
    `- lang: ${page.lang || '-'}`,
    `- og:title: ${page.ogTitle || '-'}`,
    `- og:image: ${page.ogImage || '-'}`,
    `- images: ${page.images} (no alt: ${page.imagesWithoutAlt})`,
    `- links: ${page.links}`,
    '',
  ];
  return [...head, ...page.headings.map((heading) => `${'  '.repeat(heading.level - 1)}- h${heading.level}: ${heading.text}`)].join('\n');
}
