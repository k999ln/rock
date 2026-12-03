11-28 の後に掲載が 212 系列から 536 系列に増え、新しい Agent の説明が英語のまま、道具の一覧（「こんな事を頼めます」）も出ていなかった。増えた分の日本語の 1 行と、道具の一覧の写しを足す。Worker の大きさが上限に近いので、その数も記録する。

## わかった事

- 2026-12-04 の本番（avoado.si）で、ホームのカードが日本語で読めるのは、03:20 ごろに最初の 20 枚で 15 枚・100 枚で 74 枚・400 枚で 156 枚、03:58 に 11・62・155 枚だった（11-28 の公開の後は 20・96・378）。新しく載った系列と、GitHub・npm の多言語の巡回で見つかった物に、日本語の 1 行が無かった。
- 道具の一覧が出ているのは、掲載の 536 系列のうち 186 系列だけだった（04:02 に数え直すと、詳細が開く 496 系列のうち 184 系列。掲載の 25 件は詳細が 404）。新しい系列には道具の定義の写しが無い。
- 巡回は動いている（本番の `checkedAt` が 12-04 まで進んでいる）。11-29 の「巡回が止まっている」という私の見立ては違っていた。
- Web の Worker の大きさ（`wrangler deploy --dry-run` の gzip）は、main ecc3003b1 で 9,678 KiB。上限は 10 MiB（10,240 KiB）。12-03 の main（69ec9871、9,625 KiB）から 1 日で 53 KiB 増えた。道具の写しを全部足すと 355 KiB 増えて、ほぼ上限になる。
- 大きい物（ファイルごとの gzip の目安）: 調べ物の索引 `data/noah-research-index.json` 約 2.5MB、HTML と SVG を Worker に入れる `asset-map.mjs` 約 1.5MB（`scripts/stage-secure-assets.mjs`）、TypeScript のコンパイラ 約 0.95MB、取り込みの API 約 0.53MB（道具の写しと訳を含む）、resvg の wasm 約 0.52MB。

## やった事

- `data/noah-summary-ja.json`: 掲載中かホームに出ていて、同梱の訳が今の説明と合わない 335 系列の日本語の 1 行（540 系列になった）。説明が書き直された 7 系列は、今の説明で訳し直した。
- `data/noah-project-summary-ja.json`: 今日のホームの最初の 400 枚の、日本語でない見つかった物 91 件のうち 89 件（296 件になった）。性的にはっきりした名前の 1 件と、説明が「test」だけの 1 件は訳していない。
- `data/noah-tool-catalog.json`: 道具の一覧が出ていない 350 系列を `scripts/noah-tool-catalog-refresh.mjs`（握手と道具の一覧を読むだけ。道具は呼ばない。本番には書かない）で取り直し、足せる 332 系列のうち、道具が 10 個までの 235 系列の写しを足した。11 個以上の 97 系列は、Worker の大きさのため足していない。
- `data/noah-tool-summary-ja.json`: 足した写しの、写しごとの最初の 4 つの道具（720 件）の日本語の 1 行。道具の並びは写しのまま。
- `lib/noah-tool-summary-ja.ts`: 提供者の説明がもともと日本語の道具（障害福祉AI辞典など）は、訳が元の文と同じなので、訳として出さない（「自動翻訳」の 1 行を出さない）。試験 `tests/noah-tool-summary-ja-original-japanese.test.mjs`（2 件）。
- どの訳も、元の英語と 1 字でも違えば使わない今の決まりのまま。元の文に無い数は足していない（試験で確かめる）。
- docs: task 128 の 9.9 の追記（数・大きさ・残り）、00-index の 128 の行、CHANGELOG、07 の 12-04 の任された判断（PR の番号の印 `FINALCATCHUP` は CHANGELOG・00-index・task 128 にある）。

## 確かめた事

- 関係する試験 31 ファイル（`noah-summary-ja`・`noah-tool-summary-ja`・`noah-tool-catalog-refresh`・`noah-agent-explanation`・`noah-detail-*`・`noah-intake-*`・`noah-collection-*` ほか）: 180 件とも通る。
- typecheck・lint:product・private・project・repository・noah:screenless・version・release・design・baseline: 通る。
- build・release:web-bundle:check・release:web-assets:check: 通る。Worker の大きさ: main ecc3003b1 の 9,678 KiB → この枝 9,854 KiB（上限の 96.2%。残り 386 KiB）。
- 全部の試験（`npm test`）: 5,949 件・通る 5,909・落ちる 36・飛ばす 4。落ちる 36 件は、今までと同じ 34 件（main と同じ名前）と、main ecc3003b1 に入った新しい試験 `tests/noah-eve-browser.test.mjs` の 2 件（main だけで流しても落ちる。local の方は通ったり落ちたりする）。
- gitleaks: 秘密の値は無い。
- 12-04 03:58 の本番のホームの最初の 400 枚（今は日本語 11/20・62/100・125/200・155/400）に、この枝の訳を本番と同じ決まりで足すと、20/20・100/100・197/200・383/400 になる。残りの 17 枚は、説明がもともと無い見つかった物 15 枚と、上の訳していない 2 件。
- 道具の一覧: 足した 235 系列のうち、04:02 に詳細が開く 223 系列の 221 系列は、本番の握手の記録と道具の数が同じ。本番の記録の hash も写しと同じなら、配備の後すぐに一覧が出る（最大 184 + 221 = 405 系列 / 496）。残りの 2 系列は、本番が握手し直した後。

## 次の事

- 配備の後の確かめ（Claude）: ホームの日本語の数、道具の一覧が出る系列の数、390px・1280px のはみ出し・小さい押す所・誤り、`noah:prod:check`。
- Worker の大きさ: 12-03 から 12-04 の増え方（1 日 53 KiB）が続くと、1 週間ほどで配備が上限で止まる。大きい物を Worker の外へ出す（調べ物の索引を静的な置き場から読む、HTML と SVG を Worker に入れない、など）か、道具の写しを本番の巡回が D1 に残す形にするかは、本人の判断（D1 は本番の migration が要る）。
- 毎日増える掲載: 取り込みが `summary_ja` を書く（列は 0044 からある）ようになれば、同梱の訳は要らなくなる。

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01JzDjJ2sHXBQS8oDJ7NBhAu
