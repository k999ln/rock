# 小さな道具を作って売る（考える役と作る役）

2026-12-03 作成。本人指示（同日）にもとづく。実装: [`lib/noah-small-tools.ts`](../../lib/noah-small-tools.ts)（考える役）・[`lib/noah-small-tools-catalog.ts`](../../lib/noah-small-tools-catalog.ts)（道具の一覧）・[`lib/eve-part-extension.ts`](../../lib/eve-part-extension.ts)（作る役）・[`toolkits/small-tools/`](../../toolkits/small-tools/)（道具の中身）・[`scripts/noah-small-tools.mjs`](../../scripts/noah-small-tools.mjs)（選ぶ・作る・確かめる）・[`lib/noah-business.ts`](../../lib/noah-business.ts)（稼ぎ方の設計図の型「tool」）。試験: [`tests/noah-small-tools.test.mjs`](../../tests/noah-small-tools.test.mjs)。

ここで「小さな道具」は、1 つの仕事だけをする道具のこと。ブラウザの拡張機能と、ページを開けばそのまま使える Web の道具の 2 つの形がある。

- 本人が言う一言:「こういう拡張機能を作っていい感じに販売するAIエージェント…需要を調べて、どういう拡張機能がよくダウンロードされるのか、そして横展開してChrome以外の拡張機能や…一つの仕事しかないツール…を考えてどんどん作るエージェントが欲しい、考えるエージェントとその他多数のそれを作るエージェントを今作ってNoahに搭載して」「２ドルとかでも購入ハードル低くて必要な機能だったら思考〇で買ってくれる」
- Goal（Eve が作る）: 目的＝1 つの仕事だけをする道具を、無料の回数のあとに少額で売り、検索から来た人に使ってもらう。作って置いておくと積み上がる収益にする / 入力＝道具の一覧、測った需要（出どころのある数だけ）、配る場所の決まり、本人が決めた値段と無料の回数 / 期待成果＝確かめに通った拡張機能、ストアの説明、検索の言葉ごとの入口のページ、売上の記録 / 予算上限＝端末の中だけで動く道具は月の費用 0 円（サーバーや AI が要る道具は、今は作らない）/ 要る権限＝配る場所の開発者アカウント、決済のアカウント、サイトの置き場所（どれも登録・値段・提出は本人）。
- Eve がつなぐもの: 考える役 `eveThinkTools`（何から作るかを点で並べる）、作る役 `eveBuildSmallTool`（仕様から拡張機能・説明・入口のページを組み立てる。部品の名前は `eve-part:small-tool-builder`）、確かめる処理 `scripts/noah-small-tools.mjs check`（実際の Chromium）、今ある部品（[需要を調べる](../../lib/eve-part-research.ts)・[規約を読む](../../lib/eve-part-terms.ts)・[置き場に出す](../../lib/eve-part-host.ts)）。新規の能力: `tool.spec`・`tool.build`・`tool.test`。
- AMC の工程（設計図の型「tool」の 1 本。全 23 工程）:
  1. 配る場所・サイトの置き場所・決済の規約を確かめ、登録する（担当: Eve が確かめ、本人が登録）— 合格条件: 規約の確かめが登録より前にある。
  2. 検索の多い言葉と、今ある道具の足りない所を調べる（担当: Eve）— 合格条件: 需要の数には出どころと確かめた日がある。
  3. 作る道具を 1 つの仕事に絞り、仕様を書く（担当: 考える役）— 合格条件: 作らない物に当たらない。同じ仕事の道具が一覧に無い。
  4. 値段と無料の回数を決める（担当: 本人）— 合格条件: 本人が決めた数が記録にある。
  5. 道具を作る（担当: 作る役）— 合格条件: 作る役の点検（下の「守る事」）が 0 件。
  6. 実際のブラウザで確かめる（担当: 確かめる処理）— 合格条件: 道具の仕事・無料の回数・有料の切り替え・入口のページの全部の確かめに通る。
  7. 説明と画面の写真を作る（担当: Eve）— 合格条件: 料金・権限の理由・プライバシーが書いてある。
  8. 入口のページを作り、特定商取引法の表示を本人が確かめてから公開する（担当: Eve と本人）— 合格条件: その言葉の仕事が、そのページで終わる。
  9. 配る場所の決まりを点検する（担当: Eve）— 合格条件: 目的が 1 つ・重複しない・説明に料金・権限が最小。
  10. 決済に商品と値段を登録する／審査に出す（担当: 本人が押す）— 合格条件: 点検・決済・入口のページが揃ってから。
  11. 問い合わせに答える／売上を読む／続けるかを決める／入金を確かめる（担当: Eve、入金は本人）。
