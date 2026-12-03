# task 129 — Noah の全機能を、知らない人の目で確かめて直す

2026-11-24　ストアから開くEveに相談文・送信先・回答を表示する。Noahの無料クラウドで公式Hermesを使い、本人の相談に対する返答だけを再表示する。端末での相談も選べる。[PR #56](https://github.com/iceiceice999/rock/pull/56)

2026-11-24　ストアの「Agentエンジニアリング」からEveへの相談、自作・外部接続、同じ登録版の動作確認と掲載申請へ進める。390pxと1280pxで実行結果と同じ版の審査提出を確認。[PR #56](https://github.com/iceiceice999/rock/pull/56)

2026-11-24　「法人のsi導入準備」の詳細に15秒の無音動画と3場面の説明を掲載。共通ナビゲーションのシアタータブを外し、保存成果への入口を維持。ローカルのChrome（390px）で動画を11秒まで送り、末尾まで再生できることを確認。[PR #53](https://github.com/iceiceice999/rock/pull/53)

2026-11-24　シアターの上映、作者の動画、登録済みAgent・実行中・保存成果への切替を追加。旧入口から同じ仕事別明細へ戻る回帰を確認。主要テスト5,361件成功、既存5件スキップ、失敗0。[PR #53](https://github.com/iceiceice999/rock/pull/53)

本人の指示（2026-11-22 23:10）「全部一個一個因数分解してちゃんといますぐ全機能が使えるか確かめて欲しい。ていうか細分化したらCodexにもデバグやらせるからそれ用の指示も」「抜け道があるかどうかとかぜんぶぜんぶ込みで第三者視点で調べて改善点を最終形までもってってね」。

最初に読む物: [docs/noah/ux-audit-2026-11-22.md](../../docs/noah/ux-audit-2026-11-22.md)（全体の流れの図・機能ごとの表・抜け道の表・本人に聞いている事）。Claude が 2026-11-22 に調べて、直せる物は直した（同じ文書の 6 章）。ここには、その続きを小項目に分けて書く。

## やり方（全部の小項目で同じ）

- 1 つの小項目を 1 つの PR にする。PR 本文に「わかった事・やった事・確かめた事・次の事」を書く。
- 確かめの道具: `node scripts/noah-public-walk.mjs <origin> [画面の一覧]`（スマホ幅で開く。はみ出し・44px より小さい押す所・失敗した API）と、`node scripts/noah-public-probe.mjs <origin> [--json]`（GET を返す API を、知らない人とブラウザの本人の 2 通りで呼ぶ。`--json` は全部の結果を標準出力に出す。ファイルには書かない）。どちらも読むだけ。2026-11-27 から、まとめて `npm run noah:prod:check -- <origin>`（`scripts/noah-prod-check.mjs`。`app/noah` の全部の画面と星座名の URL を、390px・1280px、本人の有無で測る。API の probe と端末の違いも。`--write` で受入と一周（D5 の 1〜4・6・7・10）も。画面を測る規則は `scripts/noah-page-measure.mjs` で、本人の端末のブラウザでも同じ関数を実行できる）。
- 本番で書き込む確かめ（接続・依頼・保存・登録情報）は、本人の許可がある時だけ。許可が無い時は、手元で本番と同じ形に build して確かめる（`npm run build` の後、`dist/server/.dev.vars` に試験用の `NOAH_PROFILE_KEYS` と `ROCKSTAR_LOCAL_DEVELOPMENT_USER_ID=""` を入れて wrangler で動かす。値は試験用だけ。本物の鍵を入れない）。
- してはいけない事は AGENTS.md の 6 のとおり。特に: 本番 D1 への migration の適用、外部への登録・申込の送信、試験の削除と書き換え。
- 判断が要る所（下の「本人の判断」）は、作らずに本人に聞く。

## 小項目

### D1 ブラウザだけの本人の、全体の上限（抜け道 S1・重さ 高）

- **2026-11-23 Claude が済ませた**（枝 `claude/ice2/noah-quota`）: `lib/noah-browser-quota.ts`。ブラウザだけの本人を全員まとめた 1 日（UTC）の上限を、新しい接続・依頼・Agent の登録・下書きのファイル（数とバイト数）・コードの取り込みに掛けた（越えたら 429 と日本語の理由。相手へも R2 へも送らない）。サインインした本人は数えない。新しい表は作らず、本番に既にあるアカウントの回数表 `rockstar_account_rate_limits` に `noah-quota:<種類>` と日の終わりの分で数える（アカウントの側の掃除が、日が終わって 10 分後に消す）。条件つきの upsert 1 文で、数えるのと書くのを一緒にする。試験: `tests/noah-browser-quota.test.mjs`（6 本）・`tests/noah-browser-quota-flows.test.mjs`（2 本）。数値は候補（本人が変える）。残り: 数値を環境変数で変えられるようにする事、専用の表へ移す事（本人が migration を許可した時）。

- わかっている事: ブラウザだけの本人は、Cookie を捨てるだけで何人でも作れる。上限は本人ごと（下書き 64MiB・ファイル 512 個・下書き 32 件・Agent 100 件・依頼 1 日 200 回）なので、全体の上限にならない。R2 と D1 が際限なく増える。
- やる事: `noah-browser:` で始まる持ち主の書き込みに、Noah 全体の 1 日の上限を足す（下書きの新しいバイト数・ファイルの数・Agent の登録数・登録情報の書類・GitHub と Hugging Face からのコードの取得（`/api/noah/import`。Noah の外向きの IP で GitHub の API の枠を使うので、全体で使い切られると誰も取り込めなくなる））。登録の代行（`lib/noah-registration.ts`）の「1 人 1 日 10 件・全体 1 日 200 件」と同じ、条件つき INSERT の形で、数えるのと書くのを 1 つの文にする。数える列に索引が要るなら、migration の file を足す（`drizzle/` と `drizzle-main/` の両方。本番への適用は本人）。
- 合格: 上限を越えた書き込みが 429 と日本語の理由を返す試験。サインインした本人は、この上限に数えない試験。今の本人ごとの試験が全部通る。

### D2 1 つの相手への依頼を、1 人で使い切れないようにする（抜け道 S2・重さ 中）

- **2026-11-27 Claude が済ませた**（枝 `claude/ice2/noah-final-fixes`）: 1 人が 1 つの相手へ直近 60 秒に頼めるのは、相手の枠（`hostPerMinute`）の 3 分の 1（切り捨て、最低 1 回）まで（`lib/noah-limits.ts` の `noahAskOwnerHostLimit`、`lib/noah-form.ts` の `noahAskGate` の `share`）。本人の 1 分の上限（`perMinute`）を上げても変わらない。合格の試験は `tests/noah-ask-host-share.test.mjs`（本人の上限を 40 にして、1 人が 30 回送ると 10 回目までが通り、残りは「同じ Agent へ続けて頼みすぎています。」。その後、別の人が通る）。Turnstile は作っていない（本人の判断。下の 2026-11-23 の行）。
- 2026-11-23 Claude が調べた: 1 人（1 つの本人）は、もともと 1 分に 10 回まで（`NOAH_ASK_LIMITS.perMinute`）で、相手の枠（1 分 30 回）の 3 分の 1 までしか使えない。使い切れるのは、本人を何人も作った時だけで、その量は D1 の 1 日の上限で抑えた。1 分の中で何人分にも分ける使い方は残る（ブラウザだけの本人の作成に、人の確かめ（例: Cloudflare Turnstile）を足す時に一緒に直す。外部の設定が要るので、本人の判断）。

- わかっている事: 1 つの相手への依頼は、Noah 全体で 1 分 30 回まで（`NOAH_ASK_LIMITS.hostPerMinute`）。D1 の理由で、1 人が何人分にもなって、この枠を使い切れる。
- やる事: 同じ相手への枠のうち、1 人（ブラウザの本人）が使える分を決める（例: 3 分の 1）。
- 合格: 1 人が 30 回送った後でも、別の人の依頼が通る試験。

### D3 設定の有無を、知らない人に返さない（抜け道 S4・重さ 低）

- **2026-11-23 Claude が済ませた**（枝 `claude/ice2/noah-launch`）: `entitlement-deliveries` は、鍵（Bearer）の無い人に 401 だけを返す（`tests/rockstar-entitlement-delivery-unconfigured.test.mjs`）。`/api/sky/service-status` は、Sky の画面が使う、意図した公開の前提の情報（コードの注記。秘密の値は返さない）なので、変えない。

- わかっている事: `/api/internal/rockstar/entitlement-deliveries` は、知らない人に `SELLER_REGISTRY_UNCONFIGURED` を返す。`/api/sky/service-status` は、支払い・法務 AI などの設定の有無を返す。
- やる事: 本人の確かめを、設定の確かめより先にする。知らない人には 401 か 404 だけ。
- 合格: `scripts/noah-public-probe.mjs` で、2 つとも 401 か 404。

### D4 受取口座と本人確認の書類（抜け道 S9・本人の判断 Q3）

- **2026-11-23 決めて、Claude が済ませた**（枝 `claude/ice2/noah-launch`）: ブラウザだけの本人には、新しく置かせない（API が 403。画面は入力と書類の追加を出さず、理由を書く）。前に置いた物は、読む・消す事だけできる。サインインした本人は今までどおり（`tests/noah-profile-signed-in-only.test.mjs`）。

### D5 本番の一周（spec-90 の 5 章の表の 1〜13）

- 本人の許可がある時だけ。スマホ幅で、表の 1〜13 を順に行い、合否と画面の文を PR 本文の表に書く。Agentboard への登録の送信はしない（本人が別に決める）。
- 合格: 13 行の表が埋まっている。落ちた行は、それぞれ別の小項目にする。

### D6 「まだ誰も動かしていない」165 件を確かめる

- **2026-11-27 本人の許可で、Claude が本番で全部を確かめた**（枝 `claude/ice2/noah-final-d6`。結果の表は [d6-unverified-agents-20261127.md](../../docs/noah/d6-unverified-agents-20261127.md)）: その日の一覧では 167 件。ブラウザだけの本人として、知らない人と同じ API で 1 件ずつ、つなぐ → 読み取りだけと宣言され入力の要らない道具を 1 つだけ 1 回頼む → 切る、を行った（Noah の上限を守り、つなぐ間は 6.5 秒。切り忘れ 0）。
  - 結果: 動く 73（一覧で「動いた」になった）・鍵や相手のアカウントが要る 23・入力が要る（宣言と違う）7・一時的に失敗 1・入力が要るので呼んでいない 17・読み取りだけの道具が無いので呼んでいない 37・握手が通らない 9（うち 6 件は同じ相手）。
  - 外した件数: 0。今の決まりでは、外すのは巡回（握手が 2 回続けて失敗）か審査者（`/noah/review/intake`）で、Claude は審査者ではない。握手が通らない 9 件は、巡回と同じく 6 時間あけて確かめ直し、2 回続けて通らない物を外す候補として本人に渡す。2026-11-28 05:26 の 2 回目でも 9 件とも通らなかったので、9 件とも外す候補（d6 の文書の 4.1）。
  - 道具: `node scripts/noah-prod-check.mjs unverified <origin> --write [--limit=N] [--ids=…]`（`scripts/noah-prod-unverified.mjs`。試験は `tests/noah-prod-unverified.test.mjs`）。
- わかっている事: 「接続できる」173 件のうち、165 件は誰も動かしていない（`connect.badge = unverified`）。握手が通っても、道具が鍵なしで動くかは分からない。
- やる事: 本人の許可を取ってから、読み取りだけの道具を 1 回ずつ呼ぶ（`NOAH_PROBE_L2` と同じ考え。相手の 1 分の上限を守る）。鍵が要る・壊れている物を記録し、壊れている物は一覧から外す（今の「続けて失敗したら外す」の決まりに合わせる）。
- 合格: 165 件の結果の表（動く・鍵が要る・壊れている）と、外した件数。

### D7 押す所を 44px 以上に（全部の画面）

- **2026-11-27 本番で全部の画面を測って直した**（枝 `claude/ice2/noah-final-fixes`）: 本番の確かめの道具（`scripts/noah-prod-check.mjs pages`）で、`app/noah` の全部の画面と星座名の URL（74 画面。利用開始の /noah/account を含む）を 390px・1280px、本人の有無で測った。はみ出しは 0。小さい押す所は 390px で 37 画面・219 個、1280px で 47 画面・196 個（チェックボックスの行・開く印・選ぶ欄・アイコンのボタンも数えた。前の 10 画面の歩きは、これらを数えていなかった）。
  - 直し方: Noah の殻の中身の箱（`components/noah-service-shell.module.css` の `.content`・`.gridBody`）に、全部の画面で同じ下限を掛けた（ボタン・選ぶ欄・開く印・タブ・リンク・チェックボックスの行を 44px 以上。詳しさ 0 の `:where` なので、各画面の CSS が書いた表示・幅はそのまま）。各画面の CSS が 44px より小さく書いていた所（30〜43px）は、その CSS を 44px にした（`noah-pins`・`noah-mac-handoff`・`sky-tool-workspace`・`sky-mcp-center`・`sky-library`・`sky-commerce`・`sky-application`・`sky-output-center`・`rockstar-account`）。全体の CSS の部品（`.rock-button`・`.studio-*`・`.sky-*`）は、Noah の画面の中だけ 44px にした（ほかのサイトの画面は変えない）。
  - 確かめ: 直した CSS を本番の画面に足して測ると、74 画面 × 2 つの幅で小さい押す所 0・はみ出し 0（利用開始の画面は、ログインと新規登録を開いた形も）。試験は `tests/noah-tap-floor.test.mjs`（下限の規則）・`tests/noah-help-tap.test.mjs`（/noah/help の 2 つ）。公開の後に、本番で同じ道具で測り直す。
  - 審査者の画面（`/noah/review` の下）は、審査者でない人には 404（決めた通り）なので、この道具では測らない。
- **2026-11-24 本番で測った**（PR #50 の後の公開。`scripts/noah-public-walk.mjs`）: `/noah`・`/noah/ready`・`/noah/explore`・`/noah/profile`・`/noah/saved`・`/noah/activity` は、はみ出し 0。小さい押す所は `/noah` の「注目のAgent」の「すべて見る」（73×40px）だけ。44px にした（`tests/noah-store-heading-tap.test.mjs`）。
- **2026-11-23 Claude が主な 9 画面を済ませた**（枝 `claude/ice2/noah-taps`）: 手元の本番と同じ build で、`/noah`・探す・保存・マイAgent・実行中・登録情報・追加・利用状況・登録サポートが「small 0」。PR #37（Agent Store）の行の評価の札（30px）・「その他の操作」（38px）・`productPill`（40px）も 44px にした（枝 `claude/ice2/noah-store-taps`。本番の行に同じ規則を足して 44px になる事を確かめた）。残り: ほかの画面。

- わかっている事: 頭の部分と登録情報の画面は直した。残り: 「保存したもの → Agent」の「下書きを再開・新規登録」（25px）、利用状況の「Agentを確認する →」（19px）、チェックボックス、ほかの画面。
- やる事: `scripts/noah-public-walk.mjs` を `/noah` の下の全部の画面で動かし、出た物を直す。
- 合格: 全部の画面で「small 0」。

### D8 サインインの行き先

- **2026-11-27 Claude が残りを済ませた**（枝 `claude/ice2/noah-final-fixes`）: #91 の後に入った 2 つ（`components/noah-first-earning.tsx` の「サインイン」、`components/noah-shared-compute.tsx` の「ログインする」）が、まだ `/noah/account` へ行っていた。どちらも API がブラウザだけの本人に 401 を返すので、同じ画面へ戻り続けて進めなかった。`noahSignInHref`（ChatGPT のサインイン、元の画面へ戻る）にした。合格の試験は `tests/noah-signin-destination.test.mjs`（`components/noah*.tsx` と `app/noah` の、「サインイン」「ログイン」と書いた全部のリンクが `/noah/account` へ行かない）。`components/noah-connect-button.tsx` の接続の前の移動（`noahReadyAccountHref`）は、ブラウザだけの本人で足りるので、そのまま（既存の試験が固定している）。
- 2026-11-26 [PR #91](https://github.com/iceiceice999/rock/pull/91) を正本に統合し、Sites v257で公開した。認証が必要な接続・登録・保存・審査ではChatGPTのサインインへ進む。選んだAgentや道具を戻り先に引き継ぐ仕様と回帰試験を入れた。

- 2026-11-23 Claude が調べた: `/noah/account` は、元の画面へ戻すだけだが、戻った先で「ブラウザだけの本人」が自動で作られるので、ブラウザの本人で足りる画面では、行き止まりにならない。行き止まりになり得るのは、本当のサインインが要る画面（例: `noah-launch.tsx` の「自分のAgentとMacを管理するには」）。ただし、その行き先は既存の試験（`tests/noah-launch-ui.test.mjs` など）が `/noah/account?…` で固定している。試験を書き換えずに直せないので、本人の判断に回す。

- わかっている事: いくつかの画面の「サインイン」は `/noah/account?mode=login&returnTo=…` へ行く。`/noah/account` は会員の表を外したので、すぐ元の画面へ戻る（サインインにならない）。使っている所: `components/noah-agent-feedback.tsx`・`noah-agent-upload-form.tsx`・`noah-boards.tsx`・`noah-launch.tsx`・`noah-pin-grid.tsx`。
- やる事: ブラウザの本人で足りる所は、リンクを出さない。本当にサインインが要る所（招待の受け取りなど）は、`/signin-with-chatgpt?return_to=…` にする。
- 合格: Noah の画面に、`/noah/account` へ行く「サインイン」が無い試験。

### D9 Mac だけの機能を、公開の画面で分かるようにする（本人の判断 Q1・Q5）

- **2026-11-23 決めて、Claude が済ませた**（枝 `claude/ice2/noah-launch`）: 「ココナラの仕事」は Mac で開いた時だけメニューに出す（`tests/noah-mac-menu.test.mjs`）。「自分のAgentを追加」でコードを選ぶと、Mac で動く事とスマホから使う道を書く（`tests/noah-upload-runs-on.test.mjs`）。`/noah/billing` は、既存の試験（`tests/noah-route-unification.test.mjs`）が `/sky/billing` と同じ画面として固定しているので、残した（リンクも sitemap も無い）。外すなら、`services/sky-web/noah-page-routes.mjs` の対応表と試験を、本人の判断で変える。`/noah/free-cloud` は、どこからもリンクが無く、運営でない人には API が 401 なので、残した。

- わかっている事: メニューの「ココナラの仕事」は「このMacに接続」だけ。追加した Agent の詳細は「自分のMacを選んで接続・実行」だけ。「自分のAgentを追加」のテンプレートは、Mac の中のモデル（qwen3:4b）を使う形。`/noah/billing`（月次請求のテスト）は公開のままで、中の API は 404。`/noah/free-cloud` は運営 1 人だけが使える会話の画面。
- やる事: 本人の判断が要らない物（`/noah/billing` と、運営でない人の `/noah/free-cloud`）は、公開の画面から外す（404 か、`/noah` へ戻す）。ほかは本人の判断を待つ。
- 合格: 知らない人が開いて、先へ進めない画面が無い（D7 の道具と、各画面の文で確かめる）。

### D10 ホームの並びと、Noah 自身の案内（本人の判断 Q4）

- **2026-11-23 決めて、Claude が印を付けた**（枝 `claude/ice2/noah-launch`）: 出し続ける。カードの下の行を「Noahの案内（広告を含む）」にした（`tests/noah-card-origin.test.mjs`）。送信先の名前は詳細の画面に出す。残り: 並びの決まりを spec-115 と合わせる事。

- わかっている事: ホームの先頭 3 件は、Noah 自身の「広告を含む」案内。提供元が `noah-revenue-agents.mr-kirin999.workers.dev` と出る。「接続できる」の並びは、確かめた時刻の新しい順（`selectNoahDirectory` の `source === 'noah'`）で、人気の順ではない。
- やる事: 本人の判断の後で、提供元の名前と「Noah の案内（広告を含む）」の印を直す。並びの決まりを spec-115 と合わせる。

### D11 検索の続き

- **2026-11-23 Claude が 70 語で確かめて足した**（枝 `claude/ice2/noah-search-words`）: 2026-11-22 に読んだ「すべて」1,957 件に、よく頼まれる仕事の語 70 個を当てた。0 件だった 15 個（プレゼン・スライド・予約・価格・比較・宿題・SNS・運動・ダイエット・タスク・メモ・日記・カスタマーサポート・電話・占い）を辞書に足し、70 個とも 1 件以上になった（`tests/noah-search-words.test.mjs`）。残り: 0 件の時の画面の「英語でも探す」の案内、説明の日本語訳（task 123 の 2.6）。

- わかっている事: 日本語の語を英語の語幹に広げる辞書を入れた（`lib/noah-search-terms.ts`、約 100 語）。
- やる事: 本番の検索の記録（あれば）か、よく頼まれる仕事の語 50 個で、0 件の語を探して辞書に足す。0 件の時の画面に「英語でも探す」の案内を出す。説明の日本語訳（task 123 の 2.6）と合わせる。
- 合格: 50 語の表で、0 件の語が無い（関係のある Agent が無い語は、表に理由を書く）。

### D12 repository-map の製品の正本を、移った先に合わせる

- 2026-11-26 ローカル候補で、製品と契約の正本を `iceiceice999/rock` にそろえ、`k999ln/rock` を旧PRとソースの履歴として保全。`npm run repository:check` で検証する。

- わかっている事: `data/repository-map.json` と `scripts/check-repository-map.mjs` は、製品の正本を `k999ln/rock` としている。AGENTS.md の 8 は `iceiceice999/rock` を正本にした。
- やる事: 2 つを `iceiceice999/rock` に合わせ、`k999ln/rock` を履歴の扱いにする。
- 合格: `npm run repository:check` が通る。

### D13 旧リポジトリにだけある変更を移す（本人の許可）

- わかっている事: `k999ln/rock` の main には、移った後に #421（task 125・126 の指示書と収集の直し）と #425（task 125 の 3.7）が入った。`iceiceice999/rock` の main には無い。
- やる事: 本人の許可の後で、同じ変更を `iceiceice999/rock` に PR で入れる（task 番号 125・126 は、こちらでも同じ番号にする）。
- 済み（2026-11-28 に確かめた）: `iceiceice999/rock` の main に、#421 と同じ中身の 7ae9a04d（2026-11-22「Merge pull request #421: Noah が自分で探す（task 125・126 の指示書）」）と、#425 と同じ中身の 98904606 がある。#421 で変わった 14 ファイルのうち、コード・試験・指示書・`data/noah-scout-curators.json` の 9 ファイルは k999ln の merge（849b6007）と 1 バイトも違わず、`docs/services/noah-agent-collection.md` は最後の空行 1 つだけ違う（ほかの 4 ファイルのうち、CHANGELOG と 07 の行はそのまま、00-index の 125・126 の行と README の収集の段落は、その後に書き直された形で入っている）。#425 の `codex/tasks/125-noah-scout.md` も d5c1c16e と同じ。移す物は残っていない。

### 2026-11-26 ナビゲーションの重複撤去

- 本人指示により、自分のAgent・実行中・保存したものの横タブを撤去し、既存の共通メニューへ統一する。
- 合格条件: PC 1280pxの左メニューとスマホ390pxのメニューから3画面へ進める。各ページに重複する横タブが無い。見出し・保存内容の絞り込み・旧URLの読み取りを維持する。
- [PR #85](https://github.com/iceiceice999/rock/pull/85)。既存の画面・URLテスト7件成功。PC 1280pxとスマホ390pxで重複タブ撤去とメニュー遷移を確認。全体検証と公開状態はPR本文へ記録する。他の未受入項目は継続。


### 2026-11-26 研修Agent詳細の画面構成

本人の手描き参照に従い、全面スクリーン → Agent名と右側のインストール → 詳細 → 口コミ・評価へ変更。設定は折りたたみ、インストールから展開。既存project IDで評価を取得。390px/1280pxで確認用データの表示・横あふれなし・設定展開を確認。`npm run typecheck`、対象oxlint、`node --experimental-strip-types --test tests/noah-first-job-ui.test.mjs tests/noah-project.test.mjs tests/noah-theater-player.test.mjs`（28件成功）。PR未作成・公開未実施、全体verifyは未実施。

追補: 本人の追加指示でトップを約30svhへ縮め、初期表示を一画面に収めた。390×667pxではページ高667px、口コミ下端567px。1280×900pxでもページ高900px・横あふれなし。口コミは実データの評価と最大2行の抜粋にし、全文・投稿は既存の評価画面へ。使い方・利用設定は必要時に展開できる。


追補（同日・本人の最終指示）: 公開詳細の「Noahで使う」と利用設定を撤去し、無音・操作部品なしの動画ループ、黒を初期値とした黒白切替と端末保存を追加。「プラグインを追加」は既存の本人用Agent APIへ固定MCP定義を保存し、既存分を再利用、本人用詳細から既存の実行確認へ進む。追加は実行許可にしない。

- 画面確認: 390×667pxと1280×900pxでページ高が表示高と一致。動画はplaying・muted・loopがtrue、controlsはfalse。白への切替と再読込の保持を確認し、黒へ戻した。ローカルAPIへ追加し、保存済み本人用詳細を開けた。公開カタログ・評価は確認用データで、外部への実行・本番への追加は未実施。
- 検証: typecheck・対象oxlint成功。`node --experimental-strip-types --test tests/noah-first-job-ui.test.mjs tests/noah-agent-upload.test.mjs tests/noah-theater-player.test.mjs` 38件成功（重複防止・失敗後再試行・別所有者/別origin/保存先違い・定義改変を含む）。
- 全体との照合: PR #81統合後の `origin/main` = `13f2c6dd971cc40f9cf9f03894551717527210e5` へ追従済み。CHANGELOGと決定記録の競合は両側を保持。作業中差分は未コミット・未公開。プレビューは本番と区別する。

- 最終検証: `PATH="/opt/homebrew/opt/openssl@3/bin:$PATH" npm run verify` 成功。本体5,568成功・失敗0・5 skip、型・lint・build・公開用asset検査・API/CSV・進捗同期検査まで完走。初回の新文言翻訳不足と旧導線の結合試験を修正し、プラグイン追加→本人用詳細→準備票実行→共通Work保存・再読込・本人分離を実Worker/SQLiteの合成環境で再確認。既定OpenSSL 4は既存署名試験の対象外なので導入済みOpenSSL 3を使用し、ローカルlisten制限は検証時だけ解除。本番公開・実データの実行成功を意味しない。

- 映像境界の追補: CSSのみで控えめな発色・スクリーン質感と下端12pxぼかし＋テーマ色へのフェードを追加。390×667pxの黒白、1280×900pxの黒で目視確認し、縦横のはみ出しなし。文字と操作部品はぼかし範囲外。前記全体verify後のCSS変更であり、今回の検証は表示確認とdiff検査。未公開。

- 映像高さの再訂正: 固定30svhを廃止し、本文以外の空きを全て映像へ配分。1280×900pxで映像528px、390×667pxで284pxとなり、両方ともページ高は表示高と一致。モバイルの映像は左寄せで元動画の文字位置に合わせる。

- 表示設定の移動: 黒白切替を `/noah/preferences` へ移し、詳細の太陽・月ボタンを撤去。端末保存と画面間共有を共通hookへ集約。白モードにも黒いフェードが適用されたCSSの指定誤りを修正し、多段の透明度で背景色へ接続。設定→白の詳細→設定→黒の詳細を実画面で確認（390px／1280px）。関連26試験と対象lint成功。前記全体verify後の追加変更、未公開。

- 全画面への表示モード反映: NoahShellの全分岐で保存済みテーマを共有。ホーム・一覧・公開/本人用Agent詳細・工程・利用条件・入力欄・口コミ・設定・登録・成果の共通色をテーマ対応にした。画像・動画・表紙の色は維持。390px/1280pxで設定切替、研修詳細、通常Agent詳細、追加済み詳細、開発画面を確認。画面間のテーマ共有と暗色の文字コントラストの試験を追加。ローカル本番ビルドの9経路・8ヘッダーを再実測し、変更したNoahShellの入力ハッシュ記録を更新（Wrangler 4.168.0使用）。未コミット・未公開。

- 全画面テーマの最終検証: `PATH="/opt/homebrew/opt/openssl@3/bin:$PATH" npm run verify` の本体5,570成功・失敗0・5 skip、型・lint・関連パッケージ検査成功。ビルド前に検証用Workerが生成したdist内状態の保全が必要となったため、そのWorkerを停止して状態を `/private/tmp/noah-theme-security-state-20261126-0924` へ退避後、`npm run build` とverifyの残り（release:web-bundle:check、release:web-assets:check、test:api、mission:check、work:check、bot:check）を再開して全て成功。asset参照424件・欠落0、仕事API1,918・CSV385 assertions成功。最終ビルドのHTTP検査、release:check、design:checkも成功。実行はローカルの合成環境であり、本番公開・外部Agent実行の証拠ではない。

- 共通雛形の確認: 接続対応・収集・紹介・本人用の詳細を共通部品へ移した。Mizanの390×667pxと1280×900pxで縦横のあふれなしを確認。研修以外は各Agent自身の素材を使用する。公開評価は正規IDへ解決し、失敗時は読み込めない旨を表示。最新mainの検索・ナビゲーション・プロフィール変更を統合し、型検査と関連60試験が成功。

- [PR #90](https://github.com/iceiceice999/rock/pull/90)。統合後の本番build・HTTP検査（9経路/8ヘッダー）・release:check・公開asset検査（414参照、欠落0）が成功。公開後のmain SHAとSites版はPRに追記する。

- 第249版の本番確認で接続対応Agentの口コミID解決に400を検出。掲載済み系列だけを正規評価IDへ解決する読み取り専用経路に修正。画面から実APIを通す回帰試験を含む関連29試験成功（[PR #94](https://github.com/iceiceice999/rock/pull/94)）。

### 2026-11-26 左サイドバー撤去

本人の添付画面の指示に従い、`noah-shell.tsx` の左サイドバーを撤去。既存の上部メニューをPC・スマホ共通にし、本文を1列に変更。ローカル `/noah/profile` を390×844px・1280×900pxで確認し、aside 0・横あふれなし、メニュー内のAgent・実行中・保存・登録情報・操作の設定を確認。`npm run typecheck`、`npx oxlint components/noah-shell.tsx`、`node --experimental-strip-types --test tests/noah-ready-ui.test.mjs tests/noah-mac-menu.test.mjs` 成功。全体verify・PR作成・公開は未実施。

追補: 本番との同期後はmainの整理済みメニューを採用し、登録情報と任せる範囲は人型アイコン、検索とタイムラインはホームに統合する。左サイドバー撤去だけを追加差分として維持。同期と環境差分はtask138の19時台の記録を参照。
