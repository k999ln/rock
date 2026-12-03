# task136 — Agentの利用中に自然に進む情報登録

## 2026-12-01 相棒と始める登録

ホームのガチャで得た相棒が呼び名を尋ねる。本人の操作で保存するか後回しにでき、再訪と対応サービスの登録時にも同じ相棒を表示する。公開Agentの詳細には各Agentの担当キャラクターを表示する。

- トラ・ムギ・ソラの待機、作業、準備完了、完了の4つの姿を確認した。登録シートで保存済み1項目、残る必須欄1→0、送信と受付、合成登録の完了を確認。仕事一覧と詳細でも、同じ依頼先Agentが実行中はノートに向かい、応答受信後は両手を上げる。390px・1280px、動きを減らしたときの静止表示をChromeで確認した。
- 仕草・台詞を加えた版の型検査・lint・登録UI試験24件は成功。`npm run verify` の主要試験5,858件中、1回目は既存のローカルworker試験2件、2回目はD1・Workflow試験7件（親子試験を含む）が失敗。5件はスキップ。該当2件の個別実行と、D1・Workflowの3ファイル19件の直列実行は全件成功。 主要試験に続く全16工程を順に実行し、本番用ビルド・Web配布物（参照440件・欠落0）・API・仕事台帳まで終了コード0。

