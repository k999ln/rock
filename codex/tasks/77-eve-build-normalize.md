# 77 整える・接続試験・機械審査（Eve のビルドの実行する段）

設計: docs/noah-agent-market-design.md §4.6、docs/services/eve-agent-build.md。先に 76・88。隔離環境は専用の端末（雲。75）、または作者の家の端末。

## やること

1. `POST /api/noah/builds` と Work。段ごとの状態、停止、同じビルド ID の照合。
2. 整える R1〜R5。既存の `noah-project-refactor/1`（今はローカルの host だけ）を、認証付きの受け渡しで公開側から使えるようにする。変更は 1 つずつ別の差分。
3. 接続試験。何も入っていない隔離環境で接続を再現し、手数・秒数・メモリ・通信した host・面・見本を接続証明として版の hash に結ぶ。取り込みの L2（88）と同じ記録の形にする。
4. 機械審査の 6 項目。無料かつコード公開で全部通った版は、人の審査無しで掲載する。それ以外は今の審査へ。
5. 審査の画面に、機械審査の報告と差分を出す。

## 変えないもの

- 原本は変えない。固定テストが失敗した変更は採らない。si の出力だけで合格にしない。
- 外部の有料モデルへ自動で切り替えない。

## 合格条件

- OpenAI 互換の SDK を直接呼ぶ例が、作者の API キー無しで、中継のモデルで固定テストを通る。
- 宣言に無い host へ通信する例は、接続証明が通らず、印が付かない。
- 壊れる変更の例が拒否され、原本の download が入力 bytes と一致する。
- 別の本人が、掲載された版を task 74 の 1 クリックでつなげる。
- tests/noah-build-*.test.mjs、`npm run typecheck`、`npm run lint:product`。

## 2026-11-28 登録時のSpider接続

- 登録APIに `lib/noah-registration-refactor.ts` と読み取り専用の `lib/noah-source-inspection.ts` を接続。既存構文整理とローカル固定テスト付き担当の前後を検査。秘密・個人情報候補と検査不足はモデル送信を止め、新しい問題のある候補を破棄。
- 原本/保存版のhash、変更前後の検知、検査不足を既存processing_jsonで保存し、登録詳細と工程内に表示。掲載用コピーの作成も保存版から再検査する。DB migrationなし。
- 対象試験52件成功、typecheck・対象lint成功。`npm run verify` はOpenSSL 3のPATHを使用し、今回の対象外 `tests/noah-agent-fund-trial.test.mjs` の既存lint違反9件で停止。標準PATHのOpenSSLとサンドボックス内の待受制限による停止も確認した。
- 全体 `npm test`: 5,618成功・2失敗・5skip。SDKの2件はlocalhost接続ETIMEDOUTで、同じ2ファイルを単独再実行すると2件とも成功。全体の一括成功とは扱わない。対象の掲載試験で判明した24時間境界の1ms余裕による揺れは、fixtureの期限を48時間へ変更して解消。
- 画面: ローカル開発版の登録フォームと保存版のSpider詳細を390px/1280pxのChromeで確認（APIは合成データ）。横はみ出しなし、未解決事項の展開を確認。
- 未完了: 公開Webから固定テスト付き担当への認証済み実行接続、実モデルでの今回の通し受入、接続証明と機械審査全項目、自動掲載。これらを今回の静的検査成功に含めない。PR未作成・未公開。
- 再開: `node --experimental-strip-types --test tests/noah-registration-spider.test.mjs tests/noah-agent-upload.test.mjs tests/noah-upload-processing.test.mjs tests/noah-project-refactor.test.mjs tests/noah-release-source.test.mjs tests/noah-upload-refactor.test.mjs`、`npm run typecheck`、`npm run lint:product`、`PATH="/opt/homebrew/opt/openssl@3/bin:$PATH" npm run verify`。

## 2026-11-29 モデル取込の攻撃検知