- Jev の合格条件: 作らない物（下の表）に当たる道具を作った数 0。同じ仕事の道具を 2 つ出した数 0。売る版に、サイトを読む権限（host_permissions）・外のコード・試験用の切り替えが入った数 0。料金を書いていない説明の数 0。決済・値段・販売者の表示が無いまま売る版を出した数 0。確かめに通っていない道具を審査に出した数 0。出どころの無い需要の数を点に入れた数 0。同じ入力で、並び・作った物が変わった数 0。
- 出力先: Chromium 系のブラウザ（Chrome・Edge）と、Web のページ（スマホの幅 390 px で読める）。Noah の中では、審査役の画面 `/noah/review/business` に稼ぎ方の設計図として出る。
- Wallet: 売上は、決済から本人の口座へ入る（設計図の最後の「入金を確かめる」は本人）。新しい課金型は足さない。Noah の中での分け方（作者の分など）は今の決まりのまま。
- hardware profile 依存: phone でも可（選ぶ・作るは Node、確かめは Chromium のある所）。
- 失敗時: 点検に 1 つでも当たったら売る版を出さない。確かめに落ちた道具は、落ちた項目と一緒に記録して止める。
- 記録: 道具の一覧の版（git）、選んだ時の点と理由、作った物の点検結果、確かめの結果（`check.json`）、本人が決めた値段と無料の回数、審査の結果、売上。

## 1. 調べて分かった事（2026-12-03）

