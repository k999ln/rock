Eve のブラウザ試験（`tests/noah-eve-browser.test.mjs`）が、ページの読み込み中に確かめを走らせて落ちていた。待ち方だけを直す。確かめる中身は変えていない。

## わかった事

- PR #186 の CI の `verify` が、この試験の「Noah browser creates, executes, meters and reloads OS Cloud without replay」で落ちた（`TypeError: Cannot read properties of null (reading 'innerText')`、58 行目）。
- 同じ試験は main ec110be02 でも落ちる。手元では、OS Cloud の方が 3 回とも落ち、local の方は通ったり落ちたりした。
- 原因: `Page.navigate` と `Page.reload` は、新しいページに `body` ができる前に返る。そのすき間で `until` が `document.body.innerText` を読むと TypeError になり、`until` は待たずに試験を落としていた。待ち方の注意をしないと、速さしだいで落ちる。

## やった事

- `until` は、その TypeError（`Cannot read properties of null (reading 'innerText')`）だけを「まだ」として扱い、今までと同じ上限（100 ms × 100 回）まで待つ。ほかの誤りは今までどおりすぐ試験を落とす。確かめる中身（文言・保存・送信の回数・料金の表示・390px の幅）は変えていない。
- CHANGELOG（印 `FINALEVEWAIT`）。

## 確かめた事

- 手元で 3 回流して、3 回とも 2 件（local・OS Cloud）とも通る（直す前の main は OS Cloud が 3 回とも落ちた）。
- lint:product: 通る。gitleaks: 秘密の値は無い。

## 次の事

- この PR を入れた main を #186 に取り込めば、#186 の `verify` はこの試験で落ちない。

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01JzDjJ2sHXBQS8oDJ7NBhAu
