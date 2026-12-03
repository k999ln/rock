# 144 Noah — 予定実行・画面外通知・OAuth更新・環境適合

本人指示（2026-11-28）: task143の残り4機能を優先度順に実装する。他チャットの開発と重複させない。

## 担当

本タスクは lib/noah-schedule*, lib/noah-automation*, lib/noah-push*, lib/noah-oauth*, lib/noah-environment* と対応API・既存画面への接続・試験を担当する。既存のクラウド実行、暗号化R2、本人Work、Service Workerを再利用する。月額・参加端末・Eveの実行器、還元の事業設計（PR124）、戻る操作（PR128）、キーボードとボード保存（PR129）は編集しない。

main `1bf5d961bf` と前回PR123を統合。前回資料タスクはmainの体調ノートtask142と番号が衝突したため143へ改番した。未コミットの他担当作業がある通常フォルダは変更しない。

## 受入条件

1. 予定: 本人の明示同意、固定した入力・接続・配布版・回数・終了日時。無料クラウドの既存ゲートを毎回通す。同じ回は一回しか送信しない。重複tick、再起動、同時停止、期限、権限撤回、配布変更、利用枠超過を検証。失敗・応答不明では自動再送しない。停止は次の受付を止め、受付済みの回の停止と区別する。
2. 通知: 端末で明示許可したWeb Push。固定の通知文だけを送る。本文・成果・氏名・予定名を含めない。固定push提供元以外への送信0。購読解除・失効・同一通知の重複・所有者分離を検証。通知クリックは既存の実行中へ戻る。
3. OAuth: 運営が登録した固定接続先、PKCE/state/本人照合、暗号化保存、期限前更新、refresh tokenの置換、一回の更新、範囲拡大拒否。更新応答不明・invalid_grantは再認証。401後のTool自動再実行0。鍵やtokenをブラウザー・ログ・Workに返さない。
4. 環境: 本人が保存したOS・実行先・予算・外部送信可否と、サーバーが確認した対応条件を照合し、利用候補/準備が必要/不適合/未確認を理由つきで表示する。未確認を対応済みにせず、順位は実行権限を発行しない。

## 検証と公開

合成D1/R2/Runtime/Push/OAuth相手による実API試験、390pxと1280pxの実コンポーネント、型検査・lint・全体verify。外部OAuthクライアント登録、実ユーザーへの通知、予定の本番実行、本番公開は試験成功と区別して記録する。価格・契約・本番DBは変更しない。

## 技術根拠

- OAuth更新: https://www.rfc-editor.org/rfc/rfc6749#section-6 と https://www.rfc-editor.org/rfc/rfc9700#section-4.14
- Push: https://developer.mozilla.org/en-US/docs/Web/API/Push_API （ページを閉じた状態はService Workerへ配信）。本文なしの通知で私有内容をpush提供元に渡さない。

## 実装と設定

- 既存の `work_jobs` に `noah-automation/1` の本人別記録を置く。新しい本番migrationなし。予定は1人10件・30日以内・最大100回、1回/1時間/24時間/7日。タイムゾーンを表示するが繰り返しは固定UTC間隔で、夏時間の壁時計時刻固定ではない。毎分のwakeが最大20件を処理する。実行前に同じ接続ID・配布digest・現在の本人許可と利用枠を確認。遅れた回をまとめて送らず、曖昧な受付は再送しない。停止は次の受付を止める。実行済みの入力変更は新しい予定として確認する。
- Web側の `NOAH_AUTOMATION_ENABLED=true` と、Web/`services/noah-automation-wake` 双方に同じ32文字以上の `NOAH_AUTOMATION_WAKE_KEY` が必要。wakeは固定の `/api/noah/automation/tick` だけをHMAC署名付きで呼ぶ。サービス設定は毎分cron。本番鍵の設定・Worker配備は今回行っていない。
- 通知は本人が許可した端末のWeb Push購読のみ。`NOAH_PUSH_VAPID` は `{publicKey,privateKey,subject}`（P-256公開鍵のbase64url、秘密JWK、運営のmailto連絡先）のsecret設定。既存 `BUCKET` と `NOAH_PROFILE_KEYS` で購読URLを暗号化。FCM/Mozilla/Appleの固定HTTPS送信先へ本文なしで送る。Service Workerは固定文を表示し、クリックは `/noah/activity`。完了Work/確認が必要な予定から7日以内の通知を再構成し、送信前CAS・404/410解除・不明応答の再送停止。配信保証ではなく、依頼内容の確認先は本人の画面。任意のHTTP webhookやメール送信は追加しない。
- `NOAH_OAUTH_PROVIDERS` は運営が登録済みの接続先だけのJSON配列。各項目は `{id,name,authorizationUrl,tokenUrl,clientId,clientSecret?,scopes,resources,redirectUri}`。`resources` はBearerを送信できる完全一致HTTPS MCP URL。redirectは `https://avoado.si/api/noah/oauth/callback/<id>` 固定。PKCE/S256と本人別stateは10分・一度限り。更新は使用時の60秒前、R2のETagで一人だけが更新、回転したrefresh tokenを暗号化保存。範囲の追加/欠落、失効、更新応答不明、401は再認証。元のTool呼び出しは再送しない。切断はNoah内のtokenを削除するもので、提供元の権限取り消しは提供元で行う。プロバイダーの実クライアント登録・実token利用は未実施。
- 環境の選定は本人が明示保存したOS・実行方法・無料枠/既存契約・クラウド送信候補の可否を使う。無料クラウド経路はサーバー設定と公開配布元の完全一致、Mac用経路は既存の固定recipeから判定。未確認の掲載は対応済みに数えず、Mac経路の起動中・インストール済みは推定せず「準備が必要」と示す。保存は本人別CASで、候補選択だけで実行・課金・接続しない。

