## 2026-12-04

- Eveのブラウザ試験（`tests/noah-eve-browser.test.mjs`）が、ページの読み込み中（`document.body` がまだ無い時）に確かめを走らせて落ちていたのを、その間は「まだ」として待つように直した。確かめる中身は変えていない。PR #186のCIの`verify`がこの試験で落ちていた（[PR #FINALEVEWAIT](https://github.com/iceiceice999/rock/pull/FINALEVEWAIT)）。
- Noah・Eveの未反映PRと文書を重複なく統合。戻る履歴・管理メニュー・相棒案内を両立し、旧保存差分の再適用を避けた（task138、[PR #185](https://github.com/iceiceice999/rock/pull/185)、公開前検証中）。

- Noahの画面を閉じてMacで依頼を続ける条件と、本人用Pixelでオフラインの文章生成・保存ができる範囲をサービス文書に記載（task84、[PR #176](https://github.com/iceiceice999/rock/pull/176)）。
- Spider実装のPR #174によるmain統合を照合し、PR #134を最新mainへ同期。README・設計決定・検証記録を更新（[PR #134](https://github.com/iceiceice999/rock/pull/134)、本番有効化は未確認）。

- Noahの定期収集が同日2回起動し、成人向け創作・案件応募・商品出品を含む掲載内容を公開したことを運用記録に追記（[PR #178](https://github.com/iceiceice999/rock/pull/178)）。
- Agent別の開発費と配当の試算（[PR #174](https://github.com/iceiceice999/rock/pull/174)）への案内と、平均受取額・継続率・eSIM導入条件を事業設計とREADMEに反映（[PR #179](https://github.com/iceiceice999/rock/pull/179)）。

- 8ジャンル・32機能のシステム間の接続と進捗をまとめた[12月3日版の統合設計書](docs/assets/avokado-system-design-20261203.pdf)を収録（[PR #180](https://github.com/iceiceice999/rock/pull/180)）。
- NoahのSORACOM問い合わせ受付 #40809 の送信記録を申請資料とtask11に復元し、未送信の旧文案と区別（[PR #182](https://github.com/iceiceice999/rock/pull/182)）。
- Spiderの個人用巡回にPaperQAとCheck Point Researchを追加し、Tor提供と地下での利用の根拠を個別に記録・通知するようにした（[PR #183](https://github.com/iceiceice999/rock/pull/183)）。

- 別チャットの保存用ブランチからNoahの相棒と登録、Eveの既存Agent取り込み、Spiderの検査、miiの検証資料、Codexの担当設定を統合（task138、[PR #174](https://github.com/iceiceice999/rock/pull/174)）。

- Noahの監査で見つけた不具合を修正。Agent詳細の「接続」が公開終了の `/noah/account`（410）で行き止まりになっていたため、スマホのカードと同じく、ブラウザだけの本人がその場で接続できるようにした。404・410をロゴ・検索・ホームへのボタンがある画面に変更。札を持たない人は試行の入口を読まない（ホームの毎回の404を解消）。表紙の映像を30日保存。
- Noahの見た目の統一。購入履歴・利用状況・使い方・回線などの画面を、暗い表示ではNoahと同じ色の組に変更し、二重に出ていた白い見出しの帯を読み上げ用だけにした。紫と青緑の差し色をオレンジにそろえた（操作の設定・Macをつなぐ・機能を追加）。クラウドの設定の、黒地に暗い緑で読めなかった文字を修正。PCのホームのカードの説明文の濃さを基準（4.5）以上にした。
- スマホの検索結果を一覧（2列）に変更（ホームの1枚ずつの表示はそのまま）。「自分が登録したAgent」の検索欄の折り返しを直し、空の時に「Agentを追加」を表示。新しく見つかったAgentの詳細に、Agentごとの題・説明・正規URLを付けた。

## 2026-12-03

- Noahに、1 つの仕事だけをする小さな道具（拡張機能・Web の道具）を作って売る稼ぎ方を足した。考える役 `lib/noah-small-tools.ts`（道具の案 204）、作る役 `lib/eve-part-extension.ts`、中身 `toolkits/small-tools/`（今作れる 6 本を Chromium で 51 項目確かめた）、設計図の型「tool」96 本（470 → 566）。保存の道具は作らない。公開・売上はまだ無い（PR #169）。

- Noah の「お金を会社で受けてから配る形」の設計案を `docs/noah/drafts/company-receives-then-shares-20261204.md` に追加（下書き。決定ではない。3 通目の音声メモと今の設計のつき合わせ、本人への問い 21 件）（PR #170）。

## 2026-12-03

- Noah の Agent の家系図・エージェントエンジニアへの支援・計算量からの取り分・プロフィールカードの設計案を `docs/noah/drafts/agent-lineage-support-share-20261203.md` に追加（下書き。決定ではない。本人への問い 27 件）（PR #170）。

- Noahの「仕事・成果」と「Agent・ストア」を「Agent管理」に統合し、旧URLからも同じ仕事・保存内容を開けるようにした（[PR #168](https://github.com/iceiceice999/rock/pull/168)）。
- EveのAgent Engineeringに設計雛形・既存LLMの例題比較・Noah用ZIPの生成を追加（[PR #168](https://github.com/iceiceice999/rock/pull/168)）。
- Noahの4分類の管理ページを本番の公開ルートに登録（PR #167）。
- Noahの三点メニューから4つの管理ページを開き、各ページ内で管理項目を切り替えられるようにした。プロフィールの重複一覧を削除（PR #166）。
- Noahの右上の三点メニューとプロフィールの管理先を4分類に揃えた（PR #165）。

## 2026-12-01

- Noahのスマホホームで、短い横スワイプでも左で次のAgentへ進み、右で接続操作に進めるようタッチ判定を修正（[PR #163](https://github.com/iceiceice999/rock/pull/163)）。
- Noahに成人向け創作4件・案件応募2件・商品出品5件を追加。GitHubとnpmで同分野の多言語巡回を開始する実装を追加した（[PR #162](https://github.com/iceiceice999/rock/pull/162)）。
- Noahホームの17件を上下余白なしの16:9のGIFにし、映像の下にAgent名、詳細画面に動画を表示（[PR #161](https://github.com/iceiceice999/rock/pull/161)）。
- 本人提供の動画を割り当てた17件を、Noahホームの初期表示の先頭に移動（[PR #160](https://github.com/iceiceice999/rock/pull/160)）。
- Noahの公開Agent 17件に、本人提供の6秒の無音動画を1本ずつカードの表紙に割り当てた（[PR #159](https://github.com/iceiceice999/rock/pull/159)）。
- Noah に成人向け創作3件、顔の差し替え2件、収益化支援4件を追加。顔の差し替えを掲載対象に含め、「エロ系」「顔の差し替え」「稼げる系」で探せるようにした（[PR #157](https://github.com/iceiceice999/rock/pull/157)）。
- Noahの収集・公開検索に成人向けAgentを含め、創作Agent「Uncensia」を掲載候補に追加。本番の定期収集を正本 iceiceice999/rock に切り替えた（[PR #156](https://github.com/iceiceice999/rock/pull/156)）。

- Noahの相棒3体に作業・準備・完了の仕草と固有の台詞を追加。登録画面と仕事一覧で、実際の入力準備や依頼の状態を伝える（task136、[PR #155](https://github.com/iceiceice999/rock/pull/155)）。

- Noahの初回ガチャで相棒を迎え、呼び名の登録と対応サービスの入力確認へ同じ相棒が案内する導線を追加（task136、[PR #155](https://github.com/iceiceice999/rock/pull/155)）。

## 2026-11-30

- Princeton 向けの英語ガイドと、Eve で編集できるクラブ会議の相談例を追加した（PR #154）。

- NoahのスマホタイムラインをAgent1枚ずつにし、左で次へ、右でカード上から接続する操作を追加した（PR #153）。

- Noahのプロフィール上部をホームに戻るロゴだけにし、スマホのAgentカードに横スワイプを追加した（PR #152）。

- Eveで制作したAgentの審査済み版をNoahの共通カード・詳細に揃え、公開工程から掲載先を開けるようにした（PR #151）。

- Noahのタイムラインから開くTool・Agent・収益業務・モデル・配布Packageの詳細構成をEnzo’sに統一（PR #150）。

- NoahのココナラをEnzo’sと同じ詳細構成に揃え、案件管理と応募前チェックの操作欄・サインイン案内を整えた（PR #149）。

- 収益Agentと収益業務パックを共通詳細に移し、記事Toolの入力・サインイン表示をNoahのテーマに統一（PR #148）。

- Noahの出典整理・無料記事・配布版・限定共有の詳細を共通デザインに統一（PR #147）。

- Noahのココナラを共通のAgent詳細に揃え、案件管理と応募前チェックを同じ画面から開けるようにした（PR #146）。

## 2026-11-29

- モデル取込のSpider検査に危険な保存形式・外部コード読込の停止と、GGUF取得後/再利用/推論前の構造検査を追加（toolkits/spider-guard、toolkits/sky-linux-local、task77、[PR #134](https://github.com/iceiceice999/rock/pull/134)・本番未公開）。

- Noahの待機ロゴを反時計回りに着色し、状態文を読み上げ用に変更（PR #145）。

- Noahの読み込みをオレンジに着色する花形ロゴに変更し、一覧下の4つの入口と利用状況をプロフィールに集約（PR #144）。

- Noahのプロフィール上部に残量とリセット時刻を表示し、管理先を目的別に整理。ヘッダーのメーター下端に隙間を追加（PR #143）。

- Noahのプロフィールアイコンに、無料クラウドの日次利用枠の消費割合を示すリングを追加（PR #142）。

- Noahの共通ヘッダーのメニューを三点ボタンに統一（PR #141）。

- Noahのプロフィール上部から表示名・プロフィール画像を編集（PR #140）。

- Noahのプロフィールに表示名と本人向けの入口を置き、登録情報と委任の編集を折りたたんだ（PR #139）。

- Noahのタイムラインから3つのToolと収益業務パックを開き、プロフィールに仕事・保存・初回の売上・自分のAgent、操作の設定に接続とヘルプを追加し、利用明細と販売を各工程へ統合（PR #138）。

- Noahの収益Agentをタイムラインに載せ、制作・掲載・端末画面を整理し、プロフィールに管理画面への入口を集約（PR #137）。

- 「すべての人に、一人ひとりのAgentを」を全体・事業設計の目標に置き、Eveで作る人とNoahで選ぶ人の初成果・再依頼を画面、バックエンド、ER図の受入に反映（[PR #136](https://github.com/iceiceice999/rock/pull/136)）。

- NoahのNotion/Linear本番OAuth登録、resource指定とissuer照合を追加（task144、PR #135）。

## 2026-11-29

- 無料枠のcron上限に合わせ、既存の毎分起動WorkerにNoahの予定・通知起動を追加。署名鍵を分離し、片方の失敗時も他方へ到達することを検証（[PR #123](https://github.com/iceiceice999/rock/pull/123)）。
- Noahの継続利用4機能を既存のブラウザ本人確認へ接続し、管理API・予定起動APIへの権限分離を回帰検証。本番設定と公開はtask144の受入記録で管理（[PR #123](https://github.com/iceiceice999/rock/pull/123)）。

## 2026-11-28

- Agent登録の前後にSpider検査を接続し、自動整理・固定テスト付き修正の採否、原本保持、検知表示と掲載用コピーの再検査を追加（lib/noah-registration-refactor.tsほか、task77、[PR #134](https://github.com/iceiceice999/rock/pull/134)・本番未公開）。

- Noahの無料クラウド予定実行・画面外通知・OAuth更新と再認証・環境別候補選定を既存Work/実行/接続へ追加（task144、[PR #123](https://github.com/iceiceice999/rock/pull/123)。本番有効化・外部アカウントの実接続は未実施）。
- PR #125のeSIM両案とPR #133の採否・見本帳・切替検収を事業設計、画面、API、ER図へ統合し、比較試験の集計を追加（[PR #124](https://github.com/iceiceice999/rock/pull/124)）。

- eSIM月800円の還元控除・カード別払いを両案として残し、定期便の本人回答を最新の決定台帳と統合（[PR #125](https://github.com/iceiceice999/rock/pull/125)）。

- Eve・Noahの次世代設計の研究を、提案として公開した（本人の依頼。本人決定「gitには出していいよ」。特許は追わない）。依頼者が成果に付ける3択（そのまま使う・直して使う・使わない）を「見本帳」にため、次の仕事の検収条件にする案（見本帳と切替検収）、ほかの2案、5人・7日の最小実験、設計書4冊への差し込み本文、公開を強みに変える方法を書いた。設計の決定ではなく、効果は未測定。コードと本番は変えていない（[PR #133](https://github.com/iceiceice999/rock/pull/133)。`docs/noah/next-design-research-20261128.md`。本人決定の記録は `docs/structure/07-decisions-from-minutes.md` の先頭）。
- Noahのホームと検索のカードで、丸い「…」と「保存」が、説明付きのカードでは絵の上に出たままで、絵の中の題（例: 「Enzo's」の「Enz」）を隠していた。2026-11-25の本人の決定「乗せた時だけ出す」を、題名だけのカードに限らず全部のカードに使う: PCはマウスを乗せた時（キーで選んだ時）だけ絵の上に出し、スマホは絵に何も重ねず、カードの右下の「…」から「保存」と「表示しない」を選ぶ（ログインしていない人は「保存」だけ）。説明付きのカードの評価の行はそのまま、Noahの外のカードには出さない（[PR #132](https://github.com/iceiceice999/rock/pull/132)。`docs/noah/spec-115-pin-grid.md` の9章。試験 `tests/noah-card-menu.test.mjs`）。
- Noahのホームに5枚に1枚入る見つかった物（GitHubなど）の詳細でも、説明の日本語の1行を頭に出すようにした。カードは日本語なのに、押すと韓国語・中国語・英語の説明が頭に出ていた。提供者が書いた元の説明は「自動翻訳 · 原文」で読める（spec-74）。頭の絵はカードと同じ（[PR #132](https://github.com/iceiceice999/rock/pull/132)。[task 128 の 9.9](codex/tasks/128-noah-agent-explain.md#99-説明の日本語の-1-行2026-11-28)）。
- Noahの紹介（ホーム・検索・紹介のAPI・収集機の公開）に、公式の製品を名乗る、作者の違うインストーラーを出さないようにした。偽物を配ってマルウェアを入れさせる型で、本番のホームの145枚目に「claude-code-cli-windows-native-installer」（作者の違う「Claude Code CLI Windows Native Installer」）が出ていた（その日のうちにGitHubから読めなくなった）。本番の1,200枚と掲載中の212系列で当たるのはその1件だけ。自分の物を入れる道具や、道具の追加の手伝いは外さない（[PR #132](https://github.com/iceiceice999/rock/pull/132)。`docs/services/noah-agent-collection.md`）。
- Noahの紹介（ホーム・検索・紹介のAPI・収集機の公開）に、利用規約やライセンスをすり抜ける道具（試用のリセット・機械IDの書き換え・クラック・キー生成・ゲームの不正の実行器・個人向けの定額の契約をAPIに変える中継）を出さないようにした。本番のホームの59枚目に「Claude Code Pro Trial Reset & Machine ID」、74枚目に「Codex Roblox Script Executor」が出ていた。本番の1,200枚と掲載中の212系列で当たるのは、その2件と同じ種類のRobloxの実行器2件と、「Claude Pro/Maxの契約をAPIに変える」中継1件だけ（[PR #131](https://github.com/iceiceice999/rock/pull/131)。`docs/services/noah-agent-collection.md`）。
- NoahのAgentの説明を日本語で出すようにした（本人指示「今日ローンチするから大事なことから細部までよろしく」）。掲載中の212系列すべての英語の説明に、日本語の1行を付けた（`data/noah-summary-ja.json`。元の説明に無い数は足さない。試験で確かめる）。ホームと検索のカード・カードの絵の中の字・詳細の頭の説明・共有のカード（og・X・共有の絵）に出し、日本語の語でも検索に当たる。詳細では「自動翻訳 · 原文」を開くと提供者が書いた元の説明が読める。詳細の「こんな事を頼めます」の道具の説明（掲載中の210系列の、写しごとの最初の4つ、779件。`data/noah-tool-summary-ja.json`）も日本語にした（元の文は下の「操作の流れと道具」にそのまま出し、その事を1行で示す）。ホームの「すべて」に5枚に1枚入る、見つかった物（GitHubなど）も、今日の最初の400枚の207件の説明を日本語にした（`data/noah-project-summary-ja.json`。名前だけの説明2件と、怪しい物2件は訳していない）。今日の並びでは、最初の100枚のうち98枚、400枚のうち378枚が日本語で読める。英語の説明が写しを書いた時と1字でも違えば英語のまま出し、取り込みが日本語の1行（`summary_ja`）を書いた時はそちらを使う。カードの絵は元の英語の説明で選ぶので、一覧と詳細の頭で同じ絵になる（日本語で選ぶと6系列で絵が変わっていた）。体調ノートの頁の共有のカードに、題と説明を出した（[PR #131](https://github.com/iceiceice999/rock/pull/131)。[task 128 の 9.9](codex/tasks/128-noah-agent-explain.md#99-説明の日本語の-1-行2026-11-28)）。
- NoahのAgentの詳細で道具の一覧（「こんな事を頼めます」）が出ていなかった54系列のうち39系列について、道具の定義の写しを取り直した（相手が道具を足したり書き直したりして、同梱の写しと合わなくなっていた）。取り直す道具 `scripts/noah-tool-catalog-refresh.mjs` を足し、写しを系列ごとに2つまで持てるようにした（本番の巡回が相手を確かめ直すまでの間も、一覧を消さない）。道具は呼ばず、握手と道具の一覧を読むだけ。カードの「要る情報」は、必須の項目の名前と任意の項目の数だけにした（[PR #130](https://github.com/iceiceice999/rock/pull/130)。[task 128 の 9.8](codex/tasks/128-noah-agent-explain.md#98-道具の定義の写しを取り直す2026-11-28)）。
- NoahのAgentの詳細を、見ただけでやる事がわかる並びにした（本人指示）。名前の行の「接続」の下に、押すと何が起きるか（例: 利用開始の画面に進み、パスキーで始められる）の1行と、料金・道具の数・利用の数などの札を出す。その下に「こんな事を頼めます」（道具ごとの説明と要る情報）、「使い方」（接続する → やる事を選んで要る情報を入れる → 結果がこの画面に出る）、「安全のために」（送り先・Noahが作った物ではない事・いつでもやめられる事）。技術の詳しい情報（操作の流れと道具）はその下に残す。並びは、オープンソースのFlathubのアプリの頁（Apache-2.0）と、Docker MCP Hub・Chromeウェブストアを参考にした（コードは借りていない）。詳細の頭の文字が、下へ読み進めた時に本文と重ならないよう後ろをぼかし、ダークモードで出どころの欄が白い箱になっていたのを直した（[PR #130](https://github.com/iceiceice999/rock/pull/130)）。

- NoahのAgentの詳細で、「操作の流れと道具」（ほかのAgentでは「使い方を読む」）を最初から開いた状態にした（本人指示。開かないと、そのAgentでできる事と使い方の流れが見えなかった。閉じることはできる）。体調ノートの「保存しました」「全部消しました」と保存できない時の文を、押したボタンのすぐ下に出すようにした（スマホではページの上に出て、画面の外になっていた）。本番の確かめの道具で、本番の決済がまだ設定されていない時の503（「決済の接続設定が完了していません」）を、壊れた物と分けて「設定していない」と出すようにした（[PR #130](https://github.com/iceiceice999/rock/pull/130)）。

- 事業設計書、フロント・バックエンド仕様書、ER図の11月28日版PDFを[設計資料の一覧](docs/noah/README.md)から開けるようGitに保存（[PR #124](https://github.com/iceiceice999/rock/pull/124)）。

- 生活必需品の定期便とeSIM月800円の還元控除・別払いを[300人の一枚図](docs/assets/noah-esim-agent-income-300.pdf)と事業・画面・バックエンド・ERに反映し、Agentの平均利益から箱に必要な受注件数を逆算（[PR #124](https://github.com/iceiceice999/rock/pull/124)、料金案は[PR #125](https://github.com/iceiceice999/rock/pull/125)）。

- 個人Agent利益の本人90%・共同還元10%案と[300人の定期便・最低給付の一枚図](docs/assets/noah-personal-agent-pool-300.pdf)を事業設計書・フロント・バックエンド・ER図に反映（[PR #124](https://github.com/iceiceice999/rock/pull/124)）。

- 4枚のメモと事業・技術仕様の対応を照合し、事業設計書に「スキーム × 目標」の成立例・反例と初心者の相談例を追補。定期便の解説を決定済みの原資・配分条件に統一（[PR #124](https://github.com/iceiceice999/rock/pull/124)）。

- Agentの追加、依頼時に渡す入力、計算と返却、解除後に残るものを[4経路の一枚図](docs/assets/noah-agent-plugin-routes.pdf)にまとめ、事業設計書・フロント／バックエンド仕様・ER図に反映（task130、[PR #124](https://github.com/iceiceice999/rock/pull/124)）。

- [Eve Newsのローカル記事下書き](toolkits/eve-news/draft.mjs)に工程の見本でのモデル自動選択と本人指定を実装し、[モデル選択と7ジャンルのデータ設計](docs/noah/agent-models-and-data.md)を事業設計書・フロント・バックエンド仕様・ER図に反映（task130、[PR #124](https://github.com/iceiceice999/rock/pull/124)）。

- [eSIMの専用クラウド](docs/structure/03-esim.md#8-esimで開く本人専用クラウド2026-11-25本人確定)を運営が管理する場所、参加型Agentの主計算を各利用者の端末と定め、事業・画面・実行・ERの設計を訂正（[PR #124](https://github.com/iceiceice999/rock/pull/124)）。

- Eveの[Agentの公式](docs/services/eve-si.md#agentの公式)に「スキーム × 目標」の成立条件、同じスキームで成立する例と成立しない例、実行・検収の判定を記録（task130、[PR #124](https://github.com/iceiceice999/rock/pull/124)）。

- 4枚のメモからEveのAgentの構成、Noahの専用クラウドと参加端末の責任分担、成果と還元の対応を[事業設計](docs/noah/shared-compute-business.md)・事業全体のWord版・フロント／バックエンド仕様・ER図に反映（task130、[PR #124](https://github.com/iceiceice999/rock/pull/124)）。

- Eve・Noahの開発・受注・参加型計算・還元を、[フロント仕様](docs/noah/business-frontend-spec.md)・[バックエンド仕様](docs/noah/business-backend-spec.md)・[ER図](docs/noah/business-er.md)に記録（task130、[PR #124](https://github.com/iceiceice999/rock/pull/124)）。

## 2026-11-28

- NoahにPCのキーボードの近道を追加（Cmd/Ctrl+K と「/」で検索、「?」で近道の一覧、g→h・e・a・s で移動。入力中と日本語の変換中は効かない。5か国語）。ボードへの保存は押した直後に印を変え、失敗したら戻す。詳細の先読みは 2026-11-26 の即時表示の決定どおり入れない（spec-128 の第2段、PR #129）。
- Noahの戻る操作を直した。Eveの会話ごとにURL（`?eveChat=`）を持たせ、戻ると前の会話、次にEveの前の画面へ戻る。パッケージ詳細を閉じると1段戻る。共通メニューとロゴは読み直さずに移り、一覧ではロゴで先頭へ戻る。iPhoneのホーム画面版に左端からの戻るスワイプを追加。新しい画面だけ160msで出す。設計は `docs/noah/spec-128-back-and-feel.md`（有名なWebアプリ7つとAppleの指針から優先順位を決めた。PR #128）。

## 2026-11-27

- Noahの本人用Workに資料・固定条件・検品を保存し、原文を保った修正と次の依頼への引継ぎ、既存の確認待ち一覧を接続（task143、[PR #123](https://github.com/iceiceice999/rock/pull/123)。本番未公開）。
- [Noah参加型計算の事業設計書](docs/noah/shared-compute-business.md)に顧客・提供価値・月額収入・提供者の作業料・採算・有料化条件を整理し、クラウド配置と事業正本に接続（task130、設計のみ、[PR #124](https://github.com/iceiceice999/rock/pull/124)）。

- Noahの「まだ誰も動かしていない」Agent（その日167件）を、本人の許可で本番で1件ずつ確かめた（task129 D6）。読み取りだけと宣言され入力の要らない道具だけを1回頼み、73件が動いて一覧で「動いた」に。鍵や相手のアカウントが要る23件・入力が要る24件・相手の混雑で一時的に失敗1件・読み取りだけの道具が無い37件・握手が通らない9件（6時間あけて確かめ直し、2回続けて通らない物を外す候補に）を記録。同じ確かめを `node scripts/noah-prod-check.mjs unverified --write` で繰り返せるようにした。目的型のAgent「体調ノート」（/noah/goals/health、無料）を追加。毎朝の睡眠・体・気分を5段で記録し、週の平均と先週との違いを振り返る。記録は端末のブラウザにだけ置き、書き出しと全部消すができる。病気の判断や薬の指示はしない（task142、[PR #126](https://github.com/iceiceice999/rock/pull/126)）。

- Noahの公開前の残りを修正（task129 D2・D7・D8）。1人が1つのAgentへ頼めるのは、そのAgentの1分の枠（30回）の3分の1まで（本人の1分の上限を上げても変わらない。1人が30回送った後も別の人が頼めることを回帰検証）。Noahの全部の画面（73画面と星座名のURL）で、押す所を390px・1280pxとも44px以上に（ボタン・リンク・選ぶ欄・開く印・チェックボックスの行に共通の下限。各画面の36〜43pxの指定も44pxへ）。「初回の売上」のサインインと「参加型計算」のログインを、元の画面へ戻るChatGPTのサインインへ変更（/noah/accountでは同じ画面へ戻り続けて進めなかった）。Noahの画面に /noah/account へ行く「サインイン」「ログイン」が無いことを検証。本番の確かめを `npm run noah:prod:check` 1つで行えるようにした（全部の画面を2つの幅・本人の有無で測る、APIのprobe、端末の違い、`--write` で受入と一周）（[PR #127](https://github.com/iceiceice999/rock/pull/127)）。Turnstileは未導入（本人の判断）。

- 11-25 の会話への本人回答（2026-11-27）を設計書に入れた（Opus / Noelle）: 07 に本人回答 3 行と、本人が任せた既定（作者の分は「入金 − 費用」の 20%、手数料は今の決まり、予備の率 5%）。定期便は中身おまかせ・生活に必要な物だけ・基本は物、従量は本人の予算から引き報酬はまず会社に入る、有料 600 円は eSIM 月 800 円に置き換え、予算の配り方に参加型計算の記録を使う（spec-124・04・05）。trial-300 に招待の既定案（Clubhouse・Muse の例から。4.1）、「これしたらお金稼げる」を優先する時の特定商取引法の条件、初回の体験の位置づけ。登録Agent に初回の 1 ボタンの自動入力。貼り直した会話で外れた段落を元にした行を 07・05・spec-115・01・安全の下書きから外した。コードの変更はなし。 [PR #125](https://github.com/iceiceice999/rock/pull/125)
- Eveから出典整理・無料記事作成・CSV整理を同意した別アカウントの端末に依頼し、検収結果を受け取れるようにした。本人限定の無料試験と端末ごとの停止に対応（[PR #122](https://github.com/iceiceice999/rock/pull/122)）。

- 参加型計算の月額契約、同意した別の利用者のAndroid／Linux端末での公開英文の分類、結果検収、提供停止・自動更新停止を実装（task130、[PR #121](https://github.com/iceiceice999/rock/pull/121)）。

- Eveチャットの初期接続失敗を修正。既存のNoahブラウザー本人確認をGET/POSTに適用し、所有者分離・管理/課金API拒否を回帰検証（[PR #120](https://github.com/iceiceice999/rock/pull/120)）。
- Eveの開発相談を端末保存のチャットへ変更し、入力例・追加相談・設計案の下書き保存と、本文を保存しないクラウド推論を追加。同意による他利用者向け端末計算と月額契約は設計のみ（task130、[PR #119](https://github.com/iceiceice999/rock/pull/119)）。

- 登録情報（/aries）上部の「← タイムライン」と余白を撤去（task140、[PR #116](https://github.com/iceiceice999/rock/pull/116)）。- PR #100 の設計監査補正として、Eve需要とファンド候補、容量・出典・canonical Receipt、PAPER/no-deposits、農家/受取人Receipt、catalog gate、候補額の表示境界を明文化。実装・実資金は未着手。

- Noahの購入用カタログをホームのタイムラインへ統合。共通検索・連続スクロールから料金と購入条件を開き、旧marketplace URLも同じ一覧へ転送（task140、[PR #113](https://github.com/iceiceice999/rock/pull/113)）。
- Noahの審査済みピンを、審査者の一覧・ディレクトリ・詳細へ接続。読む時にも形を確かめ、200件のうち190件以上が合うまで一般表示を閉じる。詳細には同じ図解、日本語の題、「Noah の説明」、「入れる物 → 返る物」、提供者の原文を表示。本番D1と一般公開は変更なし（task131、[PR #109](https://github.com/iceiceice999/rock/pull/109)）。
- NoahのeSIM案内・登録情報・Agent登録に、保存情報の再利用目的と送信前確認を共通表示。6言語対応と、現行同意版への再同意がない旧プロフィールの自動再利用停止を追加（task11、[PR #96](https://github.com/iceiceice999/rock/pull/96)）。実eSIM契約・発行・クラウド接続は対象外。

## 2026-11-26
- Eveでの新規Agent開発・収益見込み・農家への支払いとNoahの定期便を、現行台帳と照合して設計。実装と実資金の受入は今後（[PR #100](https://github.com/iceiceice999/rock/pull/100)）。

- Noahの招待制「初回の売上」に、実行前の本人確認、重複する成果・着金イベントの不変性、取消後の再開を検証する回帰試験を追加。累計150分の上限後も成果・納品・着金照合を継続し、本人の報告を別担当が照合した手取り実績だけで有料クラウド案内を表示する。収益予測・分配額とは分離し、本番D1・実取引・資金移動・公開切替は行っていない（task114、[PR #101](https://github.com/iceiceice999/rock/pull/101)）。

- Noahの収集実行の結論と出所ごとの実掲載を分離し、掲載後の公開 Hacker News API から2時間鮮度を計測。全体 failure でも161件を掲載した run #102/#103 を回帰例に追加（task125）。

- Noahの詳細1件のカード構築と接続DB読取を軽量化。一覧を一行の下線タブへ整理し、動画上の反転文字と画面外の動画解放を追加（task140、[PR #106](https://github.com/iceiceice999/rock/pull/106)）。
- YouTubeプロフィールからのCowAgentガイド404を復旧し、現行のMac導入・Runner承認・実行対応Agent・成果確認へ接続。CowAgentの紹介情報と未確認の実行を区別（task141、[PR #111](https://github.com/iceiceice999/rock/pull/111)）。

- Noahのタイガーをオフライン専用に分離し、通常の読込を小さな表示へ変更。詳細の重複取得・無関係な外部応答の待機・カードの再計測ループを削減（task140、[PR #105](https://github.com/iceiceice999/rock/pull/105)）。
- Noah詳細の待機画面を公開情報の先行表示へ変更し、全件を初期表示、トップの帯を撤去、登録の不足情報を詳細に表示（task140、[PR #104](https://github.com/iceiceice999/rock/pull/104)）。

- READMEの開発状況と設計書を公開第258版のホーム・Agent詳細に合わせ、収益明細と専用eSIMの確認範囲を更新。[PR #103](https://github.com/iceiceice999/rock/pull/103)

- Noahの全体設計・図解・定期便仕様を11月24日の決定にそろえ、試行中の無料・配分なし、翌月以降の差し引き、定期便の公開前条件を明記（task124）。
- 製品と契約の正本を現行GitHubリポジトリにそろえ、旧リポジトリはPRとソースの履歴として記録（task129 D12）。

- Noahの戻る導線をロゴに統一し、詳細ヘッダーと表紙の境界を撤去（task140、[PR #102](https://github.com/iceiceice999/rock/pull/102)）。

- Noahの単一一覧を既存推薦規則に接続し、スクロールによる連続読込へ変更（task140、[PR #99](https://github.com/iceiceice999/rock/pull/99)）。
- NoahホームのToday・注目・目的別・タイムラインを一つのAgent一覧へ統合。利用できる仕事はカード内に表示し、スマホ上部メニューの重なりを解消（[PR #97](https://github.com/iceiceice999/rock/pull/97)）。

- Noahの接続・登録・保存・審査から、既存のChatGPTサインインに移動して元の画面へ戻るようにした。選んだAgent・道具・依頼例を同じタブで引き継ぐ（[PR #91](https://github.com/iceiceice999/rock/pull/91)）。

- NoahのAgent詳細でアイコン横に接続ボタンを置き、操作の流れと道具を折りたたんだ。Enzo’sの依頼例は送信先の確認とログインを経て、編集できる検索欄に引き継ぐ（task 128、[PR #91](https://github.com/iceiceice999/rock/pull/91)）。

- Noahの全画面読み込みとスケボー試作から、進捗バー・百分率・バー下の読み込み文を削除（[PR #91](https://github.com/iceiceice999/rock/pull/91)）。

- Noahがオフラインの間も、読み込み画面と同じ「点のトラ」で遊べるようにした。オンラインで準備済みのブラウザは圏外での再読み込みにも対応。中くらいの難しさを既定にし、障害物ごとに1/404で現れる魔法の星と8秒間の無敵を追加（[PR #91](https://github.com/iceiceice999/rock/pull/91)）。

- Noahの既存12画面に星座名の短いURLを割り当て、人型アイコンと旧プロフィールURLを `/aries` に接続。Sites v251 で公開し、12経路を本番で確認（[対応表と配備記録](codex/tasks/139-main-public-pages.md#noahの星座名url)、[PR #89](https://github.com/iceiceice999/rock/pull/89)）。

- Noah全画面の左ナビと常設下タブを撤去し、全項目を右上の「… メニュー」へ統合（task140、[PR #93](https://github.com/iceiceice999/rock/pull/93)）。
- 接続対応Agent詳細の口コミ取得で系列IDをproject IDとして送っていた不具合を修正。掲載済み系列から正規評価IDを読み取り専用で解決（task129、[PR #94](https://github.com/iceiceice999/rock/pull/94)）。

- 公開ストアのヘッダーを Nöah 表記に更新（[PR #92](https://github.com/iceiceice999/rock/pull/92)）。

- NoahトップのMemoryがツール実行前の文章や空の要約で終了する回帰を修正。公式ツールの実行と成果ファイルを確認する試験を追加（task125、[PR #95](https://github.com/iceiceice999/rock/pull/95)）。

- NoahのAgent詳細を共通の一画面構成へ統一。操作の設定の黒白切替を全画面へ共有し、研修動画の無音ループ・自然な境界・本人用Agentへのプラグイン追加を実装（task129、[PR #90](https://github.com/iceiceice999/rock/pull/90)）。

- Noah Runnerの接続承認URLが公開ページ制限で404になる回帰を修正。接続コードの受け渡しと未知の配下URLの拒否を検証（task139、[PR #87](https://github.com/iceiceice999/rock/pull/87)）。

- Noahの保存情報の読込中・失敗時に再入力を求めず、Safari/Chromeの自動入力にプロフィールとAgent登録を対応。Chrome標準の自動入力・保存・再利用を390px/1280pxで検証（task136、[PR #82](https://github.com/iceiceice999/rock/pull/82)。未公開、Safari実機は未検証）。

- eSIM専用クラウドのホーム・接続画面に準備中と実回線未受入を明記し、設計書・READMEと表示を整合（task135、[PR #86](https://github.com/iceiceice999/rock/pull/86)）。

- Noahの自分のAgent・実行中・保存したものの横タブを撤去し、既存の共通メニューへ統一。見出し・保存内容の絞り込み・旧URLは維持（task129、[PR #85](https://github.com/iceiceice999/rock/pull/85)）。

- Noahの検索・タイムライン・ココナラ入口をホームへ統合し、登録情報・権限の入口を人型に一本化。旧explore URLの検索条件を保持して転送（task140、[PR #84](https://github.com/iceiceice999/rock/pull/84)）。




- 第243・244版の公開記録とAgentの受入状況を進捗台帳に反映。READMEの無料クラウド枠と設計案内のEve表記を更新（[task138](codex/tasks/138-cross-chat-sync.md)、[PR #83](https://github.com/iceiceice999/rock/pull/83)）。
- avoado.siの公開画面を現mainのNoah・Eveの導線へ整理。旧企画の画面を410、未知の画面を404にし、旧URL転送・審査者限定・sitemapを整合（task139、[PR #81](https://github.com/iceiceice999/rock/pull/81)）。


- 公開前のCodeQL指摘を受け、Noah収益パックの排他的ファイル作成・開いたファイルの検査と容量制限、登録試験の送信先照合を補強。既存出力の上書き防止とリンク拒否を回帰試験へ追加（[PR #80](https://github.com/iceiceice999/rock/pull/80)）。

- 関連チャットと20 PR、miiの未コミット43ファイル、最新パッケージ設計を照合して統合。task番号の衝突を134〜137へ整理し、最新仕様に回帰試験を合わせた（[task138](codex/tasks/138-cross-chat-sync.md)、[PR #80](https://github.com/iceiceice999/rock/pull/80)）。全体verify成功（本体5,558成功・失敗0）、CIのWeb計測件数をNoahアイコン込みの9へ整合。

- Noahの設計に掲載・本人用登録・経路別の成果判定を反映。11月25日の2,428件再調査と本番の再開条件を記録。パッケージの単一ボタン開始、月間成果、eSIMの接続枠案を仕様化（task123・126、[PR #79](https://github.com/iceiceice999/rock/pull/79)）。

- VS Codeを「avokado（統合版）」の単一workspaceへ切り替え、最新eSIM設計・統合ブランチ・ウインドウ1件を画面確認（task133、PR未作成）。

- 最新`origin/main`を土台にローカル設計・収益パックを`avokdo`へ統合。旧`avokado-main`と35ファイルを復元用に保全し、VS Codeの単一入口`avokado.code-workspace`と配置表を追加。ローカルtask番号を131・132へ整理（task133、PR未作成）。

- 第244版の共有Word 3冊をGitに収録し、[設計索引](docs/README.md#共有word-3冊)と[ハッシュ台帳](codex/tasks/138-cross-chat-sync.md)から開けるようにした（[PR #88](https://github.com/iceiceice999/rock/pull/88)）。

## 2026-11-25

- ルートに Claude Code 用の `CLAUDE.md` を追加（Opus / Noelle。本人指示「これ全部とりこんで」）。「Fable 5.2必須プロンプト100選」を作業規則に整理し、冒頭で `AGENTS.md` を読み込み、食い違ったら `AGENTS.md` を優先と明記。このリポジトリでは `progress.txt`・`tests.json`・`init.sh` を作らず、記録は PR 本文と CHANGELOG に残す形に合わせた。コードの変更はなし。（旧リポジトリ k999ln/rock の PR #408 から移した。本人「この3日間の成果ぜんぶgitにあげて」） [PR #71](https://github.com/iceiceice999/rock/pull/71)

- SPIDER の手入れ: `sites/avocado-mini` の開発用 vite（astro 経由）を 8.3.1 から 8.3.8 に上げ、high の穴（server.fs の外のファイルが読める等）を消した。lockfile が穴のある版へ戻らない事の試験（`tests/dependency-floor.test.mjs`）を足した。avocado-mini の high は 1 → 0（Opus / Noelle）。（旧リポジトリ k999ln/rock の枝 `claude/spider-daily-20261122` から正本へ移した） [PR #72](https://github.com/iceiceice999/rock/pull/72)

- Eve を、組み合わせを本物の部品で回せる所まで作った（Opus / Noelle。本人「eveも完成品作って」。task 130）。残りの部品 6 つ（案件を比べる・記事・見出し画像・LP・置き場・ブログに出す）を Eve が作り、手元の Qwen と Jev の判定で確かめた（すべて通過）。公開の公式の頁だけから需要の台帳に 2 件を入れ、A8.net × 登録済みのブログ × ロリポップ！AIエージェントクラウドの組み合わせを「本番に出せる」にした。本番の実行役（`scripts/eve-run.mjs`）で 1 回回し、記事・画像・LP を作って、本人の番（A8.net の登録）で止まっている。公開・登録・申請・送金はしていない（[PR #78](https://github.com/iceiceice999/rock/pull/78)）。

- 2026-11-25 のノエルとかいやの会話（本人が貼った書き起こし 2 本）を設計書に取り込んだ（Opus / Noelle。本人「これ取り入れて全部しっかりちゃんと」）: 07 に会話の 6 行と未決 5 行（定期便の形・利用者のお金・会員登録・配る率と売値・データ）。05 に収益の候補「安全の早期発見」と、出口・組織・時間（6 章）、先の事業の構想（7 章）。spec-124 と 04 の配給に「1円も取らない」「一人当たりの予算の中で買い物」「食材・生活必需品・伝統工芸品」。trial-300 に招待と登録の見せ方。登録Agent に iPhone の連絡先からの自動入力。spec-115 につないだアカウントからの推薦の候補。01 に没入の映像の構想（8 章）。03 に通信の秘密。新しい下書き [services/noah-safety-early-warning.md](docs/services/noah-safety-early-warning.md)。会話は決定と意向を分けて書き、前の決め事と合わない所は本人の回答待ちにした。コードの変更はなし。 [PR #77](https://github.com/iceiceice999/rock/pull/77)

- 本人用収益パックを同一コードで3周検証し、実携帯3回・クラウド出力の良否と未修正の入口/入力保持/事実性の問題を [task132](codex/tasks/132-noah-revenue-pack-phone.md) に記録。公開受入は未完了（[PR #76](https://github.com/iceiceice999/rock/pull/76)）。
- 最新mainと公開版241の差分を保全し、本人用の無料クラウド3担当を携帯・PC共通のNoah画面へ接続した。公開・実携帯の受入は [task132](codex/tasks/132-noah-revenue-pack-phone.md) に分けて記録（[PR #76](https://github.com/iceiceice999/rock/pull/76)）。


- eSIMから本人専用の非公開クラウドを使う方針と、人の確認・法的手続き後の公的機関への必要最小限の情報提供を`docs/structure/03-esim.md` §8〜10へ反映。02・04・専用端末設計・READMEへ接続し、提携／実装／運用は未確定と明記（task132、PR未作成）。

- 本人用収益3担当のクラウドalarm実行器を`services/noah-revenue-runtime`へ追加。6試験通過、無料プラン確認・配備・実携帯受入待ち（PR未作成）。

- 本人Pixel 10へWi-Fi ADBで収益業務パックを接続し、携帯のVanadiumから3担当の開始・成果表示を実測。loopback限定・一回接続・本人cookie・Origin確認・停止の操作画面と10試験を追加。登録情報は不要で保存なし。クラウド常駐とは区別（task131、PR未作成）。

- 本人用収益業務パックを追加（`toolkits/noah-revenue-pack/`、`lib/noah-revenue-pack.ts`）。公開MIT定義3件を固定し、eSIM不要の匿名無料クラウドで3担当の応答と生成使用額0を確認。Work保存・重複防止・停止・無料枠待機を7試験で検証し、全体verify成功。モデルが補った未確認情報は別途修正し、実売上・クラウド常駐・スマホ起動は未受入（task131、PR未作成）。


- avokadoの事業設計プロンプト（`docs/prompts/avokado-business-design.md`）に、eSIMから自社管理クラウドを使う標準導入、従量料金の確認、外部Agentの提供元クラウドを明記した。4テーマの生成時に `scripts/build-avokado-business-prompt.mjs` が両リポジトリの資料を取得し、正本からeSIMと外部実行の根拠も添える（ローカル作成、PR未作成）。

- Noahのピンのカードを題名だけにし、絵を見えている間繰り返すようにした。保存は PC でマウスを乗せた時だけ、スマホは題の右の「…」から出す（本人の指示「文章いらない、題名だけ」、本人の決定「見えている間は繰り返す」「乗せた時だけ出す」）。ピンの動画（集めた動画を 5〜8 秒・縦 3:4・音なしのループにした物）を、作者の表紙の次に出せるようにし、変換の道具 `scripts/noah-pin-video.mjs` と、Agent ごとに動画を選ぶ式を足した。集めて割り当てるのは task 132（本人の指示「こういう動画をgifにしてピン画像にする」）。
- Noahのピンの図解の色を、紫をやめて、赤・黄・青・白を中心にしたポップな 8 組にした（本人の指示「全体的に紫っぽい」「もっとポップにポケモンセンターみたいな感じにして」）。1 枚ずつ黄金比の並びで組を選び、隣は違う組。配色の黄金比 70:25:5 と字の読みやすさは 8 組の全部で試験が確かめる（`lib/noah-pin-diagram.ts`・`tests/noah-pin-scene.test.mjs`）。
- Noahのピンの図解の枝に、最新の main（kaiya.kk の作者が選ぶ表紙・場面の絵・共通のカード `NoahAgentPin`）を取り込んだ（Opus / Noelle。本人の決定「作者の表紙→図解→場面」「main のカードに図解を入れる」、本人「この3日間の成果ぜんぶgitにあげて」）: カードの絵は、作者の表紙 → 資料の図解（`pin` がある時。絵は横長 539:208）→ 場面の絵の順（`components/noah-art-motion.tsx` の `NoahPinMotion`）。字の大きさと並びは main のカードに合わせ、前の App Store 型のカードの CSS は外した。main で task 130 が eve.si に使われていたので、ピンの指示書は [task 131](codex/tasks/131-noah-pin-scenes.md) にした。 [PR #70](https://github.com/iceiceice999/rock/pull/70)

- Noahの設計に掲載・本人用登録・経路別の成果判定を反映。11月25日の2,428件再調査と本番の再開条件を記録。パッケージの単一ボタン開始、月間成果、eSIMの接続枠案を仕様化（task123・126、[PR #79](https://github.com/iceiceice999/rock/pull/79)）。

## 2026-11-24

- Eve の部品を 5 つ作った（Opus / Noelle。本人「全部任せるから最後までやって」。task 130）: 規約を読む（引用が規約に文字どおりある項目だけ）、検索の言葉（ウィキペディアの件数で裏付け）、台本（広告の表示と言い切りを決まった式で守る）、広告の表示・表現の点検、成果・売上を読む（レントラックスの売上一覧の CSV）。手元の Qwen と同じ見本・Jev の判定で 1 回ずつ確かめ、5 つとも通った（落ちた版も記録）。設計図の規約の確かめを research.terms に分け、470 通りすべてを止める能力は 0 になった。レントラックスと登録済みの媒体を使う組み合わせ（affiliate:ai-tools:blog:rentracks。部品 5 工程。元の組み合わせは変えない）。
- Eve の能力の確かめを本物の候補へ送った（Opus / Noelle。本人回答 13:54「全部送ってよい」。task 130）。Noah の 205 件から能力の語で当たった 54 件のうち、読むだけで見本を入れられる道具を持つ 29 件へ 1 回ずつ送り、Jev の判定に通った物は 0 件。送信・購入・電話・申込などの道具は呼ばない。`scripts/eve-verify-run.mjs`、記録は `data/eve-verifications/2026-11-24.json`。

- Noahのピンの図解の色とカードを、Mac の App Store のようにした（本人の指示「こんな感じの色味にして　今のやつじゃ飽きるから黄金比を活用して」「黄金比カラーになってない」と画面の録画）。1 枚の絵を、配色の黄金比「ベース 70%・メイン 25%・アクセント 5%」の 3 色で描き、24 種類の図の形を塗りの面積が 70:25:5 に近くなるまで直した（ならして 72:24:4）。カードごとの 3 色は、ベースの色相を黄金角ずつ回して変える（隣は必ず違う色）。カードは白い地に色の絵、その下に分野・題・入れる物 → 返る物。字はどの枚でも WCAG 4.5 以上（`lib/noah-pin-diagram.ts`・`components/noah-pin-grid.tsx`・`components/noah-pins.module.css`・`components/noah-shelf.tsx`。試験 `tests/noah-pin-scene.test.mjs`・`tests/fixtures/noah/pin-raster.mjs`）。
- Noahのピンの図解の色を、App Store の Today のカードのような、1 枚ずつ違う深い色の組（12 組。夜空・苔・琥珀・葡萄・深い青緑・金・炎・霧・ピーチ・レモン・空・ラベンダー）にした（本人の指示「色味がダサい」「こんな感じにして」）。カードは色の組の 1 枚で、図解の下の同じ色の帯に題・説明・保存。字はどの組でも WCAG 4.5 以上、並んだカードは同じ色にしない（`lib/noah-pin-diagram.ts`・`components/noah-pin-grid.tsx`・`components/noah-pins.module.css`。試験 `tests/noah-pin-scene.test.mjs`）。
- Noahのピンの図解の部品の出方を、可愛い動き「ぽよん」にした（本人の指示「もっと可愛いアニメーション」「cuteじゃなくて可愛い」。Motion Prompt の #001 ポップインのばね＋#011 スクワッシュ＆ストレッチ。ぽよん・ぴょこっ・ふわっ の 3 つを見比べて、本人がぽよんを選んだ）。図の形・色・順番は元のまま（`lib/noah-pin-diagram.ts`。試験は全部の図で、札・はみ出し・伸び縮み・止める時に揺れが収まっている事を確かめる）。
- Noahのピンの図解（バージョン TAKE）を、しょうへい（@showheyohtaki）さんが MIT License で公開している Motion Prompt の図解パック（#217〜240）のコードの書き写しにした（`lib/noah-pin-diagram.ts`。canvas。面・色・形・組み上がる速さは元のまま、仮の字は Agent の札に、作り話の数は描かない、画面に入った時に1回組み上げて止める）。許諾は `vendor/motion-prompt/`。グリッドの図解のカードは元のギャラリーと同じ並び（絵の下に太い題と灰色の行。保存は絵に重ねない）。棚の17枚の図と札を選び直した。試験 `tests/noah-pin-scene.test.mjs`（本人の指示「この人のレポジトリかなんか公開してるんじゃないの真似して欲しいんだけど」）。
- Noahのピンの絵をバージョン TAKE に作り直した: 資料の図解（しょうへいさんの「資料で使う図解・グラフの名前」の24種類。ロジックツリー・フローチャート・ゲージなど）から、その仕事に合う図を選び、札は元の文にある言葉だけ。灰色の面に青1色、画面に入った時に1回描かれていく。棚の17枚を16種類の図で描き直し、Luna Max の指示書（task131）を24種類から選ぶ形に直した（本人指示「バージョン1って名前で保存して次のやつはバージョンTAKEで保存して全部作り直して」。バージョン1は枝 `claude/noah-pins-version-1`。`lib/noah-pin-scene.ts`・`components/noah-pin-scene.tsx`・spec-115 の 9 章）。
- Noahのピンの場面の絵が、画面に入った時に1回だけ、その仕事を絵の中で演じて止まるようにした（本人の決定「画面に入った時に1回」。見本集 motion-prompt の動きを型ごとに1つ。CSSだけ・動きを減らす設定では止まった絵）。スマホの2列で保存のボタンに隠れていた ✓・！・地図のピン・施設の札・硬貨を移し、字が入らない事を試験で確かめる（`components/noah-pin-scene.tsx`・`components/noah-pin-scene.module.css`・spec-115 の 9 章）。
- Noah の全画面の読み込みに、マスコット「点のトラ」のスケボーゲームを入れた（`components/noah-tiger-game.tsx`・`lib/noah-tiger-game.ts`）。今は難しい版（開いた瞬間に始まり、穴が 1 つだけの壁をくぐる）で、ふつう版は `NOAH_TIGER_NORMAL` として残す。どの穴も通れることと壁の間隔をテストで確かめる。見本の HTML とふつう版・難しい版の記録は `design/references/`（本人指示 2026-11-24 04:57・05:04・07:05。枝 `claude/noah-tiger-loading`。[PR #69](https://github.com/iceiceice999/rock/pull/69)）。
- マイAgentのブラウザー保存先から、同じ本人の収益記録を作成・再表示できるようにした（[PR #68](https://github.com/iceiceice999/rock/pull/68)）。
- マイAgentで収益系Agentの成果を開くと、同じ仕事の承認額・実入金・最終費用と作者20%の確定状況を確認できるようにした。証憑の連携前も表示する（[PR #67](https://github.com/iceiceice999/rock/pull/67)）。
- Noah の道具カタログを掲載中の系列に合わせて再採取した。接続先の説明の冒頭と入力項目を同梱し、取得・照合の結果は [task 128](codex/tasks/128-noah-agent-explain.md#95-掲載系列の道具定義を再取得) に記録。 [PR #65](https://github.com/iceiceice999/rock/pull/65)
- Noahの登録シートを、保存情報の再利用と不足項目だけの入力で元のAgentへ戻れる流れに変更。保存・送信先・料金条件を操作前に明示し、スマホ/PCと関連回帰を検証（task 131、[PR #63](https://github.com/iceiceice999/rock/pull/63)。未公開）。
- 収益型の組み合わせ詳細で、申込承認と実入金後の作者分20%を計算例で確認できるようにした。費用を確認できない場合は作者分を未確定にする（[PR #61](https://github.com/iceiceice999/rock/pull/61)）。
- つなぐ役を、本人の最初の決定どおり Noa から Eve にまとめた形へ戻した（Opus / Noelle。本人回答 13:54「前者で」）。同じ日に main で「内部ではNoaが接続を組み立てる」と書き換わっていた AGENTS.md・00・04・06・services/eve-si.md を戻し、07 に回答を 1 行足した。目的型・収益型の定義など、ほかの追記はそのまま。コード識別子と API は変えない。
- 組み合わせの作者の分を「入金 − 費用」の 20% に決めた（Opus / Noelle。本人回答 13:54。`EVE_AUTHOR_SHARE_BPS` = 2,000。Noah の Agent の作者と同じ割合）。目的型・収益型の 2 つの型と、能力を確かめる見本の仕事の送信も、本人の回答として 07 と services/eve-si.md に記録した。
- eve.si の設計書（Claude の文書）の全文を [services/eve-si-design.md](docs/services/eve-si-design.md) に写した（Opus / Noelle。本人「gitにあげて」）。図 4 枚は原本だけ。本人の回答 ⑧ の書き方が main で変わった事を、写しの頭に書いた。
- 稼ぐ設計図 470 件の 1 年目の月の利益を、公開の数字で見積もった（Opus / Noelle。0 円も入れた平均）: 1 件あたり月 −380 円。動画の作る費用（月 3,000 円）が見込みより大きいため。動画と画像をオープンソースで作れば +259 円。あわせて、オープンソースの自分で動く Agent の 2026 年 10 月の一覧と、Noah での組み合わせを docs に置き、目的型の Agent は一旦無料という本人の答えを記録した（[PR #60](https://github.com/iceiceice999/rock/pull/60)）。
- Noah内のMac接続を登録なしの保存先に結び、Runnerの資格情報をNoahに限定した。本人承認後、このMacの専用Linux VMで入力・読取・画像取得を実行し、Noahで成果を受取。白背景の旧faviconを透過済みNoahロゴに更新し、Webの公開名をNoah・Eveへ修正（task 83、[PR #64](https://github.com/iceiceice999/rock/pull/64)）。
- Eveがモデル1回で複数Agentの設計案を返し、相談記録に各担当の入力・成果と、本人の目的または案件の成果地点・確認方法を残すようにした。PCのナビゲーションで作者画面の名前を読みやすくした（task 130、[PR #58](https://github.com/iceiceice999/rock/pull/58)）。

- Eveの相談で、Hermesが組み合わせ案をその仕事のメモに保存できるよう、道具を呼ばずに答えた場合の再試行を修正した（task 130、[PR #57](https://github.com/iceiceice999/rock/pull/57)）。
- ストアのAgentエンジニアリングでEveに直接相談し、複数Agentの役割と受け渡しを確認できるようにした。組み合わせの日本語の素材照合と予算の判定も修正した（task 130、[PR #49](https://github.com/iceiceice999/rock/pull/49)）。
- Eve（eve.si）のエージェントエンジニアリングを実装した（Opus / Noelle。本人「最後までやって」。task 130）: 組み合わせファイル `eve-combination/1` と検査の規則 1〜9、宣言型のつなぎ目、試運転（外へ出す工程は動かさない）、出典付きの需要の台帳、型への当てはめと型に無い組み合わせの発見、Jev の成績表（外部の記録だけ）、作り直しの提案（2 割以上良い時だけ。採用は本人）、作者の受け取りの計算（入金の記録だけ。割合は未決）。画面 `/os/eve/combinations` と API `/api/eve/combinations`。最初の 1 本は「AI の道具の紹介 × 自分のブログ（金融以外）」。試験 43 件。 [PR #49](https://github.com/iceiceice999/rock/pull/49)
- AgentエンジニアリングのEveに相談すると、Noahの無料クラウドが返した設計案を相談文と一緒に読めるようにした（task 129、[PR #56](https://github.com/iceiceice999/rock/pull/56)）。
- Noahストアの作者向け入口を「Agentエンジニアリング」に統合。Eveと相談しながら作成・接続・試行・掲載申請へ進める（task 129、[PR #56](https://github.com/iceiceice999/rock/pull/56)）。
- Noahの「法人のsi導入準備」の詳細に、作業時間を準備票にまとめる15秒の予告編を追加。共通ナビゲーションの「シアター」タブを撤去（task 129、[PR #53](https://github.com/iceiceice999/rock/pull/53)）。
- Noahの「シアター」でAgentごとの短い予告編を上映し、作者の動画と保存した仕事への入口を追加（task 129、[PR #53](https://github.com/iceiceice999/rock/pull/53)）。
- Noah の 300 人の試行の利益の試算を docs に置いた（Opus / Noelle。Sheets「Noah 300人の利益試算」の revision 14 の写し。式を組み直して表の値 504 個と一致を確かめた）: 今の実例の売上（月 39,500 円）では 1 人あたりの本人の分は月 14 円で、600 円の天引きは始まらず、12 か月の会社の利益は −51,984 円。1 人 600 円には月 約 44 万円の売上が要る（[PR #55](https://github.com/iceiceice999/rock/pull/55)）。
- Noah の「注目のAgent」の「すべて見る」（スマホ幅で 73×40px）を 44px にした。公開の後の本番で、`/noah` の下の 6 画面のうち小さい押す所はこれだけだった（Opus / Noelle。task 129 の D7。[PR #54](https://github.com/iceiceice999/rock/pull/54)）。
- エージェントエンジニアリングを定義し、Eve（eve.si）で組み合わせを作る・試す・入金で採点する・作り直す設計を [services/eve-si.md](docs/services/eve-si.md) に置いた。本人の決定 4 つを 07 に記録し、06 の Eve の行と 04 に反映（Opus / Noelle。本人「それ設計して」）。文書だけで、コードは未着手。
- Eve（eve.si）の設計に、需要の台帳から逆算してお金になる組み合わせを見つける仕組み（型への当てはめと発見、見込みの利益での並び）、Eve と人の 2 通りの作り方、2 つのお金の道を足し、つなぐ役を Noa から Eve にまとめた（Opus / Noelle。本人の回答 4 つ）。services/eve-si.md・07・06・04・00・AGENTS.md に反映。コード識別子と API は変えない。 [PR #49](https://github.com/iceiceice999/rock/pull/49)
- Noah の 300 人の試行のお金の決めを記録した（Opus / Noelle。本人回答 2026-11-24）: 試行の間（300 人が集まるまで）は無料で、本人の分（定期便）も配らない。300 人が集まった次の月から、定期便と、有料（600 円）の本人の分からの差し引きを始める。本人の分は余剰の 75%、Agent を作った人の分は売上の 20%（[PR #51](https://github.com/iceiceice999/rock/pull/51)）。
- マイAgentの成果詳細に仕事別の使用量・料金を追加。専用クラウドはCPUと予約・確定額、外部提供元の未報告分は未確定と表示（task 94、[PR #46](https://github.com/iceiceice999/rock/pull/46)）。
- Noah の札なし説明で、握手と版が一致する道具を接続と依頼の間に表示する。入力は定義上の項目名・型、出力定義がなければ「未確認」。Sites v227 の公開済み画面も正本へ統合。 [PR #50](https://github.com/iceiceice999/rock/pull/50)
- Noah の道具一覧を Claude v2 に切り替える。つなぐ → 頼む → Agent が道具を使う段ごとに、提供者の説明と受け取る項目を表示する。本番台帳とハッシュ・道具数が一致した定義を使う。 [PR #52](https://github.com/iceiceice999/rock/pull/52)
- 0060 未適用の Noah で Agent・棚・審査者の説明の段を表示し、入出力の札は既定で非表示にする。0059 の手元 D1 と 390px・1280px の6画面で確認。 [PR #48](https://github.com/iceiceice999/rock/pull/48)
- Noah の札付けで、道具の定義の形式誤検出を直し、根拠候補を札付け役に示す。握手成功106件から抽出した20件の結果と本番D1の所在を [task 128](codex/tasks/128-noah-agent-explain.md#92-最初の握手成功106件から20件を点検) に記録。 [PR #47](https://github.com/iceiceice999/rock/pull/47)
- Noah の遷移先で各工程の入出力、名前付きのデータの線、並行・合流・点検を表示する。札用の `0060_noah_intake_tool_labels` を追加し、記事番号と運用手順を [task 128](codex/tasks/128-noah-agent-explain.md#9-graph-engineering-with-claude-の使い方) に記録。実データの受入と本番反映は運用記録で追う。 [PR #45](https://github.com/iceiceice999/rock/pull/45)
- Noah の無料のクラウドを、件数（全体 1 日 10 件・本人 3 件）ではなく、Workers AI の無料割当の中で使ったモデルの量（neuron）で数えるようにした（Opus / Noelle。本人「クラウドのシステム作って」「cloudflareでいいから最初は」、Workers Paid はまだ申し込まない）: 全体 8,000・本人 2,400・1 件 1,200 neuron。1 件ごとの使った量を Work に残し、画面に有料プランの値段での額を並べる。上限を超える呼び出しは呼ぶ前に止め、失敗として結果を返す（[PR #44](https://github.com/iceiceice999/rock/pull/44)）。
- CallMCPの詳細に依頼例・返答の見本・送信先・提供元の料金を追加し、検索と共有から同じ内容を読めるようにした。[PR #41](https://github.com/iceiceice999/rock/pull/41)
- Noahの登録・掲載に作者が選ぶ画像と動画、任意の表紙動画生成、プレビューを追加。Agentの版と閲覧権限に合わせて表示する。[PR #41](https://github.com/iceiceice999/rock/pull/41)
- NoahのAgent一覧を共通のピンにそろえ、特集画像とピンに短いアニメーションを追加。端末の「動きを減らす」設定に対応。 [PR #41](https://github.com/iceiceice999/rock/pull/41)

## 2026-11-23

- Noah Agent Store の行の評価の札（30px）と「その他の操作」（38px）、詳細の「利用条件を見る」（40px）を、スマホの幅と触れる画面で 44px にした（Opus / Noelle。task 129 の D7。[PR #43](https://github.com/iceiceice999/rock/pull/43)）。
- Noah の日本語の検索で、よく頼まれる仕事の語 70 個のうち 0 件だった 15 個（プレゼン・予約・価格・SNS・タスク・メモ・電話など）を英語の語幹に広げ、全部 1 件以上にした（Opus / Noelle。task 129 の D11。`lib/noah-search-terms.ts`。[PR #43](https://github.com/iceiceice999/rock/pull/43)）。
- Noah の主な画面に残っていた小さい押す所（「下書きを再開・新規登録」「下書きの保存量」「Agentを確認する →」「Agentを探す」「タイムラインへ戻る」）を 44px 以上にした（Opus / Noelle。task 129 の D7。[PR #43](https://github.com/iceiceice999/rock/pull/43)）。
- Noah のブラウザだけの本人を、全員まとめた 1 日の上限で抑えた（Opus / Noelle。抜け道 S1・task 129 の D1）: 新しい接続・依頼・Agent の登録・下書きのファイル・コードの取り込みが上限を越えたら 429。サインインした本人は数えない。新しい表は作らず、既存のアカウントの回数表で数える（`lib/noah-browser-quota.ts`。[PR #43](https://github.com/iceiceice999/rock/pull/43)）。
- Noah を世に出す前の決めと直し（Opus / Noelle。本人「好きにしていいよ／だから早く完成品世に出したい」）: ホームの Noah 自身の案内に「Noahの案内（広告を含む）」と書く、「ココナラの仕事」は Mac で開いた時だけメニューに出す、コードを保存した Agent は Mac で動く事を追加の画面に書く、ブラウザだけの本人にはお金の受取口座と本人確認の書類を新しく置かせない、売り手の受け渡しの窓口は鍵の無い人に 401 だけ。決めは docs/structure/07 の 2026-11-23 の行、残りは [task 129](codex/tasks/129-noah-ux-debug.md)（[PR #43](https://github.com/iceiceice999/rock/pull/43)）。
- Noah を知らない人の目で一周して確かめた（Opus / Noelle。本人指示「ユーザーエクスピリエンスを辿ってデバグしてほしい（略）全部一個一個因数分解してちゃんといますぐ全機能が使えるか確かめて欲しい」）。日本語で探すと 0 件だった（「画像」「翻訳」「要約」など）のを、英語の語幹にも広げて直した。「自分のAgentを追加」がテンプレートのまま保存できなかったのを直した。保存したものに出ていたサインインと Mac の節、運営でない人の「Noah全体」、44px より小さい押す所、呼ぶたびに全件を作り直す公開一覧を直した。全体の流れの図・機能ごとの表・抜け道の表を docs/noah/ux-audit-2026-11-22.md に、残りを task 129 に書いた（[PR #43](https://github.com/iceiceice999/rock/pull/43)）。
- NoahでTodayの特集を先頭に置き、「注目のAgent」に以前の2列のピン表示を採用。Agentの商品詳細とストアのナビゲーションを更新。 [PR #41](https://github.com/iceiceice999/rock/pull/41)
- NoahのAgent詳細と棚のカードに、検査済みの札と接続計画から「渡す物 → 返る物」と工程の待ち順を表示する。6言語対応、審査者の設計図と表示を共用。実データの札付け・200系列の目視・一般公開は未完了（task 128（旧 127）、[PR #27](https://github.com/iceiceice999/rock/pull/27)）。
- Noahの稼ぎ方の設計図に「何を待つか」の段と審査者向け詳細を移植し、Agent 説明画面の引継ぎ（旧 task 127、現 task 128）を追加（[PR #25](https://github.com/iceiceice999/rock/pull/25)）。
- Noahの研修検索→準備票→マイAgentの成果再表示と、無料CLIの上限到達後に再送せず保存成果を読める回帰を追加。全体verify成功、本番変更なし（[PR #39](https://github.com/iceiceice999/rock/pull/39)）。
- Noahのストア、専用eSIMの仕事別利用明細、提供元の選択、専用Linux仮想画面でのagent-desktop実行を追加。[実行仕様](docs/services/noah-managed-desktop.md) · [PR #37](https://github.com/iceiceice999/rock/pull/37)
- avoado.si の React 関連 3 パッケージを 19.2.9 に統一し、CVE-2026-126187 と shadcn CLI の依存脆弱性を修正（[PR #36](https://github.com/iceiceice999/rock/pull/36)）。
- Noah の「Noahが読んだ」を、リポジトリのファイル `data/noah-scout/leads.json` からクラウドの収集機が載せる形にした（task 125、Opus / Noelle）。読んだ人（Codex の Luna Max・Claude）はファイルに足す PR を出すだけで、運営の Mac に掲載の鍵を置かなくてよい。ファイルに無い出所は送らないので、前の掲載を空で上書きしない。最初の 1 件として、本人が「これいれて」と言った Switch（sandbox-quantum/switch）を、README・LICENSE・公式の手順書まで読んで日本語で書いた。 [正本 PR #34](https://github.com/iceiceice999/rock/pull/34)・[旧PR #426](https://github.com/k999ln/rock/pull/426)

- Noahの収集に公式リリースを追加し、候補の詳細からEveへ出典付きの依頼文を準備できるようにした（task125、[PR #31](https://github.com/iceiceice999/rock/pull/31)）。
- [専用eSIMの標準導入](docs/structure/03-esim.md)とクラウド実行先の図を更新し、avokado管理クラウド・提供元指定の実行・公開Noah試用の条件、仕事別の計量と実回線受入の残件を記録（[PR #35](https://github.com/iceiceice999/rock/pull/35)）。
- NoahのTime・boss面接準備・Hermes計画を無料枠の公式Python処理で本番受入。Worker分離とモデル応答の補正後、390px Chrome全終了中の保存・成果再表示・download/hashを確認し、途中の失敗も保持（task125、[PR #32](https://github.com/iceiceice999/rock/pull/32)）。
- Noah無料クラウドへ公式PythonのTime・boss面接準備・Hermes計画/メモを追加する実装と、期限・停止・依頼分離の検証を追加。本番受入は継続中（[PR #30](https://github.com/iceiceice999/rock/pull/30)、task125）。
- Noahへ786系列の台帳・接続条件と、成果受領に基づく10秒更新の稼働一覧を追加。提供元の版・定義変更、失敗、24時間の確認期限を反映（[PR #28](https://github.com/iceiceice999/rock/pull/28)）。Sites 216で5系列の成果・保存・再表示・停止を初回受入し、[記録](docs/noah/acceptance-127-live-agent-families.md)と共有状態を持つ接続の保留補正を追加（[PR #33](https://github.com/iceiceice999/rock/pull/33)）。
- Eve・Noahの利用・実行・収益・物流を8枚で追える[図解設計書](docs/noah/illustrated-specifications.md)と共有用PDFを追加し、各機能の判定条件と本番受入の残件を明記（[PR #24](https://github.com/iceiceice999/rock/pull/24)）。
- Noahに、お店・会社のサイト運営と個人のメモ整理を目的から選び、依頼と成果の再表示へ進む入口を追加。画面・API・保存先・初見利用者での検証方法を[構造図](docs/noah/first-use-architecture.md)に記録し、[専用eSIM](docs/structure/03-esim.md)、[管理クラウド](docs/services/noah-cloud-agents.md)、[Eve・定期便・報酬](docs/noah/eve-distribution-and-rewards.md)の構造図・実装・受入条件を追記（[PR #24](https://github.com/iceiceice999/rock/pull/24)）。
- Noah収集のチェックポイント確定を修正。チャンクの存在はメタデータで照合し、保存応答後に古い断片を掃除する。掲載再開と24時間の鮮度は [PR #26](https://github.com/iceiceice999/rock/pull/26) に記録。
- NoahがAgentに必要な画面・入力と実行先の候補を判定する関数を実装し、設計キットと製品の判定を統一。進捗台帳に6項目の設計の具体度を追記（[PR #22](https://github.com/iceiceice999/rock/pull/22)）。
- Noahの「接続できる」検索に、有効な実行環境で対応している公式CLIを含める。詳細と同じ配布元・profile判定で、未設定や類似URLを除外し、カードの保存・評価IDとデザインを保持（[PR #23](https://github.com/iceiceice999/rock/pull/23)）。
- Noah無料クラウド3種のブラウザ全終了後の成果保存・再表示・ファイル取得と停止を本番受入。保存済み添付の誤注記を補正（実行器 [PR #18](https://github.com/iceiceice999/rock/pull/18)、受入・表示補正 [PR #21](https://github.com/iceiceice999/rock/pull/21)）。
- Noahの進捗を現main・旧PRの祖先・既存本番受入記録と照合し、task索引・project.md・README・進捗JSON・H1の次作業を同期。未確認の運用・集客・実機受入は残件として保持（[PR #20](https://github.com/iceiceice999/rock/pull/20)）。
- Noahへ無料枠の公式MCPクラウド実行器を追加。永続alarm、依頼分離、期限・停止、対応profile限定、掲載削除後の停止を実装（[PR #18](https://github.com/iceiceice999/rock/pull/18)、Noah本番受入は継続中）。
- Noahの実モデル継続時のHTTP400と未実行の完了報告を修正し、公開209のPixelで外部登録→認証付き実行→成果の再読込を再検証（[PR #19](https://github.com/iceiceice999/rock/pull/19)）。
- NoahのWordPress/EC集客記事と直接導線を改善し、自社Xで紹介を公開。入口の経路別集計と6時間の集客改善を接続。実顧客の申込・承認は未確認（task101、[PR #17](https://github.com/iceiceice999/rock/pull/17)）。

- mii成人研修の3方式比較教材・匿名記入票・翌日再現課題・ローカル集計を`docs/mii/training-study.md`と`experiments/motion-parallax/training-study/`へ追加。共通OSと全室目標を保持、実追跡・実機・参加者未受入。PR未作成。

## 2026-11-22

- Noahのピンを、構図100選のような場面の絵（16の型）と本物の題で描く部品を足し、棚の17枚に絵を付けた。グリッドは、確かめた日本語の題と絵（pin）がある時に出す。約1.7万件は Luna Max の指示書（task131）（Opus / Noelle。本人指示「この方向でいい」「lunamaxにやらせる指示書書いて」。`lib/noah-pin-scene.ts`・`components/noah-pin-scene.tsx`・`lib/noah-pin-scenes-shelf.ts`・spec-115 の 9 章）。
- デザイン参照ライブラリを rock に入れた（Opus / Noelle。本人指示「実際に使えるように参照ライブラリの雛形を作って…AGENTS.mdに追記する文も入れて」）。Codex の雛形（ノエルの Mac の中だけにあった）を、Noah の実際の参照 4 枚（図解のカード・余白の写真の並び・今のピンのグリッド・よりみちのタイムラインとトーク）で埋め、`design/references/` に置いた。AGENTS.md に「9. 画面を作る時」を足した（[PR #42](https://github.com/iceiceice999/rock/pull/42)）。
- Noah のボードに「このボードに合う Agent」を足した（Opus / Noelle。本人指示「どのボードに保存したかでおすすめが変わるようにして。ボードごとの違いを実際に触って見たい」）。ボードの保存を起点に、他の人のボードから Pixie で行き着く物を出す。ボードが違えば違う物が出て、保存するとその場で変わる。学習なし・5 人より少ない人の保存からは出さない）（[PR #40](https://github.com/iceiceice999/rock/pull/40)）。
- Noah の Agent 収集で、1 回きりの出所の失敗（GitHub の一時的な不調・混雑）で実行全体が「失敗」になっていたのを直した（Opus / Noelle。本人の問い「毎日更新してくれるシステム作ってって前いったけどできた？」）。本番への取り込み・掲載の失敗、形が変わった応答、X の鍵、同じ出所が 6 回続けて失敗した時だけを「人が見る失敗」にする。毎回の実行の要約に、台帳・握手・一覧に載る数と、出所ごとの数と失敗を出す）（[PR #38](https://github.com/iceiceice999/rock/pull/38)）。
- Noahの収集停止の記録を正本へ移植し、旧mainの手動実行とCodexの毎時実行で収集を復旧。24時間の鮮度と正本への実行先切り替えは追跡中（[PR #15](https://github.com/iceiceice999/rock/pull/15)、[PR #16](https://github.com/iceiceice999/rock/pull/16)、[復旧実行](https://github.com/k999ln/rock/actions/runs/45032700818)）。
- NoahのWordPress/EC診断2種をSites208で実行・保存・再読込まで受入し、掲載時刻と成果本文の表示を補正。登録媒体への紹介・6時間の成果取得を接続、実注文/承認は0件（[PR #14](https://github.com/iceiceice999/rock/pull/14)）。
- Noahの自律収集の変更とtask 125・126を正本へ移植した（[PR #13](https://github.com/iceiceice999/rock/pull/13)）。本番の復旧・配備と運用確認はtask 125に記録する。
- Noahの各チャット差分（固定CLI6種、公開サイト診断2種、ココナラ下書き、Pixel受入記録）を統合し、全体verify成功。クラウドCLI本番配備は未完了（[PR #12](https://github.com/iceiceice999/rock/pull/12)）。
- NoahからDaisukeのAniccaでココナラの公開募集を探索し、Macで提案の下書きを受け取り、停止できるようにした（[PR #11](https://github.com/iceiceice999/rock/pull/11)）。
- Noah公開203のPixel実機受入をREADME・task100・作業一覧へ記録。ポコ音の録音、振動完了、Agentboard新規登録→認証付き実行→成果の再読込保持を確認（[PR #3](https://github.com/iceiceice999/rock/pull/3)）。
- NoahのCLI実行器に公式Memory/FilesystemとNode 24固定環境を追加。依頼分離・ファイル作成/読込・領域外拒否をLinuxで検証。クラウド配備は未完了（[PR #1](https://github.com/iceiceice999/rock/pull/1)）。
- Noahの法人Agent統合をSites206で公開し、共通実行・保存・再読込と自動再判定を実測。提供元とNoahの保存範囲を明記（[PR #8](https://github.com/iceiceice999/rock/pull/8)）。
- Noah: 掲載配布元から公開MCP接続を照合し、Noah内の入力・実行・成果保存に対応（[PR #7](https://github.com/iceiceice999/rock/pull/7)）。


- Noahの公開Agent一覧と提携案件の非公開索引に、完全取得・候補照合・公開条件の定期点検と自社MCPの共通一覧接続を追加。本番統合は受入中（task101、[PR #8](https://github.com/iceiceice999/rock/pull/8)）。

- 稼ぎ方の設計図の工程に「何を待つか」を足し、待つ相手が全部終わった工程から同時に進める形にした（task122、Opus / Noelle。本人の評価「（段に並べ直した図は）いいとおもう。でもピン画像にはわかりにくすぎる、遷移先の説明画面ならいい」と「許可して」）。470 件の平均 15.1 工程が 9.0 段に、FX × YouTube は 19 工程が 11 段になり、提携の審査を待つ間に台本・動画・LP を作る。収益化の申し込み（AdSense・YouTube パートナー）は出した後へ、ASP の登録は載せる場を作った後へ移した（どちらも出典で確かめ、`NOAH_ACCOUNTS` の事実に入れた）。段の図は、審査者だけの説明画面 `/noah/review/business` に置き、ピンには使わない。待つ相手の前提は `NOAH_STEP_WAITS` にまとめ、本人の答えで直す（仕様 12 章、[PR #424](https://github.com/k999ln/rock/pull/424)）。
- Noah が Switch（sandbox-quantum/switch）を自分で拾えなかった原因を直した（task 125、Opus / Noelle。本人指示「こういう便利機能を私がツイッターで検索するんじゃなくて Noah にやらせたい」）。GitHub は Agent の道具の話題（ai-agents・multi-agent・agent-orchestration・claude-code・codex）も読み、作られたのが前でも 1 日に 50 以上かつ 2% 以上スターが伸びた repo を拾う。Product Hunt の公開フィードから Agent・AI の道具だけを拾う。Codex の Luna Max が毎日 X を読み、配布元まで読んで日本語で書いた理解を「Noahが読んだ」として載せる口を作った。まとめ役 20 人は `data/noah-scout-curators.json`。配備・X のアカウント・毎日の読み取りは Codex（`codex/tasks/125-noah-scout.md`）。トップの最初の列をパッケージにする指示書も書いた（`codex/tasks/126-noah-packages-first.md`、[PR #421](https://github.com/k999ln/rock/pull/421)）。
- 旧 main の #415 までの履歴と移行先の Gradio 実行・タップ設定を統合し、開発・PR の参照先を iceiceice999/rock に揃えた（[PR #6](https://github.com/iceiceice999/rock/pull/6)）。
- task 103 を今の決まり（使い続けた割合）で作った（Opus / Noelle。本人指示「やるべきこと全部やって」）。Noah の依頼・委任・手元の Agent の記録から、1 か月に 1 回でも頼めば続けた、として eSIM を入れて始めた人と入れずに始めた人を比べ、運営の画面に 95% の幅と判定を出す。Codex の月額の解約率の版（#364）は、月額をやめたので入れない（[PR #415](https://github.com/k999ln/rock/pull/415)）。
- task 101 の項目 1・4（Noah の運営向けの月別の従量と移る引き金・runner が止まった時の復旧試験、Codex の #370）を今の main に入れた（Opus / Noelle。本人指示「やるべきこと全部やって」）。利用の画面は main の形（引数で範囲を受け取る）に、クラウドの従量の欄を足した（[PR #414](https://github.com/k999ln/rock/pull/414)）。
- task 105（自社クラウドの費用上限・見張り・復元練習、Codex の #368）を今の main に入れた（Opus / Noelle。本人指示「やるべきこと全部やって」）。migration を 0058 に付け直し、その表・索引・trigger が migrator で全部入る事の試験を足した（[PR #413](https://github.com/k999ln/rock/pull/413)）。
- task 13（iOS の eSIM 導入と Eve のホーム画面、Codex の #372）を今の main に入れた（Opus / Noelle。本人指示「やるべきこと全部やって」）。migration を 0057 に付け直し、接続画面の見出しは main の新しい文にした。手元の本番ビルドで応答ヘッダを測り直した。iPhone 実機の確かめは未実施（[PR #412](https://github.com/k999ln/rock/pull/412)）。
- task 102（SIM の証明、Codex の #365）を今の main に入れた（Opus / Noelle。本人指示「やるべきこと全部やって」）。migration を 0056 に付け直し、会員登録の廃止の後は、このブラウザの本人に SIM を束ねる形にした（[PR #411](https://github.com/k999ln/rock/pull/411)）。
- Noahの定期便の台帳を作った（task124、Opus / Noelle。本人の決定「配給制にする」「現金で渡す」「本人の分から差し引く」）。Agentが実際に稼いだ現金だけを月ごとに締め、作業料（いつも現金）と全員への等分（今は現金、仕入先とつながったら物）に分ける。有料は、等分が値段以上の月だけ等分から差し引く。締めは途中で止まっても続きから動き、振込の一覧はCSVで出す（振込は本人が押す）。口座番号は持たずHMACだけ。切り替えは閉のままで、本番の動きは変わらない。migration 0055の本番適用は本人の許可の後。棚・300人の試行・公開の審査者の操作が本番で使えなかった（IDだけを見ていた）のも直した（[PR #410](https://github.com/k999ln/rock/pull/410)）。
- Noahの推し活のエージェントを、ネットで調べた困り事に合わせて作り直した（task122、Opus / Noelle。本人の問い「推し活遠征アプリですでにできることじゃない？ペインポイントおさえてる？」と回答「ネットで調べて必要なことは」）。今あるアプリ（FanFun・おしきゅん・チケットカレンダー・推し活支出管理）は予定を手で入れて知らせるまで。主役を、①公式の告知・発売の期間を公開の出典から自動で集める、②当落の日・宿の無料取消の期限・交通の早割の締切を突き合わせ、当落の前に押さえ外れたら期限内に取り消し当たったら安い部屋を拾う、③公式のリセールと詐欺の注意、に絞った。困り事6つを出典付きで `NOAH_OSHI_PAINS` に。仕様11.2。
- eSIM と自社クラウドの設計（PR #360）を、11-22 の本人方針に合わせて main に入れた（Opus / Noelle。本人指示「それでやって」）。月額を取らない・会員登録の廃止・スマホの eSIM はクラウドへの鍵、が 11-21 の決めより優先する所に「11-22 で更新」と印を付けた。離脱率の測り方を、解約率から「続けて使う割合」に変えた（`codex/tasks/103-esim-churn-measure.md`、`lib/churn-cohort.ts` の説明）。03-esim の §1・§2・§7 は、main の新しい文（専用eSIM の導入手順・閉じた後の動作）を土台にした。

- Noahの配給（画面では「定期便」）のお金の決まりを記録。本人の取り分はゆくゆく全部物、仕入先とつながるまでは現金。何割かは未定、残りはAgentを作った人と運営の分。利用者全員への等分は物・寄与の分は作業料として現金。箱はおまかせ。eSIMは最初は必須にしない。渡す前に税理士・弁護士に確認。受け取る人が見る「配給」を「定期便」に変えた（04「Noahの配給」、[PR #404](https://github.com/k999ln/rock/pull/404)）。
- Noahの稼ぎ方の設計図に推し活を足した（task122、Opus / Noelle。本人指示「推し活向けのイベント予約とかグッズかう代行自動ボットもいれて」）。推し活の手伝いはNoahのエージェント1つ（公式の告知を見張る・予定に入れる・知らせる・遠征を探す・家計簿。申込と支払いは本人が押す。値段はNoahの料金に従う）として定義し、会社の稼ぎ方は海外向けの購入代行（後回し。人の速さ・数量制限の内・チケットは扱わない・古物の要否は本人が確かめる）、予定まとめ、遠征の紹介、絵柄なしの用品の物販の37件（合計470件）。抽選・先着への自動申込、転売、買い占め、複数アカウント、待機列の回避、版権グッズは作らない（理由と出典付き）。仕様 `docs/noah/spec-122-business-blueprints.md` の11章、試験1本追加。

- Noahの全掲載を対象に提供元の公式定義解決・MCP入力/Work保存・対応状況点検を追加。TimeとSequential Thinkingの固定CLIを隔離環境で検証し、guessit-jsの実MCP結果保存を確認。本番クラウド未配備・全件受入は継続中（task125、[PR #1](https://github.com/iceiceice999/rock/pull/1)）。

- GitHub新アカウントのプロフィールを整理し、rock全74ブランチの履歴保持を照合。過去PR 28件の復元用ブランチと403件のPR記録を新rockへ保全し、取得し直したバックアップのhashを確認。移行後CIの全履歴検査時間・CodeQL読取権限を調整（[PR #1](https://github.com/iceiceice999/rock/pull/1)、本番受入は未完了）。

- Noahの公式CLI管理クラウド、接続・停止・結果保存と提供元接続の選択を実装。公式2配布物の隔離実行と3幅Chrome試験を確認。本番配備・実モデル受入はWorkers Paid利用先の確定待ち（task125、[新rock PR #1](https://github.com/iceiceice999/rock/pull/1)、旧 #402、Draft）。


- 移行先privateリポジトリのCodeQLにActions読取権限を追加し、全履歴SPIDERの検査時間を有界で延長。固定版スキャナ・既存検知規則・失敗時の拒否は維持（[PR #3](https://github.com/iceiceice999/rock/pull/3)）。

- Noahの通常タップに低遅延のポコ音・振動・押下反応と設定内の試聴を追加し、評価数のないMCP Registry表示をカードから除去。接続成功音・既存ミュート・元サイト評価を保持（task100、[PR #3](https://github.com/iceiceice999/rock/pull/3)）。
- Noahに公開Gradio Agentの入力・実行受付・成果保存を追加。二重実行防止、結果通信維持、6言語、過去成果の再表示を検証し、全体verify成功。公開後・Pixelは受入中（task100、[PR #2](https://github.com/iceiceice999/rock/pull/2)）。

- Noahの登録先429に対する待機時刻表示・本人別の再送防止と、本番100ブラウザの限定検査スクリプトを追加。公開199/mainのUIを保全して全体verify成功、公開とPixelの新規登録一周は受入中（task100、[PR #400](https://github.com/k999ln/rock/pull/400)）。

- 第198版で公開したホーム・検索・Agentの操作画面・Hugging Face再表示の変更をGitHub mainに取り込み、ココナラの入口を保全（[PR #399](https://github.com/k999ln/rock/pull/399)）。

- avoado.siの公開元をGitHub mainに統一し、Macと本番のGitツリーを照合する手順をAGENTS.mdに追加。公開版のAgent共有に関する記録を取り込んだ（[PR #398](https://github.com/k999ln/rock/pull/398)）。

- 公開Agent詳細に個別共有・URLコピー・X投稿リンク、公開条件を確認する個別OG/Twitter情報とPNG生成を追加（Sites公開ソース、専用PRなし）。
- Noahの公開入口 `/`・`/noah` にOpen Graph・X大型画像カードと公開PNGを追加（Sites公開ソース、専用PRなし）。

- Noah公開195・196を保全して接続位置・用途名を統合し、検索先詳細の操作名が縦に崩れるCSS競合を公開197で修正。全体verify・3幅ブラウザ試験・Pixelの検索→接続→新規成果10件→再読み込みを確認（task100、[PR #394](https://github.com/k999ln/rock/pull/394)）。

- Noahの稼ぎ方の設計図の1段目（task122。Opus / Noelle。本人指示「アフィに登録して案件選んで動画作ってSNS運用させてLPつくって…すべての商売の手段として自動化したい」）。分類表から433件（紹介250・受注48・デジタル商品90・広告収益24・物販16・アプリ5）の設計図を作り、登録から入金の確認までの工程を自動・押すだけ・本人・本人が確かめるに分けて理由を付け、確かめたエージェントだけを工程に当てて並べる。アカウントを作る順、Eveが作る能力の一覧、稼いだ分だけの予算、14日・10件で続けるか止めるかの式。`scripts/noah-business-plan.mjs` で公開の一覧172件・集めた紹介1,000件から計画を書き出す（確かめたエージェントは0、Eveが作る能力20）。試験7本（`tests/noah-business.test.mjs`）。仕様 `docs/noah/spec-122-business-blueprints.md`。[PR #391](https://github.com/k999ln/rock/pull/391)。

- Noahにココナラの返信・応募・正式納品を追加。本人のMacで専用Chromeの画面非占有と、タブを閉じた後の納品照合を確認した（[PR #393](https://github.com/k999ln/rock/pull/393)）。

- Noahの収集カード・外部評価を内部詳細へ統一し、確認済み接続と公開Spaceの利用画面をNoah内へ結線。未対応・API専用・埋込拒否は理由付きで取込設定へ案内。初期ロード表示も調整（PR #390）。

- Noahのロード画面をカード型プレースホルダーと小さなロゴに変更し公開191へ反映。スマホの読み込み・動きを減らす設定・外部評価の実数照合をブラウザ試験へ追加（task120、[PR #390](https://github.com/k999ln/rock/pull/390)）。

- Noahで長い一覧の成果（131,072 bytesで切れたJSON）が画面に1件も並ばなかった不具合を修正。最後まで届いた項目だけを一覧で出し、「成果の一部を表示しています」を1回にした。本番のTipline（一覧413件）で接続→頼む→成功を実測し、届いていた326件を取り出せることを確認（spec-87、[PR #395](https://github.com/k999ln/rock/pull/395)）。
- Noah公開192の接続ロゴ・成功音/振動と個別設定を最新mainへ受入。全体verify成功、Pixelで検索→接続→新規成果10件→再表示を実測し、再生音と振動完了を記録（task100、[PR #392](https://github.com/k999ln/rock/pull/392)）。
- NoahのSPIDER履歴検知を、公開の振動設定名と秘密値拒否テストの2組に限定して分類。固定版ポリシー・別値/別パスの検出20試験と全履歴0候補を確認し、公開190のホーム整理・191の読み込み表示とmainのモバイル修正を保持して統合（[PR #377](https://github.com/k999ln/rock/pull/377)）。
- Noahの購入履歴からeSIM設定を再開し、端末利用権の確認後にAgent一覧へ進める案内と、契約ごとの確定使用料・予約額の明細を追加した（task 11・94、[PR #389](https://github.com/k999ln/rock/pull/389)）。
- Noah検索修正後のWeb security実測/input hash不一致を再実測で解消し、全体verify成功（主要4,922成功・4skip、API1,918、CSV385）。追加収集元・並び替え・外部評価を共通カードへ統合（task120、[PR #388](https://github.com/k999ln/rock/pull/388)）。
- Noahを実Chromeのスマホ表示で確認し、収集Agentが見つからないホーム検索と小さいタップ範囲を修正。再実行用ブラウザ試験を追加（task120、[PR #388](https://github.com/k999ln/rock/pull/388)）。
- Noahのカードと掲載Agent詳細から利用人数・王冠・コメント列を外し、元サイト評価へ一本化。公開186・390px/590pxを確認。全体verifyは別の共有機能の既存lintで停止（task100、[PR #386](https://github.com/k999ln/rock/pull/386)）。
- Noahの評価元で付いたGitHubスター/Hugging Faceいいね等をカードに常時表示。元APIの実数と公開184の表示・390pxレイアウトを確認（task100、[PR #386](https://github.com/k999ln/rock/pull/386)）。
- Noahの既存Agentと収集Agentを共通カード・王冠/コメントへ統合し公開182へ反映。390px/590pxの表示、絞り込み間の評価引継ぎと取り消しを確認（task100、[PR #386](https://github.com/k999ln/rock/pull/386)）。
- Noah公開189の最新UI/機能を保持してGitへ統合。GitHub全体verifyは4,931成功・4skip・0失敗、公開側も4,907成功。390/1280pxと主要導線を確認し、SPIDERの履歴検知8件は別残件として記録（[PR #377](https://github.com/k999ln/rock/pull/377)）。

- Noahの最新公開188にある共有カード・組み合わせ・法人入口・モバイル表示・出典付き調査候補をGitへ統合。mainの配給/eSIM実装と実機受入記録を保持し、共有部品のlintと画面試験を修正（[PR #377](https://github.com/k999ln/rock/pull/377)）。

- Noah: Pixel実機で会員登録なしの外部登録→認証付きAgent実行→成果保存/再表示と、本番100ブラウザ・400要求の所有者分離を確認。100人向け配布文を現行導線へ訂正し、eSIM・専用クラウド候補の費用/未送信質問票を記録（task100、docs/noah、docs/esim、PR #377）。

- Pixel 10の画面保持・消灯後30分の自動ロック猶予を設定し、公開Noahを会員登録なしで接続→依頼→成果5件受取→保存から再表示まで実機確認（[PR #377](https://github.com/k999ln/rock/pull/377)）。



- Noahの専用回線に配送先登録を追加。運営Dockで入荷・定期配給・運営負担額を記録し、本人向け通知から受取までを模擬環境で照合した。Dockは台帳の復旧後にエラー表示を解消し、外部Agentの空の成功応答・不正な完了フラグは同じ仕事番号で要確認にする（[PR #387](https://github.com/k999ln/rock/pull/387)）。
- Noahの集める場所を増やした（task121。Opus / Noelle。本人指示「twitterとかredditとか、github repoとか他に考えられる場所探して、常に新しく使いやすいものが上に」）。Hacker News・GitHubのMCPの新着・Hugging FaceのMCP Space・npm・DockerのMCP一覧・awesome一覧・Smithery（鍵がある時）を5分ごとの収集に追加し、CodexがX・Reddit・Blueskyで読んだリンクを受け取る口（`scripts/noah-collector-social.mjs`）を用意。「新しく見つかったAgent」を新しく使いやすい順（学習・乱数なし）に並べ、動かし方（スマホで今すぐ・ブラウザ・Mac・鍵）を表示。握手の済んだ系列を収集機が1日400系列まで一覧へ自動で入れる（署名付き・変わった物だけ）。グリッドのお試しは新しく握手が通った順。試験10本（`tests/noah-collection-sources.test.mjs`）。[PR #385](https://github.com/k999ln/rock/pull/385)。本番の配備はCodex。
- Noahの収集欄をUX操作試験し、全件表示での検索条件引継ぎ・条件クリア・通信失敗時の再試行を修正（task120、[PR #384](https://github.com/k999ln/rock/pull/384)）。
- 農家検索を削除し、運営Dockで指定した配給を本人の模擬専用回線で受領する流れに変更。朝9時までの[英語の開発プロンプト](docs/prompts/noah-esim-free-device-trial-20261122.md)を並行開発と照合し、入荷・在庫割当・定期配給の合格条件を記載。eSIM用クラウド入口、Agent別の実行先選択、画面を閉じた後の結果照会と成果内訳を追加（[PR #382](https://github.com/k999ln/rock/pull/382)）。

- Noah公開トップにAgent収集・外部評価を表示し、公開版177へ反映。Mac常駐を停止し、クラウド2回の継続収集・掲載更新を確認。5分ごとのActions定期実行を有効化（[PR #380](https://github.com/k999ln/rock/pull/380)、task120。Xはキー待ち）。

- Noahの継続Agent収集・出典別カード・外部評価同期を公開版171へ反映し、運営Macの常駐収集から署名付き自動掲載を確認。XはAPIキー待ち（task120、[PR #380](https://github.com/k999ln/rock/pull/380)）。

- Noah法人相談から登録済み媒体の記事への正式紹介を開始。媒体証拠の分離、広告タグの原文保持、対象媒体の成果抽出とChrome実取得を確認（toolkits/noah-affiliate-agents、PR #374）。

- Noahのサービス組み合わせに、候補作成・条件点検・匿名準備票・実成果承認の重複排除と専用Workerを追加。3準備ガイドをNoah版187に公開。紹介条件とASP再認証は未受入（toolkits/noah-affiliate-agents、PR #374）。

- Noah法人si導入準備に、認証済みChromeの成果・承認・支払取得と0件を含む受領票・自動点検、公開記事のサイトマップを追加。実取得・本番保存を確認。紹介経路・ASP継続接続・銀行照合は未完了（toolkits/noah-affiliate-agents、PR #374）。

- Noahの法人si導入準備を会員登録不要の公開Web/MCP、集客計画、ASP承認・支払・銀行照合・費用台帳として実装。継続実行器による自社記事公開を開始し、Noah版175に入口掲載。ASP/銀行自動取得は未接続、紹介は媒体許可と正式リンク確認まで停止（toolkits/noah-affiliate-agents、PR #374）。

- Noah用のWeb・PC相談と紹介案件運営をsource ZIP/MCPキットとして追加。掲載条件検査・非公開情報の分離・下書き・実績集計を実装し、専用11試験とWorker dry-runを確認。本番登録・配備前（task101、[PR #374](https://github.com/k999ln/rock/pull/374)）。
- 配給担当者が地域・品目から全国の生産者を探し、6農園の公式窓口を開いて運営予算での買取を直接相談できるMac用ツールを追加（[PR #381](https://github.com/k999ln/rock/pull/381)）。

- Noahの0円申込・模擬専用回線・食料と日用品の案内をローカルWorkersで接続し、停止、成果受取、0円の使用記録を検証する試験を追加（PR #378）。

- Noah のホームをピンタレスト風にした（task 115。Opus / Noelle。本人指示「Noahもっとピンタレストっぽく。redditとかgithubでUIとアルゴリズム取ってきて」と回答）。今動かせる Agent のグリッド（Gestalt の Masonry の決まりを書き写した・2〜6 列・分野の色の面と頭文字）、ボードへ保存（公開も選べる・フォロー）、「表示しない」、詳細の「これも使われています」、上の帯の検索とメニュー。並びは学習なし・乱数なし（X の For You の作りの形・Reddit の hot・Pinterest の Pixie を決まった値で。票 = 保存した人 + 2 × 成果が返った人 − 5 × 表示しない人）。表 6 つ（migration 0054）、`GET /api/noah/pins`・`GET`/`POST /api/noah/boards`。一般公開までは審査者だけ（一般の人は今のタイムライン）。試験 9 本（`tests/noah-pins.test.mjs`）。[PR #375](https://github.com/k999ln/rock/pull/375)。設計は `docs/noah/spec-115-pin-grid.md`、決定は docs/structure/07 の 2026-11-22。本番の migration・配備はしていない。

- Noahの画面統合後に全体verify成功（4,856 pass・4 skip）、公開導線12項目を確認。旧URLの正規転送とブラウザ保存権限を検査スクリプトへ反映（[PR #377](https://github.com/k999ln/rock/pull/377)）。

- Noah会員登録不要化を公開179へ反映。178の画面整理を保持し、公開APIで接続→依頼→成果再表示と別所有者404を実測。Pixel一周は端末解除待ち（[PR #377](https://github.com/k999ln/rock/pull/377)）。

- NoahのREADMEから旧eSIM必須の開始説明を更新。収集・法人入口を保った画面分岐テストの部品境界を補い、4件成功を確認（[PR #377](https://github.com/k999ln/rock/pull/377)）。

- Noahの登録なし自動開始とブラウザ専用保存権限を実装。既存データと管理権限を分離し、接続→成果再表示をAPI試験。公開・実機一周は検証中（[PR #377](https://github.com/k999ln/rock/pull/377)）。

- Noahの会員制廃止を最新仕様へ記録し実装着手。ADBでPixel操作を復旧、公開175の接続/保存修正を統合。新方式の公開・実機一周は未完了（[PR #377](https://github.com/k999ln/rock/pull/377)）。

- Noah実機検証の復旧状況を更新。操作ツール未提供とPixelのWi-Fi切断を確認し、設定確認・現在の接続先を依頼（[PR #377](https://github.com/k999ln/rock/pull/377)）。

- Noahの実機検証を更新：本人のPixel画面オープン報告とWi-Fi/点灯を確認。現在はMac側画面操作ツールの障害で未完了と記録（[PR #377](https://github.com/k999ln/rock/pull/377)）。
- Noahの検索入口を /noah/explore、保存を /noah/saved に統合し、Mac・コミュニティ系11ページを撤去。公開178で旧URL転送9件と390px表示を確認。保存APIとデータ、収集・法人入口は保全（PR #377）。

- NoahのAgent詳細で接続と保存の間隔を16px確保し、保存を白地の補助ボタンに変更。公開175へ反映し320/390/1280pxで重なりなし、全体verify成功（PR #377）。

- Noah一周検査の4件と選択肢翻訳を公開173へ反映。登録済み/画像未受取/検索から成果保持/ホームと投稿一覧を公開ブラウザで確認。全体verify成功（4,844 pass・4 skip、API1,918、CSV385）。実機Androidの独立確認は別途継続（[PR #377](https://github.com/k999ln/rock/pull/377)）。

- Noah公開172の4件修正を受入ブランチへ統合・pushし、171収集機能の保全と関連31試験/公開9項目を確認。実機一周は画面ロック解除待ちとして記録（[PR #377](https://github.com/k999ln/rock/pull/377)）。

- Noahの一周検査4件を修正：登録済み接続の再利用、画像未受取の明示、6言語の操作名、ホーム/タイムライン分離。公開172へ反映、選択肢の訳語追補と最終検証を継続中（PR #377）。

- Noah公開170の透過faviconの独立確認を受領し、一周検査165/166と公開170の確認範囲を分離。ホーム/タイムラインの同一表示は仕様照合待ちとして記録（[PR #377](https://github.com/k999ln/rock/pull/377)）。

- Noahの透過タブロゴを公開170へ反映。公開169のピン表示と167のeSIM対応を保持し、公開HTML・SVG実体一致・9項目を確認（[PR #377](https://github.com/k999ln/rock/pull/377)、元変更 PR #376）。

- Noah公開167で利用開始を接続確認へ変更し、専用新規登録を撤去。明示されたNoah権限で同じ本人の登録情報・仕事・成果を使うAPIを追加。公開eSIM設定と実機での本人連携は未完了。成果カード・画像保存は公開165へ反映。最終verify 4,829成功・4skip、公開390pxと元成果への復帰を確認（[PR #377](https://github.com/k999ln/rock/pull/377)）。

- Noah公開版163/164でWorkersの外部登録・認証付き実行を修正し、実登録1件→成果保存と本人の実スマホでの成果表示を確認。失敗の再入力/履歴保持、匿名タイムライン、100人の合成分離試験を追加。全体verify 4,811成功・4skip。100人の段階試用手順を記録（[PR #377](https://github.com/k999ln/rock/pull/377)）。
- Noah のホームをピンタレスト風にした（task 115。Opus / Noelle。本人指示「Noahもっとピンタレストっぽく。redditとかgithubでUIとアルゴリズム取ってきて」と回答）。今動かせる Agent のグリッド（Gestalt の Masonry の決まりを書き写した・2〜6 列・分野の色の面と頭文字）、ボードへ保存（公開も選べる・フォロー）、「表示しない」、詳細の「これも使われています」、上の帯の検索とメニュー。並びは学習なし・乱数なし（X の For You の作りの形・Reddit の hot・Pinterest の Pixie を決まった値で。票 = 保存した人 + 2 × 成果が返った人 − 5 × 表示しない人）。表 6 つ（migration 0054）、`GET /api/noah/pins`・`GET`/`POST /api/noah/boards`。一般公開までは審査者だけ（一般の人は今のタイムライン）。試験 9 本（`tests/noah-pins.test.mjs`）。設計は `docs/noah/spec-115-pin-grid.md`、決定は docs/structure/07 の 2026-11-22。本番の migration・配備はしていない。

- NoahにCowAgentのMac準備ガイド（18秒の操作動画・日本語字幕）と公開3ページのサイトマップを追加し、カタログ・README・YouTube投稿用の導線をつないだ。配備・投稿前（task 71、[PR #369](https://github.com/k999ln/rock/pull/369)）。

- Noahのタブアイコンを白背景PNGから元画像を保持した透過ロゴSVGへ統一（app/noah/layout.tsx、PR #376）。

- Noahの成果を要点・一覧カード・画像プレビューへ整理し、受信画像のWork保持と実画像ファイルの保存を追加（lib/noah-result-*・components/noah-result-content、PR #376）。全体verify・画像保存のbyte一致検証に成功。

- Noahの主要12画面を指定の4タブ/2列デザインへ統一し、登録の保存再利用同意、ロゴ読み込み、振動設定、6言語UIとRTLを統合（app/noah・components/noah-*、[PR #376](https://github.com/k999ln/rock/pull/376)）。全体verify成功、公開反映は未実施。

- Noahの公式API登録・本人別の暗号化キー保管・自作の分離ブラウザとスマホ本人確認を公開版161へ反映。全体verify 4,790成功・4skip、クラウドChromiumの合成手順とスマホ確認画面を検証。Dock入口は公開Noahへ修正。実サービスのブラウザ手順と100人向け容量は未受入（[PR #373](https://github.com/k999ln/rock/pull/373)）。

- Noahを新しい投稿/Agentカードと登録情報の暗号化保存・再利用・操作ごとの委任に更新し、公開版159へ反映。保存/停止と公開Agentの実依頼・成果受取を確認、全体verify成功。外部登録executorは未接続（[PR #371](https://github.com/k999ln/rock/pull/371)）。

- Noahの読み込みを花形ロゴに統一し、タップ・選択・接続成功の短い振動、保存されるOFF設定、動きを減らす表示を追加（task100、[PR #371](https://github.com/k999ln/rock/pull/371)へ統合）。

- Noah公開版156でログイン後の選択保持・登録状態の再確認・進捗/成果への導線を反映。本人承認の掲載担当を設定し172件を取り込み、公開環境のスマホ幅で読み取り専用1件の接続→成果受領→切断後の保持を確認。全体verify 4,759成功・4skip（[PR #358](https://github.com/k999ln/rock/pull/358)）。
- iPhone・iPadのeSIM導入リンクとQR、Eveのホーム画面追加、導入宣言と事業者通知の照合を実装。iPhone実機確認は未実施（[PR #372](https://github.com/k999ln/rock/pull/372)、task 13）。
- task 101 の項目 1・4 として Noah の運営向け月別従量と移行の引き金、runner の同一 ID 再配送防止と合成 Cloudflare 復旧試験を追加（[PR #370](https://github.com/k999ln/rock/pull/370)）。

- task 105 のクラウド新規受付に費用上限を追加し、Noah の日別 SLO、通知の振り分け、D1・R2 のローカル復元練習と運用手順を実装（[PR #368](https://github.com/k999ln/rock/pull/368)）。

## 2026-11-21

- タスク 102 で公式資料に基づく Endorse トークンの署名検証、SIM の account への紐付け・解除・照合 API、D1 migration 0056（main への統合の時に 0054 から付け直し）を追加した。[PR #365](https://github.com/k999ln/rock/pull/365)

- 本人の「規定で進めて」（22:54）で、自社クラウドの K1〜K10 と eSIM の 11〜15 を決めた（Opus / Noelle）。07 に 1 行、03-esim 0 章と compute-placement 0 章を決定に、task 10〜13・101 に決めを反映、task 102〜105 を追加。`lib/cloud-cost.ts`（定価での実費と黒殿へ移す引き金）と `lib/churn-cohort.ts`（eSIM つきとカードだけの解約率と 3 か月の継続、Wilson の幅、判定）を実装し、`tests/cloud-cost.test.mjs`・`tests/churn-cohort.test.mjs`（23 本）を足した。README の eSIM の節を更新。

- 本人の回答（22:31）で eSIM と自社クラウドの設計を直した（Opus / Noelle）。`docs/structure/03-esim.md` 0 章にスマホと自社の端末の eSIM の違い・スマホの型 S/M・離脱率の仮説と測り方、`docs/compute-placement.md` 0 章に自社クラウドの案 A〜D・回線の終端 N1〜N3・本人の鍵 K・運用の設計。07 に 1 行。（[PR #360](https://github.com/k999ln/rock/pull/360)）

- eSIM の載せる先と計算の置き場所を設計した（Opus / Noelle。本人指示「早く設計して」）。`docs/structure/03-esim.md` に 0 章（スマホに売らず Hub・専用端末・車の回線と鍵にする、制度、訂正 3 点）、`docs/compute-placement.md`（従量で始め、引き金の後に黒殿の 1 ノードへ）、07 に 1 行、05・noah-own-device に参照、task 101。（[PR #360](https://github.com/k999ln/rock/pull/360)）
- Noah の取り込みの結果を、本番の書き込みを抑えて入れられるようにした（Opus / Noelle。本人指示「全部やって今つかえる状態にして」）。入れる処理は、変わっていない候補・握手の行・系列を書かない（同じファイルや、1 時間後に握手し直しただけのファイルを入れ直しても 0 行）。1 回ごとに書いた行の数（D1 は索引を含む）を返し、運営の画面に合計を出す。手元の書き出しに `--limit`（数を絞る）と `--first`（棚のカードが使う系列を先に）を足した。本番の D1 の日ごとの上限が確かめられていないので、最初は 2,000 系列（約 2.6 万行）から入れる。新しい系列 1 つで約 13 行（索引を含む。以前の「約 3 行」を直した）。試験 1 本を足し、1 本を広げた（`tests/noah-intake-import.test.mjs`）。`docs/noah/spec-97-launch-ops.md` の 12 章。

- Noah の棚の最初のカード 17 枚（下書き）を用意した（Opus / Noelle。本人の回答「選んで用意して」）。`data/noah-shelf-first-cards.json`（稼ぐ・仕事を省く 7・教育 4・暮らし 6。健康は除く）。手元の巡回が一覧に載せた系列から選び、どれも相手のサーバーの道具 1 つで終わり、道具を 1 回ずつ実際に呼んで成果が返る事と、入力欄にできる事を確かめた（仕訳・インボイス番号・広告文の点検・自動化の仕様書・Web 調査・求人・法令・英語の発音・中国語・クイズ・算数ぬりえ・ふるさと納税・年末調整・手取り・紅葉・コインロッカー・保育園）。運営の画面の「カードを置く」へそのまま貼れる。試験 4 本（`tests/noah-shelf-first-cards.test.mjs`）。一覧と、置いてから載るまでの手順は `docs/noah/spec-110-shelf.md` の 18 章。本番へは、まだ置いていない。

- Noah の取り込みと握手を手元で計算し、本番へ結果だけを入れる道を作った（Opus / Noelle。本人の問い「上手くローカルで計算できないの？」。[PR #359](https://github.com/k999ln/rock/pull/359)）。`scripts/noah-local-patrol.mjs`（本番と同じコードと migration の表を手元の SQLite で動かし、台帳を読み、握手し、一覧に載せる系列だけを書き出す）、`lib/noah-intake-import.ts`・`POST /api/noah/intake/import`（審査者だけ。手元の L2 は 1 に落とし、本番の L2・取り下げ・隠した印は残し、載せるかは本番の決まりで計算し直す）、運営の画面の「取り込みの結果を入れる」。本番の巡回（`NOAH_PATROL_ENABLED`）と有料の枠を開けなくても、一覧が使える。試験 4 本（`tests/noah-intake-import.test.mjs`）。手順は `docs/noah/spec-97-launch-ops.md` の 12 章。

- Noahのログインで選んだ仕事・道具を保持し、依頼受付から進捗/成果へ直結。登録Agentは同じ仕事の状態だけを表示中と本人確認から戻った時に再確認し、背景/完了時は停止する（[PR #358](https://github.com/k999ln/rock/pull/358)）。

- Noah独立版154を本人承認後に avoado.si/noah へ公開。追加DB 10本・20表と一覧/依頼受付を反映し、主要画面とAPIの9項目を確認。接続可能一覧0件のため本番通し受入は未完了。本人指示により共通アカウントの最小パスワードを8文字へ変更し、保存版155で公開。全体verify 4,753成功・4skip（[PR #358](https://github.com/k999ln/rock/pull/358)）。

- NoahをOS運用に依存しないサービスへ変更。`/noah`配下のOSランタイムを停止し、専用ログイン・スマホ向けAgent一覧・依頼/成果の主画面と読込失敗時の再試行を実装（[PR #358](https://github.com/k999ln/rock/pull/358)）。旧Mac導線は専用パスに保持。最新mainの棚・試行・評価・接続上限も取り込み済み。独立版をSites保存版154として保存（未配備、source 6b69d009）。全体verify成功（4,745成功/4skip）、最新main統合後と公開用sourceのNoah 737件も成功。本番migration 0044〜0053・配備は未実施。

- Noah の公開先 `https://avoado.si/noah` に向け、公開originの正規化・ローカル設定拒否・画面とAPIの読み取り確認を追加（[PR #358](https://github.com/k999ln/rock/pull/358)、task97）。本番は旧版で新しい画面/APIが404、接続表なし。公開用のSites保存版152を作成し（未配備）、migration 0044〜0049の適用と配備は本人確認待ち。認証付きAgentの接続は継続実装。

- NoahのMacで実行した仕事を個別URLから開いて停止・成果保存できるようにした。配布Runnerで接続・実行・ファイル照合・停止・切断を確認（[PR #366](https://github.com/k999ln/rock/pull/366)）。

- Noahの限定共有・送信履歴・利用状況を登録Agentの画面から開けるようにし、外部Agentの利用報告を所有者確認付きで既存APIに統合（[PR #362](https://github.com/k999ln/rock/pull/362)、task 73）。

- Noah のつなげる数を、料金ごとのカードの数にした（task 113。Opus / Noelle。本人指示「続き最後までやって」。[PR #357](https://github.com/k999ln/rock/pull/357)、#355 の上の積み上げ）。表 `noah_package_connections`（migration 0053）、`lib/noah-plan.ts`、`lib/noah-connect.ts` のつなぐ前の上限（無料 6・有料 50。数えるのはカードで、同じカードの中の 2 本目は増やさない。7 枚目は 409「無料でつなげるのは 6 個までです。使っていないものを切ると、空きができます。」。もうつないである物は切らない）、`/noah/ready` の見出し「6 個のうち 4 個」。**どの利用権を有料と見るかは本人が決めるまで置いていない（`NOAH_PLAN_SOURCE` は null）ので、切り替え `NOAH_PLAN_LIMITS` を開けても、今は全員 50 のまま。** 試験 5 本（`tests/noah-plan-limits.test.mjs`）。変えた所は `docs/noah/spec-110-shelf.md` の 17 章。本番の migration・配備・切り替えは、していない。

- Noah の棚の実績の並びと見せた記録（task 111）を実装した（Opus / Noelle。本人指示「続き最後までやって」。[PR #355](https://github.com/k999ln/rock/pull/355)、#354 の上の積み上げ）。表 `noah_package_evidence`・`noah_shelf_daily`・`noah_shelf_seen`（migration 0052）。学習なしの並び（4 つの率の控えめな見積りの積・5 人未満は使わない・5 枚に 1 枚の試し・同じ領域を 3 枚続けない。`NOAH_SHELF_RANK` が開いている時だけ）、実績の数え直し（直近 90 日・1 日 1 回・巡回の合図の中）、カードの数（成果が返った割合・また使った人・最初の成果まで）、見せた記録（全員の数と、履歴に同意した本人の分だけ。`NOAH_SHELF_SEEN`）、「表示しない」、履歴を消すと見た記録も消える、タイムライン（`/noah`）に「Noah の棚」のカードを流す。試験 7 本（`tests/noah-shelf-rank.test.mjs` 5・タイムライン 2）。変えた所は `docs/noah/spec-110-shelf.md` の 16 章（本人の関心の点はまだ渡さない）。本番の migration・配備・切り替えは、していない。

- Noah の 300 人の試行（task 114）を実装した（Opus / Noelle。本人指示「続き最後までやって」。[PR #354](https://github.com/k999ln/rock/pull/354)、#353 の上の積み上げ）。表 `noah_trial_channels`・`noah_trial_entries`・`noah_trial_reports`（migration 0051）、`lib/noah-trial.ts`・`GET`/`POST /api/noah/trial`、`?via=<札>` の入口（サインインまで tab に持ち、1 回だけ送る）、カードの詳細の下の本人の報告（任意。4 つの数だけ）、`/noah/review` の「試行」の節（段ごとの 4 つの数と割合・足りない条件・経路ごと・カードごとの合計。5 人未満は出さない。札を足す・閉じる）。金額は約束せず、5 人以上の測った合計だけを出す。試験 7 本（`tests/noah-trial.test.mjs`）。変えた所は `docs/noah/trial-300.md` の 10 章。本番の migration・配備・切り替え（`NOAH_TRIAL_OPEN`）と、投稿・動画・人への連絡は、していない。

- Noah の棚とカード（task 110）を実装した（Opus / Noelle。本人指示「続き最後までやって」。[PR #353](https://github.com/k999ln/rock/pull/353)、#343 の上の積み上げ）。表 `noah_packages`・`noah_package_steps`（migration 0050。DDL 案から字を変えずに移した）、`lib/noah-shelf.ts`（型契約を関数ごと移した）・`lib/noah-shelf-store.ts`・`GET`/`POST /api/noah/shelf`、`/noah/ready` の一番上の棚（「稼ぐ・仕事を省く」「教育」「暮らし」。探している間は出さない）、`/noah/review` の「棚」の節。載るのは、審査者が自分で動かして成果を確かめた、今動く相手のサーバーの道具のカードだけ（読むたびに今の事実で判定。相手が止まる・道具が変わると、次の握手の後に外れ、理由が運営の画面に出る）。巡回の合図の中で 10 分に 1 回まで見直し、載せたカードの系列の握手を 24 時間以内へ早める。カードから開いた詳細は、その道具を最初から選ぶ。試験 28 本（`tests/noah-shelf.test.mjs` 17・`tests/noah-shelf-store.test.mjs` 11）。仕様から変えた所は `docs/noah/spec-110-shelf.md` の 15 章。**最初の 12 枚の案はローンチの範囲の外なので、棚はまだ空。** 本番の migration・配備・切り替え（`NOAH_SHELF_PUBLIC`）は、していない。

- スマホでつなぐ Agent（台帳の Agent）の一覧のカードと詳細に、利用人数（「n 人が利用」。接続して頼み、成果が出た人を 1 人 1 回）を出した（Opus / Noelle。本人の回答「スマホの Agent に利用人数を出す」。[PR #356](https://github.com/k999ln/rock/pull/356)、task74）。Codex の利用人数（Mac の Agent）とは別の集まりなので混ぜない。migration なし、D1 への往復は一覧で増やさない。

- Noah の「実行中」と「成果データ」に、スマホから接続した Agent へ頼んだ仕事と成果を出した（Opus / Noelle。本人の回答「#349 にしか無い所は、後から上に小さく足す」。[PR #352](https://github.com/k999ln/rock/pull/352)、task87）。`GET /api/noah/ask` の行に Agent を添え、`components/noah-work-list.tsx` を Agent をまたげる形にし、頁から Codex の画面へ渡す。成果データの書き出し・運営への提供には、まだ載せていない（本人が決める）。

- Noah MVP L1〜L9 の PR を、今の main と合わせて 1 本にまとめた（Opus / Noelle。本人の回答「Claude の L4〜L9 を残す」「緑になったらマージして」。[PR #350](https://github.com/k999ln/rock/pull/350)）。README・CHANGELOG・task 一覧の衝突を、両側を残して解いた（README は main の作り直した構成を土台に、積み上げの 14 段落を字を変えずに写し、食い違う 4 か所だけ直した）。取り下げ・報告の窓口（D8）を、本人の決めた smash@avoado.si にして、`/noah/help#bot` の節と、一覧・詳細からの道を出した（`lib/noah-bot-notice.ts`）。本番の migration・配備・切り替えは、していない。

- READMEで差し替え済みのmiiの帰宅画像とNoahの検索GIFを `docs/assets/readme/` から削除（[PR #348](https://github.com/k999ln/rock/pull/348)、task 99）。

- Noah MVP L9（受入）を実装した（Fable / Noelle。本人指示「そのまま開発して実装して」。[PR #347](https://github.com/k999ln/rock/pull/347)、task90。L8 の #346 の上の積み上げ）。スマホだけの一周の自動試験 `tests/noah-phone-loop.test.mjs`（2 本。画面が呼ぶのと同じ入口と、署名の付いた巡回の合図だけを呼ぶ: 取り込む → 見つける → 計画 → つなぐ → 道具 3 つ → 頼む（押すだけ・入力あり・確かめ）→ 同時 → 動いた → 受け取る → 切る。頼んだ後、読み直しを呼ばずに成果が Work に入る。利用者の操作から始めた握手 8 回・相手が受けた握手 9 回・道具の呼び出し 5 回。本人の端末の表は、読みも書きもしない。相手が受けた要求に、本人の ID は無い。切り替えを閉じると、一覧 404・接続と依頼 503）。画面の決まりを、一周の 9 つの段で見る試験（`tests/noah-ready-ui.test.mjs` に 1 本: 画面を覆う部品が無い・提供者の文は字のまま・画面に出さない言葉が無い・台帳との関係を書いていない・画面が裏の間と、終わった後は、読み直さない）。**実機の確かめの表（`docs/noah/spec-90-phone-only-loop.md` の 5 章）を、手元の開発サーバーと幅 390 の Chromium で通して、通らない所を 1 つ見つけて直した:** 「切る」と、Agent の詳細の「仕事」が一覧ごと消え、「切っても、受け取った成果は残ります。」と書いてある成果を、その画面から読めなかった。仕事の一覧を、接続ではなく、その Agent で読むようにした（`GET /api/noah/ask?agent=<系列の ID>`。切った接続の分も含めて、新しい 50 件。D1 への往復は 1。`lib/noah-ask.ts`・`components/noah-work-list.tsx`・`components/noah-ready-detail.tsx`。試験 1 本と、受入の script `scripts/check-noah-ask.mjs` に確かめを足した）。手元の結果は `spec-90` の 9.4（1〜7・10〜12 は通った。5 は「やめる」まで。8・9・13 は手元では行えない）。**本番と、本物のスマホでは、確かめていない（配備・migration の適用・切り替えは、本人の許可の後）。**

- Noah MVP L8（出すための運用）を実装した（Fable / Noelle。本人指示「そのまま開発して実装して」。[PR #346](https://github.com/k999ln/rock/pull/346)、task97。L7 の #345 の上の積み上げ）。運営の画面（`/noah/review` の「取り込み」の節）に「見張る数」を足した（`lib/noah-launch-status.ts`。`GET /api/noah/intake?state=1` の `launch`）: 切り替えの状態、台帳の巡回（この 2 時間、成功も読み取りの開始も無ければ「止まっています」）、まだ握手していない数、握手の結果、同じ接続先へ 1 時間に 2 回以上握手した数、混んでいる接続先、直近 24 時間と 7 日の接続・握手の時間・依頼・つないだ人・成果が出た人・頼んだ画面の幅、戻ってきた人、失敗の多い接続先。16 文を 1 回の batch で数え、5 分の間は同じ値を返す。出すのは数だけ（本人の ID・依頼の中身は無い。接続先の名前は、依頼が 5 件以上あり、失敗か結果不明がある物だけ）。画面は、期間ごとの数を、表でなく 1 行ずつの文で出す（スマホの幅で、はみ出さない）。使い方の頁 `/noah/help` に、外の道具・Agent を提供している方への説明の節 `#bot` を足した（文は `lib/noah-bot-notice.ts`。数は、作りの数と同じである事を試験が見る）。**取り下げ・報告の窓口の宛先（D8）が未定のため、節は `hidden` で置き、一覧と詳細の「報告・取り下げの申し出」の道も、まだ出さない**（宛先を入れる所は `NOAH_REPORT_CONTACT` の 1 行）。巡回を起こす専用の Worker の手順書（`services/noah-patrol-wake/README.md`: 鍵・配備・動いているかの見方・止め方・鍵の替え方）。その Worker は、鍵を置く前に配備した時も、何も送らずに、設定が違うと分かる文で失敗する。試験 18 本を足した（`tests/noah-launch-ops.test.mjs` 17: 切り替え 4 群・合図と専用の Worker・窓口の文・上限の上書き・見張る数（手で数えた値と同じ）・戻し方（一覧 404・接続と依頼 503・進んでいる依頼は最後まで・1 つの接続先だけを止める）・合図の記録・本番へ適用する 4 本の migration の形。`tests/noah-ready-ui.test.mjs` 1）。手元の実物（`npx vinext dev`・手元の D1・実在の台帳から載った系列・幅 390 の Chromium）で、運営の画面の数（まだ握手していない 31,846 が、前からある「載せていない理由」の同じ数と一致）、切り替えを閉じた時の見え方（接続は「今は、新しい接続を受け付けていません。」、一覧は「まだ公開していません。」）、宛先を入れた時の節の見え方を確かめた。専用の Worker は `wrangler deploy --dry-run` を通した（1.84 KiB。配備していない）。**本番への配備・migration の適用・切り替えは、行っていない。**

- Noah MVP L7（見回りを保つ）を実装した（Fable / Noelle。本人指示「そのまま開発して実装して」。[PR #345](https://github.com/k999ln/rock/pull/345)、task88。L6 の #344 の上の積み上げ）。巡回の合図の終わりに、後始末を行う（`lib/noah-sweep.ts`）: 実行の場が持つ時間（30 秒）を過ぎて 5 秒たった `running` の依頼を終え、60 秒たった `queued` の依頼を「失敗」に、つなぐ途中のまま 30 秒たった接続を切る。それぞれ 50 件まで・10 秒まで。相手へは、何も送らない。道具を呼ぶ直前に、依頼へ「相手へ送る」の印（`tool_calls=1`）を付けるようにし、落ちた依頼を、印があれば「結果不明」、無ければ「失敗（相手のサーバーへは、送っていません。もう一度頼んでください）」に分ける（取り直して呼び直さない）。本人の「止める」は、実行の場が無くなった依頼を、その場で止める。画面は、「止めています…」が 45 秒より長く続いた依頼に「止める」をもう一度出し、後始末が切った接続には、理由と「接続」を出す。つなぐ途中の接続だけを持つ索引を足す migration 0049（`drizzle/`・`drizzle-main/`・型契約 `docs/contracts/noah-v1.sql`。本番 D1 へは適用していない）。運営の画面に「つながると確かめた数」（動いた・握手まで・本人の Mac で動かす物）。試験 11 本を足した（`tests/noah-patrol.test.mjs` 10・`tests/noah-intake-review.test.mjs` 1）。手元の D1（Miniflare）での受入 `scripts/check-noah-patrol.mjs`: 握手が通った 50 件のうち、止めた 1 件が、2 回続けて失敗した所で一覧から消え、戻すと戻った。同じ接続先への握手は、106 回の全部で 1 時間以上あいた。手元の実物（開発サーバーの実行の場を、途中で止めた）で、落ちた依頼と、つなぐ途中で止まった接続が、合図 1 回で片付く事を確かめた。L5 で接続を断った相手は、名乗りの違いによる物ではなかった（どちらの名乗りでも、握手が通った）。実行の D1 への往復は 15〜16 → 14〜15。自動の見本（`probeL2`）は作っていない。配備・切り替えはしていない。記録は `docs/noah/spec-88-mass-probe.md` の 9.5・9.11。

- Noah MVP L6（入力欄で頼む）を実装した（Fable / Noelle。本人指示「そのまま開発して実装して」。[PR #344](https://github.com/k999ln/rock/pull/344)、task87。L5 の #342 の上の積み上げ）。依頼の表 `noah_asks` を足す migration 0048（`drizzle/`・`drizzle-main/`。本番 D1 へは適用していない）。つないだ相手の道具を、入力欄から 1 回呼ぶ `POST /api/noah/ask`（202 を返した後に続ける。握手 8 秒・呼び出し 20 秒。失敗しても呼び直さない）、読む `GET /api/noah/ask`・`/api/noah/ask/[id]`、止める `POST /api/noah/ask/[id]`（`lib/noah-ask.ts`・`lib/noah-ask-store.ts`・`lib/noah-remote-work.ts`）。成果の正本は Work（`noah-agent-remote`。確認待ちのまま・費用 0）で、Work と依頼の行は 1 回の書き込みで一緒に入れ、一緒に終える。本人が入力欄を開いた時と定義が同じ道具だけを呼ぶ。読み取りだけと宣言されていない道具は、最初の 1 回、画面で確かめてから。入力欄に無い項目は渡さない。止めた後に届いた成果は採らない。接続を切ると、終わっていない依頼を止める。成功した依頼で、その系列が「動いた」になる。画面は、詳細の中の、道具を選ぶ・入力欄・確かめ・仕事の一覧と成果（`components/noah-ask.tsx`・`noah-work-list.tsx`）。試験 20 本（`tests/noah-ask.test.mjs` 13・`tests/noah-ask-ui.test.mjs` 7）。手元の D1（Miniflare）での受入 `scripts/check-noah-ask.mjs`（合成の相手 17・依頼 63 件。依頼と Work は 1 対 1。止める・切る・上限を D1 の上で通した。D1 への往復は、受け付け 6・実行 15〜16）。手元の実物（幅 390 のブラウザ・手元の D1・実在の相手）で、押すだけの道具と、入力のある道具を頼んで成果が出て（受け付けてから 0.9〜1.1 秒）、頼んだ直後に画面を閉じても Work に成果が残った。**読み取りだけと宣言されていない実在の道具は、呼んでいない**（見つかった 1 個は、相手の事業者へ問い合わせを送る道具だった。送る手前の確かめの画面までを見た）。成果を「成果データ」「実行中」に出す所と、1 文で頼む機能は、まだ。配備・切り替えはしていない。記録は `docs/noah/spec-87-tool-agent.md` の 11.8。

- Noah MVP L5（つなぐ）の画面を実装し、L5 の完了の定義を手元で通した（Fable / Noelle。本人指示「そのまま開発して実装して」。[PR #342](https://github.com/k999ln/rock/pull/342)、task74・96）。`/noah/ready`（すぐ使える Agent の一覧）と `/noah/ready/agent`（詳細）を足した（`components/noah-ready.tsx`・`noah-ready-detail.tsx`・`noah-card.tsx`・`noah-connect-button.tsx`・`noah-ask.tsx`、`lib/noah-ready-view.ts`）。カードの「接続」を 1 回押すと「頼む」に変わる。詳細は、送り先（入力が送られる接続先）を接続の前に出し、つないだ後は、道具の一覧と「切る」。未サインインの人が押した時は、サインインから戻った画面が、同じ操作 ID で、押し直さずに続ける。入口は、「Agentを探す」の一番上に 1 つ（`components/noah-ready-entry.tsx`。見せてよい時＝切り替えが開いている・審査者にだけ出る。menu と外枠の file は変えていない）。出す場所（別の画面と、探す画面の入口）と、つなぐ時のサインインは、本人の返事を待ちながら、既定で作った（変える時に直す所は、仕様書 11.5）。Codex の #337 の続き（menu が 4 つに・説明を減らす）を取り込み、画面の文も短くした。試験 13 本（`tests/noah-ready-ui.test.mjs`。L5 の合計 45 本）。手元の実物（幅 390 のブラウザ・手元の D1・実在の台帳から載った 39 件）で、実在の系列 5 つの「接続」を 1 回ずつ押し、4 つが 1 回で「頼む」になった（残りの 1 つは、相手が断り、画面は理由と「もう一度」を出した。送ったのは握手だけ。道具は呼んでいない）。未サインインからの続きは、試験の台だけで確かめた。本番への適用・配備・切り替えはしていない。記録は `docs/noah/spec-74-one-click-connect.md` の 11.9。

- Noah MVP L5（つなぐ）の、画面の前までを実装した（Fable / Noelle。本人指示「そのまま開発して実装して」。[PR #342](https://github.com/k999ln/rock/pull/342)、task74・96。握手の L4（#335）と、成果データ（#334）・Noah の画面（#337）を合わせた枝の上の積み上げ）。接続の表 `noah_connections` を足す migration 0047（`drizzle/`・`drizzle-main/`。本番 D1 へは適用していない）。計画を読む `GET /api/noah/connect-plan`、1 回の要求で握手まで終えてつなぐ `POST /api/noah/connect`、やり直す・切る `POST /api/noah/connect/[id]`、つないだ相手の道具の一覧 `GET /api/noah/connect/[id]/tools`（`lib/noah-connect.ts`・`lib/noah-connect-source.ts`・`lib/noah-connect-plan-api.ts`・`lib/noah-user-handshake.ts`）。つなげるのは、一覧に載せている系列だけ。送るのは握手だけで、道具は呼ばない。同じ操作の再送は握手をやり直さない。つなぐ前の上限（切っていない接続 50・60 秒に 10・24 時間に 100）と、接続先の枠（全員合わせて 60 秒に 60 回）を越えた時は、相手へ送らない。相手が 401・402 を返したら、その場で一覧から外す。429 は、相手が言った時刻まで待つ。同意した時から接続先が変わった接続は、黙って新しい相手へ送らず、切ってつなぎ直してもらう。見回りは、つないでいる人が居る系列を 24 時間ごとに確かめる。試験 32 本（`tests/noah-connect.test.mjs`・`tests/noah-connect-plan-api.test.mjs`）、手元の D1 での受入（`scripts/check-noah-connect.mjs`。合成 14 件。実在の接続先 6 件のうち載った 3 件は、3 件とも 1 回でつながり、道具の一覧が開いた）。画面とその場のサインインは、置く場所とサインインの扱いを本人に確かめてから作る。配備・切り替えはしていない。記録は `docs/noah/spec-74-one-click-connect.md` の 11.8。

- Noahに「実行中」タブを追加し、依頼入力・接続・実際の処理状態・成果・停止を一画面へ集約し、旧管理画面を転送に変更。接続手順と選択Agentの復帰を整理し、取得失敗の空表示を修正。実コンテナの隔離・実行・保存・停止を再実行可能な検証へ追加。全体verify成功（4,531成功・4 skip）（[PR #337](https://github.com/k999ln/rock/pull/337)、task100）。

- Noahの継続改善パッケージを smash@avoado.si へのメール受付に変更。Web申込フォーム・履歴・運営一覧を撤去し、旧受付APIは保存/開示を停止。既存記録とmigration履歴を保持（[PR #337](https://github.com/k999ln/rock/pull/337)、task100）。

- Noahの個人の感想を中心にしたタイムライン、利用人数・王冠1人1票・コメント/返信を追加。開発者向け継続改善パッケージと個別見積もりの保存/閲覧を実装。関連40試験・全体verify成功（4,524成功・4 skip）。価格・課金・作業自動実行は未設定、本番変更なし（[PR #337](https://github.com/k999ln/rock/pull/337)、task100）。

- Noah MVP L4（握手までの接続試験）を実装した（Fable / Noelle。本人指示「そのまま開発して実装して」。[PR #335](https://github.com/k999ln/rock/pull/335)、task86。L3 の点検の修正 #339 の上の積み上げ）。相手のサーバーの口（握手・道具の一覧・呼び出し・接続先の検査）と入力欄の関数を、型契約から `lib/noah-mouth-mcp-remote.ts`・`lib/noah-form.ts` へ移した。巡回の合図のたびに、鍵の要らない候補へ握手し（1 回に 8 件・同時に 4 件・同じ接続先へは 1 時間に 1 回・別の接続先への転送には従わない・道具は呼ばない）、結果を握手の表へ書いて、系列へ写す（`lib/noah-probe.ts`・`lib/noah-intake-probe.ts`）。応答しないのが 2 回続いたら一覧から外し、30 日で隠し、握手が通ると戻す。量産の系列・取り下げた系列は握手しない。試験 37 件を足した（取り込み・握手・入力欄で 76 件）。実在の接続先 100 件の受入: 通った 51・401 が 35・応答しない 11・形が合わない 2・つなげない 1（通った物の 98% に、入力欄で使える道具）。手元の D1 の受入 script は `scripts/check-noah-probe.mjs`。本番 migration・配備・切り替えなし。出す前に確かめる事が 1 つ残る（本番の Worker から、内部向けのアドレスへ届かない事。86 の 10.3）。

- Noahに会社の正式花形ロゴと白・チャコール・紫の配色を適用。スマホ下部5項目を1メニューへ統合し、既定の全件表示からAgent絞り込み/解除に変更。ニュース・コミュニティー・機能一覧の導線を廃止。390px/1360pxの表示・操作と全体verify成功（4,506成功・4 skip）を確認（[PR #337](https://github.com/k999ln/rock/pull/337)、task100）。

- Noah の「棚とパッケージ」と「300 人への出し方」を、設計・参照実装・試験・task まで置いた（Fable / Noelle。本人の決定 11-19〜21「最初はパッケージ化」「1 つの仕事を最後までやる組合せ」「今動かせるもの」「どっちもお願い」「全部あなたに任せるから最後までやって」。[PR #343](https://github.com/k999ln/rock/pull/343)、task 110〜114）。① [docs/noah/spec-110-shelf.md](docs/noah/spec-110-shelf.md): 入口の棚（稼ぐ・仕事を省く／教育／暮らし）、カード `noah-package/1`（1 枚 ＝ 1 つの仕事を最後までやる組合せ）、載せる条件（運営が動かして確かめた、今動かせる物だけ。理由 8 つ）、**学習を使わない並び**（つながる率 × 成果が返る率 × 検収に通る率 × また使う率。5 人未満の実績は使わない。5 枚に 1 枚は新しいカードを試す。同じ領域を 3 枚続けない）、見せた記録、札、つなげる数（無料 6 枚・有料 50 枚）、健康の助言の条件、学習を足す条件。② [docs/noah/trial-300.md](docs/noah/trial-300.md): 30 → 100 → 300 の段と次へ進む条件、出し方の決まり（広告の単位はカード 1 枚。金額を約束しない）、稼げる額の式と測り方、守る決まり、先に要る物。③ docs/contracts/noah-shelf-v1.ts・noah-shelf-v1.sql・noah-shelf-queries-v1.sql（新しい表 9 個・問い合わせ 15 文）。④ 検証キットに noah-shelf.test.mjs（17 群）と validate-noah-shelf-v1.py（6 群）。全体で試験 78/78、DDL 10/10 と 6/6。⑤ 最初のカード案 12 枚（[docs/services/noah-shelf.md](docs/services/noah-shelf.md)。全部が下書きで、**動かした結果はまだ無い**。工程の先は今の main の 13 件と Noah の中の道具を指し、試験が照らす）。⑥ codex/tasks 110〜114。⑦ 決定を 07 に 6 行、00-overview の 0 章・04・noah-design の 8・9・10・12.5 章・mvp-launch の 13 章に反映。実装（`lib/`・画面・migration）と、カードを動かして確かめる事は、まだ。本番の migration・切り替え・投稿は行っていない。

- Noahのスマホでの配布元確認とMacの接続準備をHiggsfieldで縦型CMに編集し、READMEとサロン向け投稿文から案内（[PR #341](https://github.com/k999ln/rock/pull/341)、task 99）。

- READMEにmiiのデザイン映像とNoahの公開画面を使った操作デモを掲載し、オンラインサロン向けの18秒動画と投稿文を追加（[PR #340](https://github.com/k999ln/rock/pull/340)、task 99）。

## 2026-11-20

- Noah MVP L3 の点検で見つけた所を直した（Fable / Noelle。本人指示「そのまま開発して実装して」。[PR #339](https://github.com/k999ln/rock/pull/339)、task85。#332 の上の積み上げ）。握手済みの候補の記録が、版や説明だけ更新されても、握手の記録と一覧を保つ（消すのは、接続先に関わる項目が変わった時だけ）。形の違う記録は 1 件ずつ読み飛ばす（1 頁で 10 件を越えたら止める）。台帳を読めなかった合図は、500 と件数の 1 行。名寄せは、隠した系列を 1 回だけ書き、候補が戻った系列を戻す。取り下げは、持っている有効な候補の 9 割以上が見えた時だけ。続けて 6 回の失敗で、同じ印から読み直す。直す前の実装で落ちる試験 11 件を足し、設計書（85 の 5.1・11.8、88、97、名寄せの SQL）も直した。本番 migration・配備・切り替えなし。

- Noahを白地・紫のX型3カラムタイムラインとスマホ下部ナビへ変更し、外部Agentの必要項目入力・同意・登録Agent実行・状態照会を追加。全体verify成功（4,503成功・4 skip）。実登録先は未接続、本番変更なし（[PR #337](https://github.com/k999ln/rock/pull/337)、task100）。

- NoahのWeb保存済みAgent成果を `/noah/data` で検索・出力し、本人が選択・同意した成果を運営へ提供・撤回できるように実装。元Work削除後の撤回と通信断時の再送を保持。全体verifyと最終21群成功。本番migration・配備・切り替えなし（[PR #334](https://github.com/k999ln/rock/pull/334)、task99）。

- Noah MVP L3の公式台帳取り込み・再開可能な巡回・一覧API・運営画面とローカルD1受入コマンドを実装。全体verify、製品23群、実台帳68,964件＋差分1頁・合成65,000件のローカルD1受入が成功。本番migration・配備・切り替えなし（[PR #332](https://github.com/k999ln/rock/pull/332)、task85）。

- Noah MVP L2の接続要件・計画・状態遷移を `lib/noah-connect-requirements.ts`・`lib/noah-connect-plan.ts` へ移設し、設計側を再exportへ集約。製品9群と全体verify成功。API・画面はL5で接続（[PR #330](https://github.com/k999ln/rock/pull/330)、task96）。

- READMEにmii公式の筐体全景とセンサー部の接写を掲載し、Proの紹介・画像・表の記載を外した（[PR #338](https://github.com/k999ln/rock/pull/338)、task 99）。

- ルートREADMEをmii公式サイトに合わせ、帰宅のビジュアルと5本の短編からEve・Noahの実画面、接続構成、実機の検証状況へ進む構成に更新（[PR #336](https://github.com/k999ln/rock/pull/336)、task 99）。

- READMEを更新日・ハイライト・縦目次・機能別記事の順に改め、Noahの検索デモ、Eveの実画面、Macの停止手順とスマホ版の入出力例を追加（[PR #333](https://github.com/k999ln/rock/pull/333)、task 99）。

- READMEを機能別のハイライト・目次・実画面・検証手順で整理し、設計の入口でもNoahのスマホ向け公開版とMacのRunner開発を区別（[PR #331](https://github.com/k999ln/rock/pull/331)、task99）。

- 目的と、一番重く見る 3 つを、設計の正本に書いた（Fable / Noelle。本人指示「ここまでを git に更新してあげて」）。① docs/structure/00-overview.md の 0 章: 大きな目的（みんなが Agent を使って、生活がより豊かになる）、最初の目的（教育と身の回りの生活が、少しでも便利に・効率よくなる）、重点 3 つ（どんな Agent にも 1 クリックでつながる／登録が要っても離れさせない／画面をジャックしない）。② docs/noah-design.md の 12 章: 3 つへの設計の対応と足りない所、全部の Agent につながるまでの型ごとの数と順、今の Noah の現状（動かせるのは 13 件・調査カタログ 79,643 件は接続を確かめた物が 0・並びは点数の足し算で予測なし）、最初の目的に合わせて変える所（提案）。③ docs/noah/mvp-launch.md の 13 章: 入口を「教育」「暮らし」の棚にする案。④ docs/structure/07 に本人の言葉 4 行。**設計の文書だけ。実装（lib/・app/）と本番は変えていない。**

- Noah MVP L1の隔離起動引数の検査を `lib/noah-screenless-audit.mjs` と通常verifyへ追加。18構成・15通りの緩和拒否・画面を閉じた後のWork保存を検証し、全体verify成功。実機観測は後続（[PR #329](https://github.com/k999ln/rock/pull/329)、task84）。

- Noah の設計を、別の機械から始められるようにした（Fable / Noelle。本人指示「main に入れて、別の PC が git にアクセスして開発が進めれるようにして」）。docs/noah/README.md に「別の機械で始める時」（clone → `npm ci` → 検証キット → 読む順 → 最初の PR は L1 と L2）を足した。main を別の場所へ取り出して確かめた: `npm ci` の後は試験 61/61・DDL 10/10。`npm ci` が無いと `noah-screenless.test.mjs` だけが読めない（今の起動スクリプトが `fflate` を使う）ので、検証キットの README の「`npm install` は要らない」を直した。

- Noah の検証キットの試験で、鍵らしい作り物の文字列を、試験の中で組み立てる形へ直した（docs/design-validation/noah/noah-connect.test.mjs。Fable / Noelle）。main へ上げた後、SPIDER / secrets が、試験に直に書いていた作り物の 1 行（commit 5b7cde3 と、それを含む merge の 80b3810）を鍵の候補として検出したため。本物の鍵ではない。今のファイルからは消えるが、履歴には残るので、検査は、例外（policy と control commit の更新。owner review）が入るまで赤のまま。**この変更では、`.github/spider/` と workflow を触っていない。履歴も書き換えていない。** 検証キットは試験 61/61。PR #328。

- miiの商品案内を4本のTower＋別体Hubに統一し、商品サイトの画像11点を原本から生成。追加機能の表示名、重複索引、未使用の旧画面・CSSを整理（[PR #327](https://github.com/k999ln/rock/pull/327)、task98）。

- Noah の「ローンチの最小限（MVP）」の線を引き、線の内側を実装できる所まで詰めた（Fable / Noelle。本人指示「ローンチするのに最小限って意味の mvp」）。① docs/noah/mvp-launch.md: 出す物（スマホだけで、相手のサーバーで動く Agent を、選ぶ・接続・入力欄から頼む・受け取る・切る）、入れる物と後にする物、作る順 L1〜L9、出す前に確かめる事 G1〜G7、本人が決める事 13 個（既定つき）、危ない所、数える物。② 各実装仕様書（84・85・96・86・87・74・88）の最後に「ローンチの範囲」の章、新しい仕様書 2 本（90 手元だけの一周、97 出すための運用）、task 97。③ 参照実装を足した: 入力欄で頼む（docs/contracts/noah-form-v1.ts。道具を選ぶ画面・入力欄・確かめの記録・結果の文・つなぐ前と頼む前の上限）、切り替え（noah-flags-v1.ts）、一覧・上限・接続先ごとの枠の問い合わせ（noah-listing-v1.sql。1 つの接続先へ、利用者の操作から始める握手は、全員合わせて 60 秒に 60 回まで）、公式台帳の「更新された物だけ」の読み方・一覧に載せる条件・巡回を起こす合図（noah-intake-v1.ts）、別の host への転送に従わない使い方と 410 の扱い（noah-mouth-v1.ts）、表の列と索引（noah-v1.sql）。④ 実データ: 参照実装の握手を、標本の 500 接続先に通した（通った 276）。その道具 3,699 個の 95.5% が入力欄で使える。載る見込みは約 18,000 系列。1 時間あけた 2 回目の握手では、道具 3,563 個の定義は 1 つも変わらず、別の host へ転送する相手は 276 のうち 1。検証キットは試験 61/61、DDL 10/10。**本番の migration・配備・切り替え・契約は行っていない。実装（lib/・app/）も変えていない。**

- Noah の設計の中身を詰めた（Fable / Noelle）。① 作業単位ごとの実装仕様書 8 本（docs/noah/。84・85・96・86・87・74・88・89。今あるコードのどのファイル・関数をどう変えるか、規則の全表、画面と文言、処理の順、試験）。② 動く型契約と参照実装 5 本と DDL 案（docs/contracts/noah-*。接続要件と接続計画、取り込み、口と相手の許可と起動の型紙、道具を持つ担当、画面を取らない検査、新しい表 13 個、名寄せの SQL）。③ 検証キット（docs/design-validation/noah/。公式台帳の実記録と実際の握手の写しを使った試験 41 群、DDL を一時 DB へ流す検証 9 群。`npm run typecheck` エラー 0）。公式台帳の有効な 66,608 件を参照実装に全部通し、今の main の隔離環境の起動引数が検査を通ることを確かめた。実データに通して直した所（取り込みを別の表にする、面を 2 段で決める、配布の中身を Noah が固定する、ほか）を 07 に記録した。task 8 枚を、仕様書を指す形に書き直した。コード（app・lib）は変えていない。

- Noah 全体の設計書を置いた（Fable / Noelle）。主商品 mii・最小構成 Noah・最初は本人の Mac（PR #325 の本人確定方針）に順番を合わせ、行き先（みんなが Agent を自分の専用の端末につないで使う。PC の前に座らない）、具体的なスキーム（お金・つなぐ・動かす・集める・載せる／売る・端末・データ）、進捗報告の 11 項目ごとの設計、要る技術と作り方の表、作る順番、7 つの問い（技術・タイミング・独占・人材・販売・持続性・隠れた真実）への答えを 1 冊にした。実装する Agent がそのまま進められる詳細設計書（機能ごとに UX → フロント → バックエンド → 試験、データ定義、状態遷移、開発の進め方、決定待ちの既定値）を別に置いた。接続・実行・取り込み・市場の背景は別の文書へ分けた。外の台帳を読み取りだけで実測（MCP の公式台帳 66,608 件、鍵なしで応答する host は標本の 54.6%、Hugging Face の「agent」は 0.7% しか動いていない）し、残り 72 件を分類。`docs/noah-design.md`、`docs/noah-detailed-design.md`、`docs/noah-agent-market-design.md`、`docs/noah-agent-census-20261120.md`、`docs/services/`（noah-one-click-connect・noah-own-device・noah-screenless・noah-agent-intake・eve-agent-build・noah-mobile-variant・noah-agent-purchase）、`codex/tasks/73`〜`95`、07 に本人指示と提案、02・04 に 1 か所ずつ。設計まで。コード・migration・契約・公開は変えていない。

- Noah/EveのMac API接続・コード取得・型検査・仕事通信を共通化し、構成/事業/READMEを本人MacのNoah→miiへ同期。本人・招待・審査・停止条件と既存機能を保持し、Git読取り失敗時の子処理回収も修正（[PR #326](https://github.com/k999ln/rock/pull/326)、task73）。

- 本人回答に基づき、主商品mii・最小構成Noah・本人Macの先行受入・SIM/eSIMのOS導入役割を正本へ同期。Codex実行の再送試験を、回数固定の待機から実処理の完了待機へ修正（task72）。

- READMEのNoah案内を現在の動作へ同期（task72）。

- Noah公開登録の未ログイン時停止・無効な再確認、ChatGPTログインへの循環、下書きの公開モード消失を修正。登録/運用/Mac承認を既存accountへ接続し、outbox競合試験の誤った勝者固定も解消。全体verify成功、本番の登録→実行→停止は有効セッション確認待ち（[PR #324](https://github.com/k999ln/rock/pull/324)）。

## 2026-11-19

- 最新のNoah/Eve、仕事計画、mii設計研究、AMC・リセール・全社担当を統合候補へ集約。READMEを現在の利用方法と受入範囲へ整理し、進捗生成を現行project.mdへ移動。探索打切りと競合quorumを修正（[PR #321](https://github.com/k999ln/rock/pull/321)）。

- Noah単体ローンチの登録・独立審査・別利用者実行を開発ブランチへ統合し、認証付きMac Runner・配布ZIP・停止確認を追加。12件の失敗・移行整合性・ファイル読取競合を修正し、全体verifyとローカルAPI/実コンテナの接続→実行→停止を確認。公開はリリース工程、別Mac実機は未確認（[PR #322](https://github.com/k999ln/rock/pull/322)）。

## 2026-11-18

- NoahとEveのヘッダーを共通化し、Eveだけに出るコミュニティータブ・タブ位置のずれを修正。avoado.si版149へ公開し、切替と既存認証の保持を確認（[PR #320](https://github.com/k999ln/rock/pull/320)）。

- 旧Noah/Skyの画面をNoah共通シェルと機能一覧に統合。旧URLの条件保持・誤配信404・AMC循環を修正し、ローカル実験の制限を保持。表示名・配色競合も修正し、avoado.si公開版148を107項目で確認（[PR #320](https://github.com/k999ln/rock/pull/320)）。

- 公開assetの正規URLをWorker経由へ修正し、CIの一時ブラウザーでローカル接続権限と実Tool再確認を明示。v144の公開ヘッダー8ルートと検索→Mac版への移動を実測（[PR #319](https://github.com/k999ln/rock/pull/319)）。
- 統合Noahタイムラインをavoado.siの公開入口に接続。ドメイン直下からNoahを開き、既存の共有URLとMac版への導線を保持（公開v143を実URLで確認、[PR #319](https://github.com/k999ln/rock/pull/319)）。

- Noahをニュース・投稿・コミュニティー・Agentの混合タイムラインへ統一。種別ラベルとMac版への案内を追加（本人指示で未公開、PR未作成）。

- avoado.si/noahに公開カタログ・検索・詳細とMac版への導線を追加。私有データ/本番DBは変更しない（Sites用ソース、本人指示で公開せず準備まで、PR未作成）。

## 2026-11-08

- mii全室空間SIの新規研究を28章・研究profileへ追加。光線反例／帯域／電力と段階予算の再現計算、裸眼・工事なし・共通OSを維持。PR未作成。

2026-11-08 — mii空間SIの裸眼・工事なしの実現範囲、KC-310G等の端子・条件付き費用を27章へ追加。部屋全域・実機・見積未成立を保持。PR未作成。

## 2026-11-03 — mii F3 検定・互換性・分岐給電

[26章](docs/mii/design/26-fire-certification-power.md)に現行検定条項・既設機器対応表・24部品行/20接続/7頁PDF・4社8系列比較を追加。A1289 C1/C2とSC1636による20W評価電源へ改版し、Quectel回答でYECN028AAを除外。共通OS不変、完成品電池・機構・OEM検定・実機・物件は未完了。local branchのみ。

## 2026-11-02 — mii後付け消防ハード F2

[25章](docs/mii/design/25-retrofit-fire-hardware.md)に新規配線工事不要の条件、評価用型番・実端子・5頁配線図sourceを追加。住宅連携試作、施設接続制限、一般ビルOEM・全通信電源HOLDを区別。共通OS不変、local branch・PR未作成。

## 2026-11-02 — miiの火災警報機能

[24章](docs/mii/design/24-fire-alarm.md)と要件・設計台帳へ、住宅・施設両方の代替目標、独立警報、固定部と可搬部、検定／設備／実機gateを追加。共通OS不変、実機・認定は未完了。local branch、PR未作成。

## 2026-11-02 — 可搬mii P3.1 調達条件の再確認

[22章](docs/mii/design/22-integrated-radio.md)のWi-Fi時modem電源断前提をSkylo要件に合わせて撤回し、[23章](docs/mii/design/23-japan-procurement.md)へ日本向け認証・代替kit端子・antenna外形・給電の照合と2社への送信前確認文を追加。共通OS不変、調達/実機は未release。local branchのみ、PR未作成。

## 2026-11-02 — 可搬mii P3

[22章](docs/mii/design/22-integrated-radio.md)にLTE/NTN共用kit・GNSS・3S UPS/指定chargerの条件付き配線と国別RF/電力条件を追加。17 BOM行/18接続/11ネット/6頁図面source。OS共通、R01〜04と実機は未完了。local branchのみ、PR未作成。

## 2026-11-02 — 可搬mii P2

LTE/Wi-Fi/衛星と電池を可搬Coreへ選定し、[21章](docs/mii/design/21-portable-connectivity.md)・型番付きBOM/端子netlist・7頁配線図source・hardware profileを追加。共通OSを維持。実機/RF/回線未受入、local branchのみ、PR未作成。

## 2026-11-02

- mii 18章にM4 Macを使うP0bとPi 5＋GS CameraのP1aを追加。型番付きBOM、9系統の端子間接続、3ページの配線図と組立手順を作成。共通OSを維持、組立/通電/購入は未実施。

- mii設計14〜17章に共通OS・試作BOM/接続/電力・受入票・部品提供相談資料を整備。Hub電力と4 Nodeの集約帯域を訂正。実機/製造未受入、PR未作成。

# CHANGELOG — 内側の人向け更新ログ

このファイルは「何日に何を変えたか」を残す場所です。製品の説明はREADME.md、仕組みの説明はdocs/structure/ にあります。Codexは日常作業でこのファイルを読む必要はありません（読むのは「以前どう変えたか」を調べる時だけ）。

書き方: 新しい日付を上に足す。1件1〜3行。PR番号・main SHA・証拠へのリンクはここに残す。

## 2026-11-18 — Sky の収益ループを一つにまとめる（完全自動化の方針）（Fable / Noelle）

- 本人指示で、送信まで自動を初期値に変更（`policy.submission`）。apply lane の snapshot を受けて decisions を返す `decideLanePass` と `scripts/sky-gig-desk.mjs --lane` を追加。上流（Daisuke134/life-manager）の schema と同じ形。
- lib/sky-gig-offers.ts: 受注型 16 と、好きなこと型 4（お絵描き・エッセイ・業界の情報収集・解析）。lib/sky-device-tiers.ts: 携帯・家の計算機・会社・クラウドの置き場所と、一致した結果だけを作業料にする計算。
- 差分の一覧と統合図は [docs/sky-earn-parity.md](docs/sky-earn-parity.md)。Mr. の同期は codex/tasks/36、lane との接続は 37。検証: tests/sky-earn-loop.test.mjs（7件）ほか関連 33 件。[PR #318](https://github.com/k999ln/rock/pull/318)

## 2026-11-18 — Sky の会社の窓口（ココナラ）（Fable / Noelle）

- lib/sky-gig-desk.ts: 本人が渡した募集の文面を読み、応募する・見送るを決め、額と納品日を出し、提案の下書きを作る。受注後の確認を30秒の問いにして参加者へ配り、多数側の答えを作業料の寄与にする。サイトへの接続・送信はしない。
- 実行例 `node --experimental-strip-types scripts/sky-gig-desk.mjs examples/sky/gig-desk/desk.json`。設計 [docs/sky-work-loop.md §7](docs/sky-work-loop.md)、書式 [docs/services/gig-desk.md](docs/services/gig-desk.md)、決定 07（11-18 の 3 行。うち 2 行は本人確認待ちの提案）。画面と保存は codex/tasks/35。検証: tests/sky-gig-desk.test.mjs（10件）。[PR #318](https://github.com/k999ln/rock/pull/318)

## 2026-11-15 — Sky の工程選択と会社受注の計算（Fable / Noelle）

- lib/sky-recipe-planner.ts: 依頼を Tool 1つではなく工程全体として計画し、検収に通る成果1つあたりの期待総額で順位付け。自動化を作るか・本人に何を残すかも同じ式で決める。未接続（接続は codex/tasks/33）。
- lib/sky-company-order.ts: 会社受注の実行先の判定、見積り確認、作業料＋配当の分配計算、配れる月額の逆算。記帳・送金はしない（保存と画面は codex/tasks/34）。
- 設計 [docs/sky-work-loop.md](docs/sky-work-loop.md)、書式 [docs/services/company-order.md](docs/services/company-order.md)、決定 07（11-15 の 5 行。うち 2 行は本人確認待ちの提案）、04 §5。検証: `node --experimental-strip-types --test tests/sky-recipe-planner.test.mjs tests/sky-company-order.test.mjs`（16件）。[PR #318](https://github.com/k999ln/rock/pull/318)
## 2026-11-04 — Goalから役割・実行・検収・再計画へ

- 既存AMC Goalに営業18役・開発21役の逆算計画と有限ローカル実行を追加。成果物の実在・版、別processの検収、差し戻し・上限・停止・不明時の再送禁止、CEOの証拠付き最終受入を保持。
- 入口は `npm run amc:cycle -- demo`。[運用・復旧](docs/amc-goal-orchestrator.md#goalから逆算するローカル実行と再計画)。新しい常駐serviceや外部送信・課金・公開権限は付与しない。main未統合のローカル候補。
## 2026-11-05 — mii V2 設計研究と第 1 形態（Fable / Noelle、PR #313）

- docs/mii/design/v2-study/: 第 2 形態 6 案（00〜20、research 4 本）と第 1 形態（天井 1 枚・火災警報器兼用）5 設計書（30〜37、research 5 本）、および「まだ考えていなかった所」38〜45（ソフト・設置校正・安全寿命・音・法規・製造・検証・事業）。原価 1,000 台: C ¥13,600 / D ¥48,000 / A ¥131,000 / B $662 / E ¥319,000。認証費: 検定 ¥148,100、PSE ¥950,000、技適 ¥240k×2＋60 GHz ¥450k、UL 217 $31k〜45k。
- codex/tasks/23 を追加（V2 反映、本人承認後）。task 22 に ceiling 筐体を追記。

## 2026-11-02 — avoado.si と GitHub main のソース統合（G04 / WEB04）

- 公開v141のEve / Noah導線・会話・本人性runtimeをmainの権限/承認/成果契約と統合。両方のGit履歴を保持し、通常PRで同一sourceの公開へ進める。
- 公開SQLは [固定ハッシュ](data/avoado-published-migration-lineage.json) のまま。旧main SQLは [保全先](drizzle-legacy/github-main-before-avoado-alignment/README.md) へ分離。検証と未完事項は [進捗](project.md)。

## 2026-11-01 — miiの声・指先入力（PR #311）

- MINI01/M1: 同じ仕事の依頼内容を声/2D指先で選択・確認・CAS保存・再読込。料金fixtureの過去日付を修正。検証・未受入範囲は [記録](data/mii-spatial-input-validation.json)。[PR #311](https://github.com/k999ln/rock/pull/311)へ保存。固定sourceは独立検収済み。HEAD CI・main統合後の同一SHA CIは確認中。

## 2026-11-02 — 構造整理（Fable / Noelle）

- docs/mii/design/00〜13: mii 設計書 V1（Tower 4本＋Hub 別体、本数可変 1→4→8、基準部屋 4.5×4.5m、Node 寸法、Gen1 運動視差投影、同期・電源、ソフト構成、校正、受入条件、BOM 構造、試作計画）。

- mainの旧状態をブランチ `archive/pre-restructure-20261102-main-1daf5c3` に保存（復元用）。
- README.md の前半を内側向けの構造地図に書き直し。後半に旧READMEの製品説明（Mini/OS/Eve/Sky/Pro、写真・設計・コードの場所・開発状況）を全文残した。旧README原本は archive/root-snapshot-20261029/README.md。
- AGENTS.md を100行以内に書き直し。旧AGENTSは archive/root-snapshot-20261029/AGENTS.md。
- project.md / PROJECTS.md を archive/root-snapshot-20261029/ へ移動。
- docs/structure/ に正本の設計入口を新設。codex/tasks/ にCodex向け指示書を新設。
- 旧READMEの先頭にあった日付付き更新メモ（下記）をこのファイルへ移動。
- docs/structure/00〜09: 全体像、mii構造（Spatial Core＋表示層、3筐体）、RockstarOS（一つのOS＋hardware profile、account継続）、eSIM再定義（鍵付き回線・GBを売らない）、Eve→Noa→AMC→Jev とサービス書式、収益と1ヶ月/1年計画、名前の正本、議事録決定表、PDF指摘、リポ地図。
- codex/tasks/00〜40: 20件の指示書（archive・verify短縮・名前統一・drizzle統合・bot整理・Sky lib整理・eSIM 4件・mii 3件・account継続・profile・サービス3枚・Jennifer→AMC）。
- ルート `.ignore` を追加（archive/, docs/evidence/, workspaces/ 等を rg/fd の既定検索から外す。gitには残る）。docs/evidence/README.md を追加。
- scripts/check-product-baseline.mjs, check-sky.mjs, project-status.mjs, workspaces.mjs の project.md / PROJECTS.md 参照を archive パスへ。data/archived-paths.json に移動先を記録。
- 名前: Smith→Noa、Jennifer→AMCへ統合、avocadoMini→mii、Zema→Eve/Work（本文はtask 03/04で順次）。

## 2026-10-29 以前 — 旧README先頭の更新メモ（原文のまま、新しい順）

- Local Agent APIの保存済みAgent設定不一致は、既存の拒否を保ち、estimate/textと同じ `AGENT_SETTINGS_CHANGED` と元のstatusで返します。[応答・復旧契約](docs/rockstaros-complete-design.md#smith-local-agent-settings-rejection)。自動再実行や新しい権限は追加しません。
- 開発の全体窓口はRoot、保存・統合はGitへ集約します。次の新規作業はOS（料金・請求、Wallet、Game、eSIMの既存要件を含む）・Eve・Smith・miiを優先し、既存95unitの残件を保持します。着手済みProは検収・保存・統合まで閉じ、OSに含まれる上記要件を一律後回しにせず、専門ownerと共通契約を再利用します。非金融GameはWallet完成待ちにしません。その他の範囲外の独立拡張は後回しです。[現行運用](docs/workstreams/10-git-ci-operations.md#four-lane-priority-20261028)。
- Skyで追加したモデル・データ・アプリは「Eveで使う準備」から出典を確認し、「依頼を入力欄へ読み込む」で編集して送信できます。Eveの回答は「自分の担当を作る」から選び、役割を編集して確認保存します。取込だけでは送信・保存・実行されません。Tool・権限・費用はSmithと既存の実行確認で別に確かめます。
- Proの保存済み仕事は、WorkJob IDを確認して共通の本人画面へ開く[限定再開入口](docs/rockstaros-complete-design.md#pro-existing-job-resume)を用意しています。形式確認は存在・所有・実行同意の確認ではなく、現在の本人一覧外の古い仕事をexact GETで取得する機能は未実装です。
- 共有service accessの開発・検証は[全11lane portfolio](data/development-portfolio.json)と[Git運用](docs/workstreams/10-git-ci-operations.md#portfolio-delivery-20261028)を入口にします。eSIM/Pixelの回線・本人利用権・OS/client状態は独立し、現在のhost検査を実機/本番の合格へ換算しません。
- PR247でmain統合・同SHA CI確認済みの共通テキスト仕事とEve準備仕事では、応答不明時に同じbrowserで開き直して保存済みの同じ仕事・操作IDを確認できます。未保存原稿や同意は復元しません。未確認中は自動再送せず、Web Locksまたは保存機能が使えない環境では新規操作を止めます。[復旧条件](docs/rockstaros-complete-design.md#eve13-pending-recovery)。実認証browser・実機・公開側の受入は別です。
- Pro商品ページから、avoado.siの[既存私有テキスト仕事](https://avoado.si/zema/compose?tool=mr-citations)へ進む限定入口はPR246でmainへ反映済みです。linkはToolだけを選び、notesや私有archiveは送信しません。利用accountを確認して新しいtextを入力し、計画保存と別の素材保存同意を確認します。応答不明は同じ仕事/操作で照合し、手順間で停止しても保存原稿/成果を保持します。この接続済みsource-link処理のbudget0と、service・回線・他AI使用料は別です。[契約・復旧](docs/rockstaros-complete-design.md#pro-private-work-entry)。公開側の修正配備は未実施です。
- [PR245](https://github.com/k999ln/rock/pull/245)のSmith保存参照修正はmain `9cb9d148`へ統合済みで、同SHA全6CI・4workflowが成功しました。[現在の受入証拠](docs/evidence/development-execution/smith-session-main-current.json)を元capture receiptと分けて保存しています。
- Smithの保存会話では、既存UUIDまたはcatalog ToolのAgent参照を同じid/revisionで再保存し、別の会話やhandoffへ持ち越さない限定修正はPR245でmainへ反映済みです。復元だけで実行は再開せず、期限・本人・現在Agent・実行同意は既存の確認を通します。[保存と復旧の契約](docs/rockstaros-complete-design.md#smith-saved-agent-reference)。
- [PR244](https://github.com/k999ln/rock/pull/244)はmain `9f2bf146`へ統合済みで、同SHA全6CI・4workflowが成功しました。検収済み26ファイルとmainの内容一致、Linux全verifyの結果は[別current記録](docs/evidence/development-execution/esim-webops-main-current.json)に保存しています。公開側への配備は未実施です。
- 旧`https://avoado.si/install/`の互換入口は、固定`/connect`の利用開始案内へつなぎます。最終先へquery/fragmentを渡さず、本人確認・利用権・機種適合・費用の既存手順へ進みます。eSIMの初回開始は現在のsetup/利用権を保存時にも照合し、失効/競合時は起算せず同じworkspaceから再開します。[設計・復旧](docs/rockstaros-complete-design.md#esim-runtime-commit-authority)と[今回の限定候補・Git段階](docs/evidence/development-execution/esim-webops-main-adoption.json)を参照してください。公開側の修正配備は未実施です。
- PR242/243はmain `927ac79a`へ統合済みで、同SHA全6CI・4workflowが成功しています。PR242初回main `e7d458f2`の失敗は保持し、[別のcurrent記録](docs/evidence/development-execution/pr242-243-main-current.json)でforward-fix後の状態を確認できます。
- Proの私有原本archiveでは、保存結果が不明な間は新しいfileへ置き換えず「Read back same archive」で同じ保存IDを確認してください。本人確認中にcancelしても照合先だけを保持し、内容は隠します。再開には同じaccountの確認と別の保存同意が必要です。[復旧契約](docs/rockstaros-complete-design.md#pro-archive-unknown-recovery)。[PR242のmain初回verify失敗](docs/evidence/development-execution/billing-eve-os-game-main-current.json)を保持し、[PR243で修正・main統合・同SHA CI成功した現在の記録](docs/evidence/development-execution/pr242-243-main-current.json)を別に保存しています。
- Eveの見積条件を予算0の準備仕事へ渡す限定機能はPR242/243でmain統合・同SHA CI確認済みです。保存済の資料で見積もり、通貨と比較上限、別の準備同意を確認して「この条件で準備仕事を作成」へ進みます。原文は元の仕事へ保持し、新仕事の資料保存は別の保存同意後に行います。期限切れ時は元の仕事で見積もり直します。これは有料生成の承認や予約ではありません。[契約と復旧](docs/rockstaros-complete-design.md#eve-text-handoff)、[4候補の検収・Git段階](docs/evidence/development-execution/billing-eve-os-game-main-adoption.json)を参照してください。
- [PR225](https://github.com/k999ln/rock/pull/225)のzod修正はmain `f4ed492c`へ統合済みです。HEAD `dcf86f99`の全8CI、main統合SHAの全9CI（CodeQLを含む）が成功し、zod警告2件は解消しました。[最終検収・履歴](docs/evidence/development-execution/zod-security-constraint-review.json)をGit保存しています。root・MiniはZod4.6.7、shadcnは上流Zod4対応版4.22.1です。依存・schema互換性試験は `node --test tests/zod-dependency-security.test.mjs`。実機・追加推論・公開の実施は含みません。
- [PR207](https://github.com/k999ln/rock/pull/207)はmain `0d726717`へ通常統合済みで、同一SHAのCI6件成功を確認しました。公開・配備・616件一括公開は保留です。採用済みの[Wallet process復旧fixture](docs/sky-billing.md#wallet-process-recovery-fixture)は `node --experimental-strip-types --test tests/billing-process-recovery.test.mjs` で実行できます。合成local SQLiteの子processを13点で強制終了し、再接続・再送の一意性を検査します。POSIX限定でWindowsはskip。本番金融の受入ではありません。 [PR208](https://github.com/k999ln/rock/pull/208)はmain `2854d069`へ通常統合済みで、同mergeSHAの全6CIとLinux実verify（2911試験・2909pass・0fail・2skip）が成功しました。原本の記録時pendingと現在のGit受入を分けた[統合証拠](docs/evidence/development-execution/wallet-process-recovery-main-merge.json)を保存しています。
- Proの[私有原本archiveへの入口](docs/rockstaros-complete-design.md#pro-original-archive-entry)を限定候補へ追加。Proの「Move private notes safely」でpreview・別のfile export同意・downloadを行い、「Open private archive on avoado.si」から既存`/account/import/pro`へ進みます。sign in後に同fileを手動で選び直し、保存先accountと別の保存同意を確認します。原文は元browserとfileへ保持し、自動転送・仕事化・native移行は行いません。Chromeのlocal1512/390表示とpreview/cancelを限定確認。認証済server保存・公開先実click・配備は別gateです。Wallet DB復旧test-onlyはPR206/mainb1b0で限定統合済み。[11lane/95unit/履歴42成果の引継ぎ要約](docs/evidence/development-execution/all-lanes-main-handoff-summary.json)を参照してください。
- Walletの[DB復旧fixture](docs/sky-billing.md#wallet-legacy-db-recovery-fixture)をtest-only候補へ追加。`node --experimental-strip-types --test tests/billing-worker.test.mjs tests/earning-bridge.test.mjs tests/wallet-deposit-provenance.test.mjs`で、合成receiptのSQL中断/ack喪失後の同file再open・同key再送・上限照合を確認します。実Worker・料金・鍵・888ルール・default ToC holdは変更していません。実収益/認証端末/Cloudflare並行/本番金融は別受入です。Game host fixtureはPR205でmainへ限定統合済みです。
- Game作者向け[host fixture CLI](docs/game-api-contract-draft.md#game-creator-host-fixture)を限定候補へ追加。`node --experimental-strip-types scripts/game-creator-fixture.mjs --help`から、所有するprivate temp directoryで固定粒子sessionのstart/read/resumeを試せます。既存save形式で再開・同一retryを照合し、不明な保存やlockは自動削除しません。合成ownerのhostサンプルで、任意engine・認証owner保存・fullSDK・金融・実機・公開の受入ではありません。Eve見積onlyはPR204でmainへ限定統合済みです。
- 小型画面の[下部ナビ](docs/rockstaros-complete-design.md#smith-mobile-bottom-navigation)を限定候補へ更新。`npm run dev`のHomeや既存WorkspaceShellで、幅700px以下にSmith・Eve・コミュニティーの3入口を表示します。見つける／自分のSkyはHomeの「その他」メニューから開けます。入力中はナビを隠して入力を保ちます。限定local実UIを確認済みですが、実機keyboard・認証後composer・本番公開等は別受入です。Billing service最終claimはPR202でmainへ限定統合済みです。
- Cloud textの[最終service確認](docs/sky-billing.md#billing-required-service-authority)を限定候補へ追加。既存server設定がrequiredの場合は送信直前にも本人の有効な利用権と期限を確認します。previewは既存試験/legacy経路として区別し、結果不明時は予約を保持して自動再送しません。価格・設定値・schemaは変更していません。最終CI/独立採用検収・実Provider/課金/公開は別gateです。eSIM本文開示はPR201でmainへ限定統合済みです。
- Sky Linuxの[保存本文の読取確認](docs/rockstaros-complete-design.md#esim-owner-response-disclosure)を限定候補へ更新。既存の`/sky/linux`で、本人の保存データ読取と新しい実行許可を区別します。保存後に本文を確認できない場合は再実行せず最新状態を読み戻し、APIは既知commitのackと本文なしを区別して返します。独立保存ACL/期限・本番DB/auth・公開の受入は別です。Mini有限cone探索はPR200でmainへ限定統合済みです。
- Miniの[有限cone-aware探索](docs/rockstaros-avocado-mini-complete-design.md#mini02-cone-aware-search)をhost研究候補へ追加。既存の有限joint solverへinside edgeだけを渡し、found・finite impossible・unknown・unavailableを区別します。[研究APIと実行例](docs/avocado-mini-r5/factory-development/mini-02-cone-aware-search.md)からJSON入力で検査できます。物理出力・低眩しさ・眼安全・全域・停止・製造や公開の受入ではありません。Pro原本archiveはPR199でmainへ限定統合済みです。
- Pro原本archive候補はPR199で継続検証中です。既存の本人確認・保存同意・全bytes/SHA読戻し契約を保ち、test登録のlint互換修正を追加しました。新head CIと独立再検収が完了するまでmain採用は保留です。
- Proの[原本私有archive](docs/rockstaros-complete-design.md#pro-account-original-archive)を限定候補へ追加。`npm run dev`のローカルアプリで`/account/import/pro`を開き、Pro exportを選択してpreview・保存先account確認・別の保存同意を行います。保存後は読戻した全bytes/SHAを確認してdownloadします。既存Eve履歴の認証/暗号化keyring準備が必要です。仕事やモデルは実行しません。実account/browser/native・公開の受入は別です。Eve資料準備はPR198でmainへ限定統合済みです。
- Eveの[資料付き依頼保存](docs/rockstaros-complete-design.md#eve-text-preparation)を限定候補へ追加。`npm run dev`で起動したローカルアプリの`/os/eve/remix`から2つの文章を選ぶか入力し、goalを確認して準備・仕事保存・素材保存への同意・保存処理を進めます。同じ仕事から原文と成果を読み戻して確認します。無料の準備jobで、生成した草稿ではありません。未保存入力はtabを閉じると失われます。公開サイト/実browser/モデル生成の受入は別gateです。
- Billingの[最終send claim](docs/sky-billing.md#billing-final-send-claim)はPR196でmainへ限定統合済み。送信直前にcurrent parent/price/owner/held budgetを同じSQLで確認し、不明時は送信せずholdを保持します。既存料金・888c・台帳を変更しません。共通authority/issuer epoch・本番D1/実課金は未受入です。95台帳のGIT08 metadataはPR195でmain反映済み、本番配備/95whole受入とは区別します。
- [95unit再開台帳](data/development-unit-progress.json)と[handoff](data/development-source-handoff.json)をmain向けに同期。fixed9aの分類を保持し、PR194のeSIM限定採用は別overlayです。95全体の完了は0、Root旧80not_startedは現在の未実装数ではありません。次は実装中のBilling finalclaim、eSIM残gate、Eve02 bounded text。runtime/source/testは変更せず、metadata保存と本番公開は区別します。
- eSIM/Linuxの[保存時authority契約](docs/rockstaros-complete-design.md#esim-runtime-commit-authority)を限定採用候補へ更新。依頼の読取後に利用権/setup/reviewが変われば保存を拒否し、同一依頼の重複予約を防ぎます。本人の既存sessionによる保存データ読取と、新しい実行許可を区別します。汎用attachment・独立保存ACL期限・本番D1/実課金は未受入です。PR193はmain9a617fabへ統合済み、最終検証は同83aのLinux CI成功で、追加host全verify待ちではありません。
- Pixel Linuxの[worker診断・親寿命の候補](docs/rockstaros-complete-design.md#pixel-main-worker-diagnostics)と独立r2済み[Mini有限cone検査](docs/rockstaros-avocado-mini-complete-design.md#mini02-finite-cone-inspection)を別scopeで保存。旧jobの512tokens/180秒wall/170秒CPUを維持し、追加期限/token契約を厳密検証。任意私有診断は成功/停止・権限を変えません。新候補のLinux/実機・背景/P02全体/全OS・Mini実光学は別受入です。
- Pixel Linuxの[限定実機証拠要約](docs/evidence/development-execution/pixel-worker-diagnostics-physical-summary.json)を保存。1jobとPC/Pixel exportの一致を確認した範囲で、PC UI reload・背景実行・P02全体・全OSは未受入です。原文/私的state/鍵/モデル/APKは含めません。
- MINI-02の[有限同時光線割当](docs/avocado-mini-r5/factory-development/mini-02-joint-allocation.md)を採用。排他的poseと共有sourceの仮定内で証人/反例を返し、対象33試験と全verifyに合格したhost研究で、実光学・低眩しさ・全域・実viewer・停止・製造の受入ではありません。
- MINI-02の[固定domain光学study](docs/avocado-mini-r5/factory-development/mini-02-candidate-assessment.md)を採用。板膜なし・少ない表示部・上下全範囲・低眩しさを保持した対象20試験と固定候補全verify成功の有限幾何比較で、実光学・人体・同時viewer・PCB/製造は未受入です。
- Miniの場所条件検証、Pro私有ノートpreview/export、保全dialogのkeyboard/focus、保存済みAgent参照、Game静的導入診断の限定subsetを採用しています。対象69+Pro7と固定候補全verifyに合格。実機・実engine・認証server import・一般公開は別gateです。[設計](docs/rockstaros-complete-design.md#reviewed-client-game-subsets)／[main対応の開発引継ぎ](data/development-source-handoff.json)。
- Billing契約snapshot/月次draft binding、service access eligibility、Wallet署名fixture proposalのpure helperを採用しています。対象113試験と固定候補の全verifyに合格。既存画面/APIへは未接続です。新料金・実課金・残高変更・一般公開は有効にしていません。[設計と未受入gate](docs/rockstaros-complete-design.md#reviewed-service-contracts)／[採用証拠](docs/evidence/development-execution/service-contract-adoption.json)。

## 2026-10-29 以前 — 旧READMEの製品節にあった作業メモ（原文のまま。2026-11-02 に README から移動）

### Mini 節の冒頭メモ

Miniの[カメラ手指入力preview](systems/rock-star-os/targets/avocado-mini/gesture/README.md)は端末内追跡から表示の選択・移動・回転・取消だけを提案します。開始は本人操作とbrowserのcamera許可、停止/非表示/期限でtrackとworkerを閉じます。VIEW_ONLYの開発fixtureで、実空間の校正・実行承認・好み推定や実機精度の受入は別です。 model準備は対応するmacOS/LinuxのUID/O_NOFOLLOW/hardlinkを使い、既存対象を上書きしません。Windows等の未対応環境と旧残骸の手動確認条件は技術READMEを参照してください。

Miniの[開発用message service](systems/rock-star-os/targets/avocado-mini/tethering/MESSAGES.md)をPR238でmainへ限定採用。Broker/APの有限local入口・scheduler/停止・保存済み受信の確認を共通adapterへつなぎます。実製品identity、実modem/回線、Job取込み・実機の受入は別gateです。

日米のsi・メッセージ・小ファイル向け[共通message adapter](systems/rock-star-os/targets/avocado-mini/tethering/MESSAGES.md)を追加。有限分割・認証付き再組立・再送・TTL・共通通信量/料金予約をhostで検証する。実transport/常駐scheduler/Job引渡し・実機は未受入。Mini単体、表示4条件と既存料金gateを維持。 最新main同期の製品4/Pixel fixture2は固定検収hash一致、新host全verify3025件失敗0。[採用段階](docs/evidence/development-execution/mini-08-message-main-adoption.json)でheadCI/mainCIを原機能検収と別追跡。 Miniの共通message adapterはPR229/main a58c6ffaへ限定採用し、head全14CI・main全13CI成功。[現行受入](docs/evidence/development-execution/mini-08-message-main-current.json)。

[内蔵衛星modem・電池・回線候補と実機試験準備](docs/avocado-mini-r5/satellite-hardware-trial-plan.md)で比較条件とP0〜P5の記録項目を確認できます。 初期対象は日本・米国のsi／メッセージ／小ファイル通信に確定し、国別に検証します。実機通信・契約・閉箱携帯は未受入です。

衛星回線をWi-Fi共有する[制御prototype](systems/rock-star-os/targets/avocado-mini/tethering/README.md)を追加しました。`python3 -B systems/rock-star-os/targets/avocado-mini/tethering/demo.py` で、架空回線の接続許可・持ち出し・送受信量・料金上限・再起動復旧を試せます。実衛星/APはまだ接続していません。 host制御は[PR211](https://github.com/k999ln/rock/pull/211)でmain統合・同SHA全12CI成功。Linux制御も[PR212](https://github.com/k999ln/rock/pull/212)でmain `41ee45d7`へ統合し、同SHA全13CIの成功を確認しました。

[AP認証・網側上限adapter](systems/rock-star-os/targets/avocado-mini/tethering/ACCESS.md)を追加。 [PR215](https://github.com/k999ln/rock/pull/215)でmain `52b3d1d9`へ統合し、同SHA製品CI全13件成功。端末固有鍵と網側予約の確認後だけ転送を許可し、応答喪失や停止失敗を未確認として残します。事業者・modem未定の共通protocolで、実無線・実衛星・請求には未接続です。

Linux側の[転送制御と試験手順](systems/rock-star-os/targets/avocado-mini/tethering/LINUX.md)を追加。通常hostのcompiler試験と、使い捨てLinux VM上のroot namespace packet試験を分けて実行できます。Linux packet gate候補では、同一grantのIPv4/IPv6・送受信を共有quotaで強制し、停止・離脱・再起動時に旧許可を閉じる。隔離Linuxの実packet20件とcompiler4件に合格し、独立静的/host検収mustFix0。counterは最終確定とせず予約を保持する。実衛星/AP/Broker認証・Provider請求・電池の受入は別途必要。

### OS 節の冒頭メモ

Shellの[local capability観測](docs/rockstaros-complete-design.md#os02-capability-observation-freshness)は未来時刻・期限切れ・30秒超を未評価へ戻す修復をPR237でmainへ限定採用しました。host試験は `OS02_JAVA_HOME=<既存JDK17> python3 -m unittest tests.test_device_capability_freshness -v`。実機・全OSの受入は別gateです。

既存eSIM service setupの[provision再開fixture](docs/evidence/development-execution/esim-provision-recovery-main-adoption.json)は `node --experimental-strip-types --test tests/rockstar-service-setup.test.mjs` で検証します。file SQLiteの制御中断・明示再接続試験であり、実issuer・本番D1・電断・実課金の受入は別gateです。

### Eve 節の冒頭メモ

開発プレビューでは、Eveの「自分の担当を作る」で名前・目的・入力・期待成果を確認して保存し、続いて必要能力・Tool・PC実行先を選びます。Toolの入出力schemaと必須項目を希望と照らして確認します。Toolが追加の必須入力を求める場合は、担当の必要入力に追加してください。同じ担当でTool・実行先・入力・提供者申告の料金を確認してから仕事を作り、その後、別の実行内容の確認と承認を行うと、対応するToolの結果を同じ仕事に保存できます。料金申告は独立検証済みの見積ではなく、作成時の確認は実行許可ではありません。仕事の確認履歴では、作成時と実行直前の条件の違いを確認できます。旧仕事で記録がない場合は未記録と表示します。仕事の「mii連携のソフト試用」で同じ仕事を確認し、合成テキストを入力して「同じ仕事のTool確認へ渡す」を押すと、上のTool確認画面で引数を確認・承認できます。観測期限は30秒で、失効や停止要求時には古い表示を隠します。保存した仕事は残り、再表示には明示的な読直しが必要です。同じ仕事のソフト試用で「委任予算を読み直す」を押すと、既存A2Aの上限・予約・利用量記録を取得時点として確認できます。MCP料金や請求確定額ではなく、観測失効時は非表示になります。保存された応答はEveの仕事とmiiの両方で読み直せます。仕事からのTool実行は、既存`local-preview:` IDを設定した隔離loopback環境に限定され、通常account/eSIM・実mii・有料実行は未受入です。Tool結果は独立未検証として扱います。[契約と試験範囲](docs/service-design/02-system-contracts.md#eve-smith-miiの同じ仕事)。

miiソフト試用の「追加の必要能力」には、例 `{"executor":["model.inference"],"output":["audio.render"]}` のように能力IDを指定できます。空欄なら追加条件なし。観測宣言が不足または未確認なら入力を渡さず、保存済みの仕事は引き続き読めます。宣言は実行承認や実機の証明ではありません。

作者向けSDK 0.1.5の非推論作例は、配布archiveを展開して能力宣言とToolの接続を試せます。通常のpackはdistをbuildし、旧0.1.3・0.1.4 archiveも維持します。[作例と設定手順](toolkits/sky-tool-sdk/README.md#非推論の追加例)。宣言は実行権限ではなく、公開や課金を開始しません。 合成hostではEve・Smithで作成した仕事をmiiで読み戻し、承認済みの別remote委任の停止・使用量を同じ仕事で検証しています。実機・本番の受入は別です。

既存担当に保存された対象物・希望入出力の設定は、Skyの設定画面で名前や役割を編集しても保持されます。これは実機接続や実行許可ではありません。[互換契約](docs/service-design/02-system-contracts.md#eve-smith-miiの同じ仕事)。

Toolの能力確認では、接続先・Tool・申告版と観測日時・期限を確認できます。接続中の観測が期限切れの場合は「選択した実Toolを再確認」してください。接続先の宣言変更が検出された場合は接続画面で明示的に再接続し、内容を再照合・再承認してください。既存の仕事や結果は残ります。Tool申告は安全性や実行権限を保証しません。[照合契約](docs/service-design/02-system-contracts.md#eve-smith-miiの同じ仕事)。

担当の能力確認では、項目名に加えて「期待する入力型」「期待する成果型」をJSON object（例 `{"text":"string"}`）で入力し、「必要な処理能力ID」をJSON配列、「許容permissionとscope」を `[{"permission":"network","scopes":["origin:example"]}]` のように明示します。「使用する接続と操作」で実Toolを選び、Toolと実行先を選択して宣言を照合・保存します。空欄は未指定、`{}` と `[]` は明示した空条件です。対象が必要なpermissionのscopeが空なら未確認になります。旧担当は新条件を本人が設定するまで未確認です。これは提供者の宣言の照合であり、権限・安全性・料金の保証ではありません。実行には別の確認と承認が必要です。[照合契約](docs/service-design/02-system-contracts.md#eve-smith-miiの同じ仕事)。

Eveの資料付き依頼はPR232でmainへ限定採用した2〜4資料対応です。「資料を追加」「資料Nを外す」で準備し、合計8,000文字以内で保存・復元・見積比較します。2資料の既存保存は互換維持。3・4資料は新版形式で、生成・課金は開始しません。[契約と残gate](docs/rockstaros-complete-design.md#eve-multi-material)。

Eveの[保存資料の料金見積](docs/rockstaros-complete-design.md#eve-saved-source-estimate)を限定候補へ追加。`npm run dev`の`/os/eve/remix`で2〜4資料と依頼を無料準備・保存・読戻し後、「保存した資料で料金を見積もる」から必要なmodel/通貨/比較上限を選び、別の資料利用同意後に「見積のみ確認」を押します。比較上限は未承認で、生成・費用承認・課金は行いません。信頼できる単価がなければ利用不可を表示します。実local UIの保存/復元・503確認は既存2資料の履歴です。採用前の3・4資料検証はhost/API/VMのみでした。その後、実Reactと合成API/RAMによる3・4資料の保存・復元、見積表示/自然失効、owner切替を追加観測し、独立documentary検収しました。[現行証拠](docs/evidence/development-execution/eve-multi-material-main-current.json)。実認証・本番保存・Provider利用の受入は別gateです。数値正常/期限はfixtureと区別し、最新mainのSmith navとの復元・表示切替・入力保持も限定確認しました。実Provider単価・本番認証/保存・本番見積/課金・公開は別gateです。初回CIが指摘したテスト表現1箇所を修正し、製品動作は維持しています。Smith navはPR203でmainへ限定統合済みです。

### Mini 節の開発状況

### 現在の開発状況

処理中も、同じ画面内の「メインコンテンツへ」から操作欄へ戻れるよう修復中です。別画面への移動抑止は維持し、仕事や料金状態を変更しません。局所試験と合成ブラウザーfixtureで確認し、source/metadata独立検収とhost全体verifyが成功し、Git保存・最終同SHA CIへ引き継いでいます。[検証範囲と残条件](docs/evidence/development-execution/smith-running-skip-link.json)。

[Mini公開サイト](https://avocadomini.si/)にR5と製品目的を掲載。ブラウザゲームとアイデア・ゲーム投稿の受付があります。製造承認は**保留中**で、R5実機試験の完了実績は0件です。

実機の表示・入力・通話・電源・熱・保存/復旧、地域での実証、建築施工は未受入。R5の価格・発売日は未確定で、予約・決済は停止中です。

公開した版と確認結果は[公開確認の記録](data/mini-pro-purpose-publication.json)に保存しています。

Material Inventionは2D候補比較とSky/Zema接続がある段階で、シミュレーション・実験室接続は未実装です。

### OS 節の開発状況（Game 下書き節を含む）

### 現在の開発状況

PR213はmain `2a9828b2`へ通常統合済みで、採用head全7CIと同mergeSHAの製品CI6件成功を確認しました。[統合証拠](docs/evidence/development-execution/esim-eve-ui-main-merge.json)。 eSIMサービス管理では、保存ackの後に現在の権限・同じ契約/実行を再読込できるまで操作を保留します。null・読込失敗・権限変更時は以前の私有情報や操作を隠し、「状態を再確認」でGETだけを行います。画面復帰時も再確認し、自動で申込・課金・再送しません。[契約と検収範囲](docs/rockstaros-complete-design.md#esim-ack-reconciliation)。

[PR209](https://github.com/k999ln/rock/pull/209)はmain `8f646ff3`へ通常統合済み。同一mergeSHAの製品CI7件成功、Linux実verify2938試験/2936成功/0失敗/2skipと専用Python cache6/update23を確認しました。8f時点のDependabot自動更新1件失敗は履歴として保持し、同8fの全check成功とは扱いません。後続PR216/main d2222dc5でundici制約修正を採用済みで、当時の別の自動更新失敗はzodで、後続PR225/main f4ed492cで制約修正を採用し、同SHAの製品7・自動更新2成功を確認しました。[現在の統合証拠](docs/evidence/development-execution/pixel-cache-main-merge.json)。PR213 UIはmain `2a9828b2`へ通常統合済みです。新c43 guardの限定実機試験と元codeへの復元は独立検収済みで、[PR223](https://github.com/k999ln/rock/pull/223)へ証拠保存済み（head2c0f3dfeの7CI成功）。追加証拠はPR223/main1ec70d62へ通常統合済み（採用head7e21の7CI、merge同SHA6CI成功）。端末は元code7fへ復元済みで、新c43の常設配備とは区別します。P02全体・全OS・実金融・一般公開は未受入、公開・配備・616一括公開は保留です。

PR218は検収済みhead2f737579（8CI成功）をmain7edbb9beへ通常統合し、同mergeSHAの8check成功（製品7/補助collect1）、Linux2993/2991pass/0fail/2skipを確認。PR225/mainf4の製品7・Dependabot2成功とZod修正を別証拠で確認した。root10/Mini2は旧監査snapshotで、後続PR225 receiptではroot7/Mini1（新規監査ではない）。原receiptの失敗・pendingは保持、公開/配備/616保留。 [現在の統合証拠](docs/evidence/development-execution/pixel-esim-prepared-work-main-merge.json)。

cache-only準備は取得済みbytesのversion/capabilitiesだけを確認し、原request/scope/model/hashに束縛した保存・再確認・取消を行います。不一致/不明時に取得・修復・推論へ切り替えず、同FDの限定metadata読込と固定payload更新fenceを使います。旧f3の限定物理測定/元code復旧は新c43の受入へ転用しません。[契約](docs/rockstaros-complete-design.md#pixel-cache-only-main-port)。

Web runtime、Linux/serviceとPixel/Lab adapterのコードをmainへ統合済み。Pixel 10 GL066 / frankelでは純正OS上の試験署名APKで非破壊の実再起動受入23/23が根拠です。

全OS build・正式署名・flash/boot・data/Keystore全損復元は未完了。[Pixelの境界](docs/phone-preview-20260911.md)。QEMU Developer Previewは独立した系列として保持し、最新候補の配布受入は[QEMU担当](docs/workstreams/06-native-qemu-release.md)で管理します。

eSIMは本人用Cloud Sky・Eve・Linuxサービスへの入口です。OS binaryをeSIMへ格納しません。既存OSのclient/browserと、機種ごとに署名・起動・復旧が受け入れられたnative OSを分けます。回線、SIM profile、利用権、client導入、OS導入も別の状態です。

<br>

### Game結果から仕事の下書きを作る

仕事画面で既存host fixtureのGame結果JSONと依頼を入力し、「仕事の下書きに入れる」で申告版・入力hash・目的を確認できます。取り込みだけでは保存せず、本人が「仕事を作成」を押して既存の未実行WorkJobへ保存します。入力/名前/templateの編集、破棄、本人scopeの再読込で古いGame下書きを無効にします。不明な保存結果は同じID/内容を明示確認し、自動再送しません。Game申告は完了・実行・予算承認になりません。[契約と検証範囲](docs/game-api-contract-draft.md#game-work-draft)。

### Eve 節の開発状況

### 現在の開発状況

PR213はmain `2a9828b2`へ通常統合済みで、採用head全7CIと同mergeSHAの製品CI6件成功を確認しました。[統合証拠](docs/evidence/development-execution/esim-eve-ui-main-merge.json)。 保存資料のEve料金見積では、各単価の「100万token当たり」を1回だけ表示します。見積・上限比較・有効期限の扱いは従来どおりで、この画面から有料実行は開始しません。

会話の明示保存・読戻し・削除と、本人の成果をHTMLへ持ち出すコードをmainへ統合済み。

アカウント履歴には本人認証と運営側の `EVE_HISTORY_KEYRING` 設定が必要で、設定不足を保存成功と表示しません。履歴を開いても仕事は再実行しません。

実アカウントの別端末引継ぎは未受入です。

保存・復旧コードの統合範囲は[統合記録](data/runtime-integration-audit.json)を参照してください。

### Sky 節の開発状況

### 現在の開発状況

投稿型Home/Sky、本人別保存、コミュニティーOSの版と鍵を扱うWebコードはmainへ統合済み。[総合・Sky入口](https://avoado.si/)があります。

実X投稿・独自For You・実MCP Providerの接続や、本番の料金・請求受入を一括で完了とは扱いません。[Web担当と公開記録](docs/workstreams/05-web-pwa-sites.md)。

機能の追加、商品の購入、仕事の実行、外部送信、課金は別の操作です。Cloud利用は事前見積・上限承認と明細を必要とし、許可済み予算を超えて実行しません。モデルの出力や作者の署名を権限承認へ昇格させません。mainと旧作業branchの料金案の差は[Git統合監査](docs/workstreams/10-git-ci-operations.md#redesign-thread-git)で別に照合します。

### Pro 節の開発状況

### 現在の開発状況

[Pro公開サイト](https://avocadopro.si/)で構成検討・保存・購入希望受付と事業目的を案内。最初の実機は銀色Lian Li A4-H2Oで試作する候補です。

実機組立・部品適合・供給契約・在庫確保・最終価格・決済・配送は未受入。半導体確保は事業目的であり、確保済みの実績ではありません。有料注文は開始していません。

公開した版と確認結果は[公開確認の記録](data/mini-pro-purpose-publication.json)に保存しています。

### 開発と検証 節

## 開発と検証

[eSIM復旧試験・Mini設計の現行受入](docs/evidence/development-execution/esim-mini-ready-design-main-current.json)はPR240/main c3c4845cへ通常統合済みです。head7/main6CI成功、Linux3075試験失敗0。PDF58頁はGit外、実開通/実課金・光学/PCB・実機/全体受入・公開は別gateです。

[eSIM ready復旧試験](docs/evidence/development-execution/esim-ready-recovery-review.json)は `node --experimental-strip-types --test tests/rockstar-service-setup.test.mjs` で実行します。制御中断後のSQLite再open試験で、実開通・実課金の受入ではありません。

[Mini空間OS設計v0.10](docs/avocado-mini-r5/spatial-computer-use-design.md)は `python3 docs/avocado-mini-r5/render-spatial-design.py output/pdf/avocado-mini-spatial-os-design.pdf` で再生成します。Python/reportlabと埋込可能な日本語TrueType fontを用意し、必要なら `MINI_PDF_JAPANESE_FONT` を指定します。PDFはGit外、旧local研究の参照可用性と採用済み実装は第1.2章で区別します。

準備済みPixel/Miniの[現行受入](docs/evidence/development-execution/prepared-device-mini-main-current.json)はPR238/main440fへ通常統合済みです。最終head14/main13CI、Linux3074試験失敗0・common103/packet26成功を確認。旧231/234は238経由の採用として区別し、元失敗・修復・検収receiptを保持します。Developer Previewの限定範囲で、実機・実回線・実camera精度・全OS・公開は別gateです。

Pixel診断の正常fixtureは、実empty観測からstdout出力を順序付けて時刻・hash・CPU・privacyのassertionを維持します。`python3 -B tests/test_pixel_worker_diagnostics.py` を入口とし、[独立検収と採用段階](docs/evidence/development-execution/pixel-empty-observation-main-adoption.json)でLinuxとhost、初回CI失敗と同SHA retryを分けます。OS237とSmith235の現行Git/CI受入は各current receiptに記録し、実機・全OS・公開は別gateです。

Gameの旧UI反例は固定main `ee9b88010c4ccb20be1db46177e3805380995c4b` を参照します。浅いcloneで検証する場合は `git fetch --no-tags --depth=1 origin ee9b88010c4ccb20be1db46177e3805380995c4b` で準備します。CIもこのcommitだけを取得し、旧WorkbenchのSHA256 `d93e120c16b86f136cada419a500a4b192e71319fafc597024bab701f6b7f6c2` を照合してから反例を実行します。

undiciはrootで修正版7系（`^7.30.1`）、Miniサイトで修正版8系（`^8.12.2`）をoverrideで許容し、各lockfileで実版を固定します。`npm ci` と `npm ci --prefix sites/avocado-mini` 後に `node --test tests/undici-dependency-security.test.mjs tests/undici-tls-options.test.mjs` で依存先とTLS設定の保持を確認できます。[修正・検証記録](docs/evidence/undici-security-constraint.json)。

Node.js 22.13以降とnpmを使用します。Webのローカル起動:

    npm ci
    npx wrangler d1 migrations apply DB --local --config wrangler.local.jsonc
    npm run dev

Mini/ProのWebソースは [sites/avocado-mini](sites/avocado-mini/) に共通で保存します。正式ドメインのrootはWorkerで各製品へ振り分け、旧 `/mini/`・`/pro/` は正式URLへ転送します。

変更の検証:

    npm ci --prefix sites/avocado-mini
    npm run project:update
    npm run design:check
    npm run verify

実装の承認・受入gate、次の作業、検証結果は [project.md](archive/root-snapshot-20261029/project.md)、[進捗JSON](data/project-status.json)、[作業分野](docs/workstreams/README.md)を確認してください。[全タスクの進捗](archive/root-snapshot-20261029/project.md#全taskの作業進捗)も参照できます。作業数は製品の完成率を表しません。GitHub保存、mainへの統合、各サイトの配備は別に記録します。

### 権利と公開 節の開発者向けメモ

Development: the explicit offline D1 alias helper is documented in [Git operations](docs/workstreams/10-git-ci-operations.md#git-04-explicit-local-d1-filename-alias-compatibility). It does not perform remote migrations or complete the Root/main schema union.

The offline alias helper requires SQLite authorizer/serialize/deserialize APIs (tested Node26.12.1), reviewed reference profiles and a second independently reviewed candidate before adoption. It never executes source SQL during planning.

Repository verification (`npm run verify`) uses Node26.12.1, matching the verify workflow and the accepted offline SQLite helper API boundary. `package.json` retains the existing application engine floor; it does not declare older engines capable of the offline helper. Tests are not skipped to emulate missing authorizer/serialization APIs.

Offline apply now requires an owned private0700 parent for both source copy and backup, trusted directory ancestry and a single-link complete rollback-journal SQLite copy with no recovery/WAL sidecars. It does not repair or modify a live database into that state. Backup snapshot bytes are saved, synced and restored through one O_EXCL/no-follow fd, held through the guarded commit; detected namespace replacement/disappearance refuses the operation. Single-operator offline copies are the scope; arbitrary root/same-UID host code is not isolated by this helper.

開発者向け: PR248でmain統合・同SHA CI確認済みのservice attachment検証は、入力から分離したsnapshotを返します。フィールド・署名wire・API引数・TTLは維持し、object identityの同一性を前提にせずfieldを扱います。成功値をdispatch許可にせず、現在factsと既存atomic gateを確認してください。[契約](docs/rockstaros-complete-design.md#esim-attachment-async-binding)。

開発の現在primaryはmiiの成立判断1件です。実行queueと所有・証拠段階は[data/development-model-routing.json](data/development-model-routing.json)のcurrentExecution、運用と残gateは[Git作業入口](docs/workstreams/10-git-ci-operations.md#execution-recovery-20261028)を参照してください。`npm run mission:check`は宣言の矛盾を拒否しますが、実GitHub/物理受入の証明は独立検収で確認します。

## 2026-11-02 — mii本体 HW1の組立設計

4 Tower＋専用Hub＋表示部の選定BOM、12信号/電源ネット、14接続系統、6枚の印刷図を19章へ追加。18章のMac/Pi構成は開発用検証装置と明記。共通OS契約を保持し、既製モジュールとの差分、firmware/adapter、同期・閉箱・光学の未受入を記録。購入・実通電・公開は未実施。

同日の通信参照指示で20章HW1-COM1を追加。専用有線WANの型番とJ33配線を選定し、mii既存LTE/SIM・Wi-Fi・衛星・携帯・費用/復旧を本体設計へ接続。PDFは7枚、radio/provider/携帯は未受入。