- `model-inspector.mjs`でPickle系形式・偽装した実行形式・未検査のモデル重み/圧縮形式、設定のremote-code指定を読み取り専用で検知。Pythonの危険なload・別名import・安全化解除も検知し、登録の自動整理、固定テスト担当への送信、掲載用コピーを止める。悪意の断定や自動修復は行わない。
- `worker.py`のbounded GGUF parserを、`prepare-pixel.py`の取得後/キャッシュ再利用と推論直前に接続。既存SHA/容量照合を維持し、構造の不正と未対応形式は停止する。固定済み既存Qwen GGUF（986,048,512 bytes、338 tensors）の構造検査成功。新規モデル取得・マルウェア実行・実推論・端末配備なし。
- 回帰: Spider/Sky Linux/Pixel/登録リファクタのNode試験310成功・2skip（`/tmp/spider-model-regression.log`）。新規Pythonモデル検査9件もNode試験内で成功。既存worker診断Python試験27成功・1skip（以前のworker artifact未指定）。最後のlexical lint修正後もSpider検査18件成功。型チェック、対象lint、`sky:check`成功。
- 全体`verify`はOpenSSL 3で実行し、対象外の既存`tests/noah-agent-fund-trial.test.mjs`のno-floating-promises 9件で停止（`/tmp/spider-model-verify.log`）。全体成功とはしない。`git diff --check`の対象外`docs/structure/05-business.md`末尾空行も残した。
- 再開: `node --experimental-strip-types --test tests/spider-*.test.mjs tests/sky-linux-*.test.mjs tests/pixel-*.test.mjs tests/noah-registration-spider.test.mjs tests/noah-agent-upload.test.mjs tests/noah-upload-processing.test.mjs tests/noah-project-refactor.test.mjs tests/noah-release-source.test.mjs tests/noah-upload-refactor.test.mjs`、`python3 tests/test_pixel_worker_diagnostics.py`、`npm run typecheck`、`PATH="/opt/homebrew/opt/openssl@3/bin:$PATH" npm run verify`。
- 限界: 静的な形式/パターン検査と構造検査。未知のマルウェア、難読化、依存先コード、推論器の未知脆弱性、学習されたバックドア/データ汚染の検出保証はない。GGUFの未知量子化形式は正当でも拒否。source-only importで除外した重みと別経路のOllama管理を今回の検査済みに含めない。PR未作成・未公開。

## 2026-11-29 Git保存用の統合

- 最新`origin/main` `c69bcea411932963cb4dcbfacec2fe2e1fa6a7d0`から専用ブランチ`codex/spider-agent-model-inspection-20261129`を作成し、今回の35ファイルだけを移植。元の作業場所の他タスクの変更は保持。
- 最新main上の関連試験は303成功・2skip、生成モジュール未作成によるSpider試験の読み込み失敗1ファイルを生成後に再実行し、7件成功。製品全体lint成功。全体verifyの結果はPR本文へ記録する。


- Git保存先: [PR #134](https://github.com/iceiceice999/rock/pull/134)（draft）。`codex/spider-agent-model-inspection-20261129`へpush済み。mainへのマージ・本番配備は行っていない。

- PR保存時の全体verify: 最新main上で5,798成功・2失敗・5skip。共有node_modulesでvendor/bracesの絶対パスが元の作業場所を指す試験と、Mini専用node_modules未配置によるunifont/undici解決の試験が失敗。元の作業場所で該当2ファイルを再実行し9件+4件成功。テストの削除/緩和なし。全体verify成功とは扱わず、残りのパッケージ/ビルド工程は未到達。型・製品lint・sky:checkは成功（`/tmp/spider-pr-verify.log`）。

## 2026-12-04 Git更新

- PR #174のmain `a0cb77d6d0c5eec7fb93563c8efc3a0584ed1dc5`にSpiderの実装と試験が統合済みであることを確認。PR #134へ最新mainをmergeし、両側の追記を保持して競合5件を解消。残差は文書6ファイルのみ。元の作業場所の他タスク変更は更新対象に含めない。本番有効化は未確認。
