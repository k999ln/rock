/** 表（行の配列）を CSV にする（RFC 4180 の書き方。区切り・引用符・改行を含む値は引用符で囲む）。 */
const cell = (value) => {
  const text = String(value ?? '');
  return /[",\r\n]/u.test(text) ? `"${text.replace(/"/gu, '""')}"` : text;
};

const BOM = String.fromCharCode(0xFEFF);

export function toCsv(rows, options = {}) {
  const body = rows.map((row) => row.map(cell).join(',')).join('\r\n');
  // Excel が日本語を正しく読むように、保存する時は先頭に BOM を付ける。
  return (options.bom ? BOM : '') + body + (rows.length ? '\r\n' : '');
}

/**
 * ページの中で動かす関数（外の変数を使えない）。表を、行と列の文字の配列にして返す。
 * 行と列をまたぐセル（rowspan・colspan）は、またぐ分だけ同じ文字を入れる。大きすぎる表は途中で止める。
 */
export function readTables() {
  const MAX_TABLES = 30, MAX_ROWS = 5000, MAX_COLS = 200;
  const clean = (text) => text.replace(/\s+/gu, ' ').trim();
  const out = [];
  for (const table of document.querySelectorAll('table')) {
    if (out.length >= MAX_TABLES) break;
    if (table.querySelector('table')) continue;
    const grid = [];
    const rows = [...table.rows].slice(0, MAX_ROWS);
    rows.forEach((row, r) => {
      grid[r] ??= [];
      let c = 0;
      for (const td of row.cells) {
        while (grid[r][c] !== undefined) c++;
        const text = clean(td.innerText ?? td.textContent ?? '');
        const rowspan = Math.min(Math.max(1, td.rowSpan || 1), rows.length - r);
        const colspan = Math.min(Math.max(1, td.colSpan || 1), MAX_COLS);
        for (let dr = 0; dr < rowspan; dr++) {
          grid[r + dr] ??= [];
          for (let dc = 0; dc < colspan && c + dc < MAX_COLS; dc++) grid[r + dr][c + dc] = text;
        }
        c += colspan;
      }
    });
    const width = grid.reduce((max, row) => Math.max(max, row.length), 0);
    if (!grid.length || !width) continue;
    out.push({
      caption: clean(table.caption?.innerText ?? ''),
      rows: grid.map((row) => Array.from({ length: width }, (_, i) => row[i] ?? '')),
    });
  }
  return out;
}