## 受入記録（本番公開と区別）

- `tests/noah-continuous-work.test.mjs` 22件、`tests/noah-continuous-ui.test.mjs` 5件を追加。D1/R2/OAuth/Push/Runtimeは合成相手。型検査とlint、既存の資料フォーム回帰が成功。
- ローカル実コンポーネントとAPIをChromeの390×844/1280×900で確認。予定を24時間間隔・2回で保存→停止→再読み込み後も停止。iPhone+クラウド可でMemory候補、Windows+ローカルモデルで候補なし、保存後の再表示を確認。横はみ出し0、ブラウザconsole error 0。通知許可や外部OAuth認証は実アカウントで実施していない。
- 全体verify初回は `public/sw.js` の変更によるsecurity input hash不一致で停止。最新production buildをローカルWorkerで起動し、`node scripts/check-web-security-response.mjs http://127.0.0.1:8787 --record-local-production` が成功して記録を更新。通常のlocal migration起動は既存のベース表 `agent_delegations` 不在で停止したため、security測定は専用の空ストアで実施。APIのD1試験は合成スキーマおよび既存API検証の隔離ストアで行う。

- 全体verifyの次回は既存SkyのローカルWrangler呼出しが30秒でtimeout。不要な検証サーバー停止後は通過。続く全体テストで既存2試験のloopback接続timeout（migration-unionの後続表不足を含む）、設定画面試験台の追加部品不足、OAuthエラーの一般通信エラー化を検出。UI試験台とRPCでの本人別エラー伝播を修正し、該当試験を再実行。通常Work一覧から内部通知等を除外する回帰、通知5台の同時登録上限、古い購読要求の復活防止、予定の期限・匿名枠超過も追加検証。

- 失敗箇所の再検証は41件すべて成功（migration-union / mii-worker-signed-browser / Mac導入画面を含む）。最終追加27件、型検査、lint成功。wake Workerの `wrangler deploy --dry-run` も成功。全体verifyの残工程とGitHub CIはPRで追跡する。

- `8d652b9a47` のローカルverify後半は全工程成功。仕事API 1918 assertions、CSV Worker/D1/R2 385 assertions、ビルド、生成物/欠落、各パッケージ、AMC/work/bot同期を確認。新規27試験と型/lintは最新コードで成功。GitHubの全体CI結果は[PR #123](https://github.com/iceiceice999/rock/pull/123)に追記し、公開は別の受入とする。

## 2026-11-29 本番公開

本人がPRマージ、本番設定、公開、実画面確認を承認。公開中v272のSitesソースとmain `c69bcea411` のtree一致を確認して取り込む。予定・通知の秘密鍵はSitesとwake Workerへ保存し、値をGitに残さない。OAuth接続先の本番登録は別途確認が必要。既存ブラウザの本人確認で4 APIとGET callbackへ進めるよう接続し、管理・課金・wake権限を付与しないことを検証する。実際の公開版・SHA・本番確認結果はPR #123本文に記録する。

### 起動Workerの本番構成

専用 `noah-automation-wake` のソース配備は成功したが、cron追加はCloudflare無料枠の5件上限で拒否された。既存 `rockstar-sky-free-cloud-wake` の毎分cronを共用し、`NOAH_AUTOMATION_WAKE_KEY` が設定された時だけ固定のNoah起動先も呼ぶ。両処理は独立して完了を待ち、失敗は記録する。既存の鍵・設定・cronを削除せず、専用Workerを追加起動しない。単独配備用ソースは残す。

## 2026-11-29 OAuth本番準備（継続）

別チャットのフロント・事業設計は変更しない。最新main b162fe9から専用ブランチで実施。NotionとLinearの公式メタデータを読み、S256・authorization_code/refresh_token・noneを確認して本番callbackをDCR登録した（各HTTP 201）。資格情報は再登録せずSitesのNOAH_OAUTH_PROVIDERSに保存する。今回はpublic clientでclient secretなし。本人のaccess/refresh tokenは従来どおり暗号化R2にのみ保存する。

| 接続先 | MCP / resource | scope | 本番callback |
| --- | --- | --- | --- |
| Notion | https://mcp.notion.com/mcp | default（選択workspaceの読み取り・更新） | https://avoado.si/api/noah/oauth/callback/notion |
| Linear | https://mcp.linear.app/mcp | read（読み取り） | https://avoado.si/api/noah/oauth/callback/linear |

各issuerはMCP URLのorigin、authorizationUrlは/authorize、tokenUrlは/token。NOAH_OAUTH_PROVIDERSの追加任意キーissuer/resourceで固定する。resourceはBearer送信先resourcesに含まれる完全一致URLだけを許可し、認可・code交換・refreshの全てに送る。issuer設定時はcallbackのissが一つだけで完全一致しなければ交換しない。従来の設定は互換維持。Noahで接続を解除すると保存tokenを削除する。提供元の権限取消は提供元の設定で行う。

GitHub・Google系などは別のアプリ所有者設定/権限審査が必要で、この2件の認証と混同しない。MCPの設定は {"mcpServers":{"notion":{"url":"https://mcp.notion.com/mcp"},"linear":{"url":"https://mcp.linear.app/mcp"}}}。Noahへの取込・利用時の確認と本人のOAuth許可は別々に必要。Notion Agent製品そのものの利用可否とは区別する。

根拠: [Notion client仕様](https://developers.notion.com/guides/mcp/build-mcp-client)、[Linear MCP仕様](https://linear.app/docs/mcp)、各公式 /.well-known/oauth-authorization-server と /.well-known/oauth-protected-resource/mcp。実ユーザー認証・Tool成功・refresh交換の本番結果はPR本文に記録し、合成試験から推定しない。