| 分かった事 | 根拠（原文の引用） | 出典 |
| --- | --- | --- |
| YouTube などの保存の道具は、Chrome ウェブストアに載せられない | 2026-03-12 の却下の通知「Facilitating unauthorized access to or download of copyrighted content or media, specifically, YouTube.」 | [Chromium Extensions の相談](https://groups.google.com/a/chromium.org/g/chromium-extensions/c/K17UE-7Bjgs)・[Program Policies](https://developer.chrome.com/docs/webstore/program-policies/policies) |
| 本人が例に挙げた道具は、ストアではなく自分のサイトから配っている | サイトに Chrome ウェブストアへのリンクが無く、導入のページから入れる形。無料は 480p まで、高画質などは 1 日の回数に上限 | [tubly.download](https://tubly.download/) |
| 同じ中身を名前だけ変えて何本も出すと、消される | 「submit multiple extensions that provide duplicate experiences or functionality on the Chrome Web Store.」 | [Program Policies](https://developer.chrome.com/docs/webstore/program-policies/policies)・[迷惑行為の決まりの Q&A](https://developer.chrome.com/docs/webstore/program-policies/spam-faq?hl=ja) |
| 道具の目的は 1 つ | 「An extension must have a single purpose that is narrow and easy to understand.」 | 同上 |
| 有料の事は、入れる前の説明に書く | 「you must make that clear in the description that the user sees when choosing whether to install it.」 | 同上 |
| ストアの決済は無い。自分で用意した決済で受ける | 2021-02-01 に、既存の課金も止まった | [決済の廃止の案内](https://developer.chrome.com/webstore/cws-payments-deprecation) |
| 中身の無いページを大量に作ると、検索に出なくなる | 「Scaled content abuse is when many pages are generated for the primary purpose of manipulating search rankings」「Sites that violate our policies may rank lower in results or not appear in results at all.」 | [Google 検索の迷惑行為の決まり](https://developers.google.com/search/docs/essentials/spam-policies) |
| 拡張機能の大半は、ほとんど使われない | 111,933 本のうち約 85% は利用者 1,000 人未満（2024 年） | [DebugBear](https://www.debugbear.com/blog/chrome-extension-statistics) |
| 小さな有料の道具で、売上を公表した例がある | GoFullPage 月 1 万ドル（2021 年、有料版は月 1 ドル）、Night Eye 月 3,100 ドル、CSS Scan 総額 10 万ドル以上（2020 年、買い切り 69 ドル）。年が古く、今の額ではない | [ExtensionPay の記事](https://extensionpay.com/articles/browser-extensions-make-money) |
| 無料から有料へ移る人は 2〜4% | 有料の拡張機能 7 本を持つ個人の公表。有料の案内は、上限に届いた時に出すと効きやすい | [dev.to の記事](https://dev.to/ktg0215/monetizing-chrome-extensions-with-freemium-real-numbers-from-7-paid-extensions-5cj) |
| note は「必ずもうかる」のような言い方と、買った人が損をする商材を禁じている | 「「必ずもうかる」等、ユーザーに著しい誤解を招く表現を用いたもの。」「マルチ商法等、当社がユーザーに不利益をもたらすと判断する情報商材。」 | [note のコミュニティガイドライン](https://www.help-note.com/hc/ja/articles/4409925863193) |

拡張機能を作る既存の AI（Emergent・Kromio・Manus・MindStudio・公開のコード 1 件）は、作る所までを受け持つ。ストアへの提出と決済までを自動でやると書いた物は、見つけた範囲には無かった（[比較の記事](https://emergent.sh/learn/best-ai-chrome-extension-builders)。この記事は Emergent 自身が書いた物）。一覧は `NOAH_TOOL_BUILDERS_SEEN`。

## 2. 決めた形（既定案。本人が変えられる）

1. **真似るのは売り方の型だけ。** 「1 つの仕事だけの道具・無料の回数のあとに少額・検索から来る」を使う。保存の道具そのものは作らない。
2. **道具は別々の仕事だけ。言葉の違いは入口のページで受ける。** 「1000 種類」は、道具を 1000 本にせず、別々の仕事の道具（今 204 個の案）と、検索の言葉ごとの入口のページで作る。入口のページは、その言葉の仕事がそのページの中で終わる物だけを作る（例: 「全角 半角 変換」のページは、開くとその変換が選ばれていて、実際の変換の例が書いてある）。
3. **権限は最小。** 今の 6 本は、保存（storage）と、アイコンを押した時だけ開いているページを読む権限（activeTab・scripting）しか使わない。すべてのサイトを読む権限は付けない。
4. **文字を外へ送らない。** 今の 6 本は、端末の中だけで動く。有料版を有効にする時だけ、購入した鍵を確かめ先へ送る。
5. **無料の線は、端末の中で数える。** 入れ直すと 0 に戻る。少額の道具なので、ここは追わない。
6. **値段・無料の回数・決済の登録・審査への提出は本人。** 作る役は、決済の行き先・確かめ先・値段・販売者の表示が無いと、売る版を出さない。

## 3. 作らない物

`NOAH_TOOL_EXCLUDED`（8 件）。名前・説明・検索の言葉に当たる語がある道具は、考える役が選ばず、作る役が止める。

| 作らない物 | 理由 |
| --- | --- |
| 動画・音声・有料の物を保存する道具 | ストアが載せない（1 章） |
| 同じ中身の名前違い | ストアが消す。アカウントが止まる |
| 関係の無い機能の詰め込み | 目的は 1 つ |
| 説明への言葉の詰め込み | ストアの決まり |
| 有料を隠す | ストアの決まり |
| 中身の無い入口のページの大量生産 | 検索の決まり |
| ログイン・課金・試用の壁を外す道具 | Noah の今の決まり（`NOAH_COLLECTION_CIRCUMVENTION`）と同じ |
| 他人のサービスの中での自動操作（自動いいね・自動購入など） | サービスの規約。推し活の決まり（`NOAH_OSHI_EXCLUDED`）と同じ考え方 |

## 4. 今ある物（2026-12-03）

| 物 | 数 | 中身 |
| --- | ---: | --- |
| 道具の案 | 204 | 分類 30。端末の中だけで動く 190、サーバーや AI が要る 14 |
| 今作れる道具 | 6 | 文字数カウント、文字のまとめて変換、リンクを写す、表を CSV に、ページの見出しチェック、再生の速さ |
| 入口のページ | 44 | 6 本の日本語と英語（12）＋「文字のまとめて変換」の変換 16 種の日本語と英語（32） |
| 稼ぎ方の設計図 | 566 | 前からの 470 ＋ 型「tool」96（分類 × 配る場所。今作れる配る場所は 70、後回し 26） |
| 配る場所 | 9 | 今作れる: Chrome・Edge・Web。後回し: Firefox・VS Code・Figma・Google Workspace・WordPress・Shopify |

確かめた結果（`check`、実際の Chromium、2026-12-03）: 6 本、51 項目、不合格 0。確かめた事は、拡張機能が入って画面が開く・道具ごとの仕事（文字数 11・CSV の中身・Markdown のリンク・全角から半角・見出しの段の飛び・動画が 1.5 倍になる）・無料の回数を使い切ると動かない・違う鍵では有料にならない・正しい鍵で有料になる・開き直しても有料のまま・入口のページの中で道具が動く・言葉ごとの入口が例と同じ結果を出す。

確かめていない事: ツールバーのアイコンを実際に押す操作（自動にできないので、開発版だけにある「手元の試験のページを読む権限」で同じ処理を確かめた）。Firefox。本物の決済。ストアの審査。売上は 0 円（まだ何も公開していない）。

## 5. 点の付け方（考える役）

点 = 40（中身がもうある）+ 20（端末の中だけで動く）+ 10（Web の道具にもなる）+ 10（同じ分類に、売上を公表した有料の道具がある）− 15（サーバーや AI の費用が要る）+ 需要（測った月の検索数か、ストアの同じ仕事の利用者の数がある時だけ。10 × log10(数)、上限 50）。

需要の数は、今は 1 つも入っていない（測っていない）。検索の言葉は候補で、月の検索数ではない。数は、広告の管理画面のキーワードの道具・公開した後の検索の管理画面・ストアの同じ仕事の道具の利用者の数から、出どころと確かめた日を付けて入れる。

## 6. 使い方

```sh
node --experimental-strip-types scripts/noah-small-tools.mjs plan
node --experimental-strip-types scripts/noah-small-tools.mjs check --out=<Git の外の dir>
node --experimental-strip-types scripts/noah-small-tools.mjs build --out=<Git の外の dir> --mode=release \
  --price-ja='月 300 円' --price-en='$2 / month' --checkout=https://… --verify=https://… \
  --seller='販売者の名前' --contact=https://… --legal=https://… --store-url=https://…
```

鍵の確かめ先（`--verify`）は、`{ "product": 道具の名前, "key": 鍵 }` を受け取り、`{ "valid": true か false, "until": 期限（ミリ秒） }` を返す。決済の会社は決めていない（7 章の問 3）。

## 7. 決めていない事（本人への問い）

| 問 | 事 | 既定案 |
| --- | --- | --- |
| 1 | 値段（本人の言葉は「2 ドルぐらい」）と、月額か買い切りか | 入れていない。作る時に渡す |
| 2 | 無料の回数（本人の言葉は「使用 2 回目以降は課金」） | 1 日 5 回まで無料 |
| 3 | 決済の会社（ExtensionPay は手数料 5% で Stripe が要る。ほかの候補は未調査） | 未定 |
| 4 | 販売者の名義と、特定商取引法の表示 | 今までの決め（名義はノエル個人。住所・電話の出し方は本人が決める） |
| 5 | 最初に審査に出す道具 | 文字数カウント（日本語の検索が多そうだが、数は未計測） |
| 6 | 入口のページを置くドメイン | 未定 |
| 7 | 次に中身を作る道具の順 | 点の高い順（`plan` の出力） |
| 8 | サーバーや AI が要る道具（数式の画像を LaTeX にする、など）を作るか | 今は作らない。費用と、文字や画像を外へ送る説明が要る |
| 9 | Chrome ウェブストアに出せない物を、自分のサイトから配る形を使うか | 使わない |
| 10 | Eve の部品の登録簿と Jev の確かめの記録に、作る役を入れるか | 入れていない（確かめの見本の仕事を決めてから） |
