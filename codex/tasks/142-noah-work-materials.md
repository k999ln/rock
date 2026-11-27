# 142 Noah — 仕事の資料・条件・成果の検品

本人指示（2026-11-27）: 不足機能を優先度順に実装し、別チャットの開発と重複させない。

## 担当境界

- 別チャット `01a21758-7e47-7ef3-bbbb-3aeab69dc907`（「avoado.siのフロントを表示」）: PR #121の月額契約・参加端末、および追加指示のEve組み合わせ→参加端末での各工程実行→結果返却。本作業ではshared-compute、参加runner、課金、Eve設計チャットを編集しない。
- 本タスク: 既存の本人Workを使う資料・固定条件・検品・修正版の引き継ぎ。新しい実行器や課金・OAuthを作らない。
- 共通のREADME/CHANGELOG/04/07/indexは追記を両側保全して統合する。作業先 `/private/tmp/noah-work-materials-20261127`、開始時の基準main `791a7f2d5a64ca6e4cd7fb2d4eda068ae189988c`。PR #121・#122を含むmain `7337b0031bf40556b4dedc1dd23ad4a0c14ceb9e` を取り込み、共有文書は両方の追記を保全。

## 今回の受入範囲

1. 保存した成果とクラウドAgent画面から、資料・目的・確認済み事実・未確認事項・合格条件を本人のWorkへ保存する。別アカウントの読取・上書き・成果参照を拒否し、同時編集をrevisionで検出する。
2. 原本のバイト数・SHA-256を照合する。UTF-8 TXT/MD/CSV/TSV/JSONは選んだ全文を依頼へ入れる。入力上限超過・未対応形式は実行前に止める。PDF/画像は原本保管と書き出しのみで、OCR/内容抽出は未提供。
3. 保存済みの元Workとrevisionをサーバーで確認して成果を取り込む。原文と修正文を別々に保存する。含む/含まない文言・最大文字数・必要ファイルを照合し、不一致または本人未確認なら確認済みにしない。事実の正しさやJevの合格をこの照合で代用しない。
4. 確認した修正文を次の資料へ取り込み、別の依頼で明示選択できる。原文・元Work・元の実行状態を改変しない。
5. 既存の実行中ページに資料の検品待ちを表示し、保存ページの対象仕事へ戻る。成否不明の依頼も既存の「確認待ち」に含め、再送しない。
6. 明示的な書き出しと読み込みで条件と資料を移せる。読み込みは新規仕事で、実行権限・本人確認済み状態・サーバー由来の出典を持ち込まない。削除後の古い作成要求で資料が復活しない。

## 次に接続する範囲

- 優先1の設計→実行は別チャット。こちらの `workspacePrompt` と `/api/noah/workspaces` は実行先を選ばず、実行権限を発行しない。参加端末への個人資料の送信は新しい本人同意と実行側の適合確認が必要。
- 優先4の汎用クラウド予定実行、優先5の画面外通知・Eve工程の本人入力からの再開は、別チャットで確定する実行・停止・権限契約に接続する。Macの既存予定実行とは別。今回のPRにサーバースケジューラーがあるとは扱わない。
- 優先7の提供元別OAuth更新・失効復旧、優先8のユーザー環境を含む候補選定は未実装。既存の接続管理・おすすめ・接続確認を置き換えない。
- 大きい資料、PDF/画像の抽出、バイナリを直接受け取る実行器、複数工程の自動成果受け渡し、独立Jev評価は残る。

## 検証

- `node --experimental-strip-types --test tests/noah-workspace.test.mjs tests/noah-workspace-ui.test.mjs tests/noah-result-data-ui.test.mjs tests/noah-unified-ui.test.mjs tests/noah-first-job-ui.test.mjs`
- `npm run typecheck` / `npm run lint:product` / `npm run verify`（macOSはOpenSSL 3をPATHの先頭に置く）。
- ローカルの実コンポーネント＋実API＋SQLiteで、390×844と1280×900を操作。架空の珈琲店の条件保存、誤った価格の検出、修正、本人確認、修正版の資料化、依頼への引継ぎ、再読込後の復元を確認。外部モデル・本番実行・投稿・課金は行っていない。
- [PR #123](https://github.com/iceiceice999/rock/pull/123)。専用追加テスト20件成功、`typecheck` / `lint:product` 成功。取り込み前の実装commit `ab6f61f345ec56be8317f48aea5f61d4592910fa` で `npm run verify` 全工程成功（ビルド・API検証を含む）。PR #121取り込み後は資料・検品・共同計算を含む関連65テスト、`typecheck`、`lint:product`、`design:check`、`schema:check`、`database:check`、`baseline:check` が成功。PR #122取り込み後はEveチャット・参加端末・画面を加えた関連83テスト、`typecheck`、`lint:product`、`schema:check`、`database:check`、`design:check` が成功。最終の実行フォーム分離後も型検査・lint・関連83テスト・ビルド・Web生成物/欠落検査が成功。追加のスマホ/PC操作で資料名のEnterと保存による実行要求が0件であることを確認。本番公開は別の受入。
