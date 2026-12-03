# 130 Eve（eve.si）— Agent Engineering

ストアの「Agent Engineering」がEveの作者画面。相談から届く組み合わせ案は、各担当の入出力と最終成果を示す。外部への送信・掲載は別途本人が操作する。[PR #49](https://github.com/iceiceice999/rock/pull/49)

本人指示（2026-11-24）「エージェントをこれとこれを繋げたらお金になるみたいなのはエージェントエンジニアリングって造語にして、それを上手に組み合わせるための eve.si にする」と、同日の回答 8 つ。仕様: [docs/services/eve-si.md](../../docs/services/eve-si.md)。決定: [07](../../docs/structure/07-decisions-from-minutes.md) の 2026-11-24 の 2 行。

進み具合・試験の一覧・起動の手順: [codex/progress/130-eve-si/](../progress/130-eve-si/)（`progress.txt`・`tests.json`・`init.sh`）。再開する時は `progress.txt` と `git log` を読んでから続ける。

## 段

1. **形と検査**: `lib/eve-combination.ts`（型、検査の規則 1〜9、`defineCombination`、設計図からの変換、工程の合格条件 `eveCheckAccept`）、`lib/eve-glue.ts`（つなぎ目の変換。宣言型で、外へ通信できない作り）。
2. **手で 1 本通す**: `lib/eve-combination-paper.ts`（試運転）、`data/eve-combinations/` の 1 本（金融以外の紹介 × 登録済みブログ）。
3. **需要の台帳**: `lib/eve-demand.ts`（受注の募集・ASP の案件・売り場の公開価格から、出典付きの需要）。
4. **Eve の探索と発見**: `lib/eve-combination-search.ts`（型への当てはめ）、`lib/eve-discover.ts`（需要からの逆算と順の広げ方、見込みの利益）。
5. **採点と作り直し**: `lib/eve-combination-score.ts`、`lib/eve-combination-rebuild.ts`。
6. **人が作り、使ってもらう**: 作者の受け取りの計算（`lib/eve-combination-score.ts`）、画面と API。

## 合格条件

仕様の「作る順」の表。`bash codex/progress/130-eve-si/init.sh`（task 130 の試験・元の部品の試験・型の検査）、`npm run typecheck`。

## やらないこと

- 外部サービスへの登録・申込・公開・送金を、Claude・Codex が代わりに行わない（AGENTS.md 6 章）。本人が押す工程（tap・human・review）は、中身と手順を用意して止める。
- 試運転で、外へ出す工程を実行しない。
- Eve が作った組み合わせを、Eve が合格にしない（合格は Jev）。
- コード識別子（`smith`・`noa`）・API・保存識別子を変えない。

## 収益系Agentを使った人の成果画面

「マイAgent → 保存した成果」から元の仕事を開くと、成果承認額・入金額・仕事全体の費用・作者20%の確定状態を確認できる。組み合わせ詳細から単独の収益記録を作る場合も同じ一覧で開く。運用者・提供元と仕事の対応は[サービス設計](../../docs/services/eve-si.md#提供元との接続)に従う。

対象の回帰検査は `node --experimental-strip-types --test tests/noah-work-revenue-api.test.mjs tests/noah-work-revenue-receipt.test.mjs tests/noah-provider-mcp.test.mjs tests/noah-ask-ui.test.mjs tests/eve-start-revenue-work.test.mjs`。本番の実入金の受入には、提供元の接続と当該利用者の入金済みの仕事が必要。

## 2026-12-02 既存Agentの受付とリファクタ

- Eveの相談入力欄と添付から、既存Agentの公開URL・コード・ファイルを登録フォームへ渡す。`lib/eve-existing-agent.ts`で入力を分類し、元の入力・権利確認・既存の下書きと登録APIを使う。登録後は返されたIDの検証結果・差分から同じIDの掲載準備へ進む。
- 公開リポジトリURLは取得欄へ引継ぎ、取得前の登録を止める。接続URLは方式を作者が確認。コードを相談モデルへ自動送信しない。対応する構文整理とローカル固定テスト付き整理の既存境界を維持。
- 検証: 関連53件成功（`/tmp/eve-existing-tests.log`）。型チェック・製品lint成功。Chromeで390px/1280pxの実画面を合成APIと実際の登録リファクタ関数で操作し、貼付原本の一致→構文整理→同一IDの結果画面と掲載リンクを確認。横はみ出し・ブラウザ例外0。記録は `/tmp/eve-existing-browser/report.json`、画面PNGは同ディレクトリ。外部モデル・本番保存・掲載申請は行っていない。
- 全体`verify`は `release:check` の既存Webセキュリティ実測/input hash不一致で停止（`/tmp/eve-existing-verify.log`）。全体合格とはしない。
- 再開: `node --experimental-strip-types --test tests/eve-existing-agent.test.mjs tests/noah-engineering-eve.test.mjs tests/noah-engineering-hub.test.mjs tests/noah-upload-account-ui.test.mjs tests/noah-agent-upload.test.mjs tests/noah-registration-spider.test.mjs tests/noah-upload-refactor.test.mjs`、`npm run typecheck`、`npm run lint:product`。
- 未完了: 本番配備・本番通し受入、公開Webから固定テスト付き修正への接続（task77）。今回の入口追加は任意Agentの完全自動リファクタ/自動公開の受入ではない。PR未作成。

## 2026-12-03 Agent Engineering の設計雛形とモデル選定

[雛形](../../examples/eve-agent-engineering/meeting-actions.json)の目的・入出力・制約・例題を使い、既存LLMで動くNoah用のZIPを生成する。[作者の操作、登録と実行の型](../../docs/services/eve-agent-build.md#agent-engineering)。

本人Macの固定モデルと架空の会議メモ2例で確認。Qwen 2.5 1.5B は1件、Qwen 3 4B は2件通過。選んだ4BをNoahのモデル中継で呼び、生成したNode入口から担当と期限を含む結果本文と同じbytesの `result.txt` を受領。続けて生成ZIPをNoahの専用Linux VMに渡し、選定に使っていないメモ「井上さんが木曜までに図面を提出する」で試運転した。通常の実行器から「作業：図面を提出する｜担当：井上さん｜期限：木曜」を受け取り、ファイルのSHA-256も一致。Chromeの390pxと1280pxでJSONの編集、ZIP取得、登録フォームへの同一モデルの引継ぎを確認した（アカウントAPIは模擬）。本番登録・掲載・Jev検収は未実施。

再現試験は `node --experimental-strip-types --test tests/eve-agent-engineering.test.mjs tests/noah-terminal.test.mjs tests/noah-model-manager.test.mjs tests/noah-upload-account-ui.test.mjs tests/noah-upload-runs-on.test.mjs`。

[PR #168](https://github.com/iceiceice999/rock/pull/168) のローカル検証は、関連45試験成功。全体は `npm run verify` のリポジトリ試験5,870成功・5スキップ。検証用Workerの作業データをdist外へ退避し、ビルドから残りの全工程を再開して通過した。