- Chrome実画面（390px・1280px）で各1回ガチャを引き、呼び名を1回保存。再訪後と別のAgentの登録シートでも、保存した相棒と同じ名前・画像を確認した。保存した呼び名の再入力、スキップ時の個人情報の保存、同意前の外部登録リクエスト、横はみ出し、JavaScriptエラーは各0件。
- 再現用は `NOAH_TEST_URL=http://127.0.0.1:5279 NOAH_TEST_OUTPUT=<出力先> node scripts/test-noah-companion-browser.mjs`。合成の利用者・登録先で検証した。
- ガチャ初版の `npm run verify` は終了コード0。主要試験5,848件成功、5件スキップ、失敗0件。本番用ビルドとAPI試験を含む。[PR #155](https://github.com/iceiceice999/rock/pull/155) はレビュー用、本番未公開。

## 2026-11-30 登録Agentの自動入力

本人指示: 保存した登録情報のうち、登録先から求められた内容だけを検出して自動入力する。登録ブラウザの実フォームを固定レシピと照合し、一致した欄だけ入力する。未対応必須欄・画面変更・入力失敗では自動送信を止めて本人へ引き継ぐ。既存の本人同意、暗号化保存、提供先の許可と料金表示を使う。

ローカル検証: 登録・プロフィール・画面の関連試験51件、専用Workerの隔離試験4件、typecheck、対象lint、design:checkが成功。専用Workerの実パッケージはnpmレジストリへ接続できず導入できなかったため、隔離試験はPuppeteerの差し替えで実行。`npm run verify` は `release:check` の既存Web security response hash不一致で停止。単独の全体 `npm test` はsandboxのloopback `listen EPERM` で多数失敗。390px/1280pxの今回の画面・実在登録先は未検証。PR未作成・本番未受入。


本人指示（2026-11-24）: 情報登録で他のAgentを使いやすくなること、データの保存・送信、料金をフロントで分かるようにし、気付いたら準備が済んでいるような自然な登録UXにする。

正本: docs/structure/04-eve-noa-amc-sky.md、docs/services/noah-registration-agent.md。

## 範囲

- 登録シートと登録ページ: 保存済み情報の確認・編集、必須の不足だけ入力、任意項目の展開、保存する／今回だけの選択、送信先・料金の説明、元Agentへの復帰。
- 登録情報ページ: 再利用の価値、保存と送信の違い、料金、途中で必要な情報を追加できる案内。
- フォーム型のAgent実行: 入力の一部と成果の保存、Noah中継料と提供元の未確認料金の説明。
- 6言語、既存の同意・所有者分離・不明な登録の再送抑止を維持。

## 合格条件

- 未同意の登録0件、保存しない場合のプロフィール書込0件、保存済み情報だけの登録で不要な書込0件。
- 保存情報の編集で値が保持される。任意項目が空でも必須が揃えば登録できる。
- 保存・送信先・料金は主操作より前に見える。未確認の外部料金を無料と表示しない。
- 390px/1280pxで登録・プロフィール・詳細内シートを確認し、横はみ出し0、元Agentへ復帰。
- 型・lint・関連回帰・全体verifyを実施。合成データの検証と本番受入を区別する。

## 対象外

新しい課金、外部登録の本番実行、本人確認の省略、本番migration・公開切替。

## 検証

- `node --experimental-strip-types --test tests/noah-registration-ui.test.mjs tests/noah-registration.test.mjs tests/noah-profile.test.mjs tests/noah-profile-signed-in-only.test.mjs tests/noah-ask-ui.test.mjs`
- `NOAH_PLAYWRIGHT_PACKAGE=<playwright-coreの絶対パス> NOAH_TEST_URL=http://localhost:5197 NOAH_TEST_OUTPUT=<一時保存先> node scripts/test-noah-registration-ux-browser.mjs`
- `PATH=/opt/homebrew/opt/openssl@3/bin:$PATH npm run verify`

- 関連回帰: 56件成功。タップ領域・画面翻訳の回帰: 10件成功。
- Chromeの実画面（APIは合成データ）: 390px / 1280px とも、保存情報の編集、任意メールの検証、今回だけの送信、保存後の再利用、Agent詳細シートからの復帰を確認。各幅で登録送信4回、プロフィール保存1回、JavaScriptエラー0件。送信前の同意と保存対象を照合。
- 全体verifyの全段階を確認: 型・lint、主要テスト5441件成功 / 5件skip / 0失敗、課金と運営Workerのdry-run、各パッケージ試験、本番ビルド、asset照合、ローカルAPI 1918 assertions、CSV保存385 assertions、mission/work/bot整合性が成功。
- 実行環境: OpenSSL 3をPATHへ指定。独立作業ツリーのためrootに加えて `sites/avocado-mini` と `toolkits/noah-coconala` にlockfileどおり `npm ci --ignore-scripts`。最初のverifyは不足依存で停止し、補完後に `test:noah-coconala` からverify末尾まで同じ順で再実行して終了コード0。テストの削除・緩和はなし。
- 外部への実登録・決済・公開切替は未実施。実画面確認は合成APIであり、本番受入の証拠にはしない。
- 実装と検証: [PR #63](https://github.com/iceiceice999/rock/pull/63)（draft、未公開）。

### 最新mainとの整合

2026-11-24: main `b17aa5b684` を取り込み、CHANGELOG・タスク一覧・決定事項の両側の追記を保全して競合を解消。登録関連コードの競合なし。取り込み後のtypecheck・lint:product・登録/プロフィール/Agent詳細/翻訳等の関連テスト84件は成功。上記の全体verifyは取り込み前の実施記録であり、取り込み後は関連範囲を再検証した。公開範囲の回答待ちで、mainへのマージ・公開は未実施。

### 2026-11-26 保存後の再入力抑止とApple/Google側の保存情報

本人指示: 一度入れた情報を保存し、同じ項目を再び求めない。Apple/Googleで管理している情報も使えるようにする。

実装範囲はSafari/Chromeの標準自動入力と、プロフィール読込待ち/失敗時の入力抑止。OAuthによるアカウント連携とは区別する。自動入力だけでは保存/外部送信せず、既存の明示操作と本人別の暗号化領域を使う。独立したチェックアウトで別チャットの公開ページ変更を混ぜずに検証する。

- 回帰: `node --experimental-strip-types --test tests/noah-registration-ui.test.mjs tests/noah-profile.test.mjs tests/noah-profile-signed-in-only.test.mjs tests/noah-unified-ui.test.mjs`
- 実ブラウザ: `NOAH_TEST_URL=http://127.0.0.1:5198 NOAH_TEST_OUTPUT=<保存先> node scripts/test-noah-profile-autofill-browser.mjs`
- Chrome DevTools Protocolのnative Autofillを合成の名前・メール・電話・住所で動かす。Safari実機の自動入力は別途の確認であり、この試験で合格としない。
- 全体: `PATH=/opt/homebrew/opt/openssl@3/bin:$PATH npm run verify`

本人の回答で、今回の対象は「iPhoneやChromeに保存した名前・住所・電話などの自動入力」と確認した。

- 関連回帰43件成功。
- Chrome native Autofill: 390px/1280pxの各幅で自動入力2回、プロフィール保存2回、登録送信2回、JSエラー0。自動入力された4項目の保存と、別名の登録項目への再利用（入力0件・不要書込0件）を確認。
- 既存登録ブラウザ試験: 両幅で各送信4 / 保存1 / errors 0。
- 全体verify: 終了コード0。主要テスト5562成功、5 skip、0失敗。型・lint・課金dry-run・各パッケージ・本番ビルド・API・asset/記録整合性を含む。
- Safari実機の自動入力、本番公開、外部への実登録・決済は未実施。
- [PR #82](https://github.com/iceiceice999/rock/pull/82) に提出。未マージ・未公開。

### 2026-11-26 Agent接続からのアカウント開始

本人指示: eSIM連携が準備中の間は `/noah/account` でeSIM案内を先に出さず、「パスキーで新しく始める」と「ログイン」を並べる。新規登録は最初の操作で開始し、完了後は選択したAgentへ `returnTo` で戻る。旧ログイン導線はログインと分かる名前にし、「あと1タップ（サインイン）」は実際の手数に合わせる。

- 匿名ブラウザの保存先と本人アカウントをAPI応答で区別し、閲覧・既存成果の表示を残したまま接続だけをアカウント開始へ送る。
- `/noah/account` では匿名ブラウザ保存先の自動発行を先に行わず、パスキー新規登録・パスキー/パスワード/ChatGPTログインを明示する。登録またはログイン後はAgent・道具・棚カードを含む安全な `returnTo` と接続handoffを保持する。
- 関連回帰48件、typecheck、`lint:product` 成功。390pxは画面試験台の既定幅で導線を確認した。共有Macの空き容量が約177MBのため、実アプリの追加ビルドと実ブラウザ確認は統合CI・公開後受入へ残した。
- 独立作業ブランチ `codex/noah-account-returnto-20261126`。重複PRを避け、push・PR・本番配備は統合担当へ集約中。本番Tiplineの未ログイン新規登録受入は未実施。
