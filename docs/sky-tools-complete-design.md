## Noah / Eve接続と使用量の第一実装

[設計04 §9](structure/04-eve-noa-amc-sky.md#noah-eve-cloud) にAgent作成・接続・入力/出力・使用量・状態・保存・復旧・承認・合格条件・未決定を集約。`/noah` と既存Agent/Workを接続し、実行先未決のCloudは無効、ローカル合成試験のみ。Skyという独立systemは追加しない。

## 現在の役割：Eveでビルド、NoahでAdd（2026-11-04本人指示）

Eveは作者の目的・知識・Tool・対応機器を組み合わせてAgentをビルドし、各Agentの共通知能を提供する。Noahはビルド済みの版を作者または受取人が自分の端末に追加するストア。利用者はNoahでAgentを探し、内部のTool・MCP接続はSkyが担当する。現在の役割は[設計正本](structure/04-eve-noa-amc-sky.md)を参照する。[11月4日の役割案](../data/eve-noah-design.json)は当時の検討記録。旧path・API・保存schema・過去の受入は互換と履歴の参照として保持する。今回の変更は設計であり、runtimeの削除/移行・新料金・学習・公開の完了を意味しない。

Eve Adaptの教材生成・学習コードを追加（AI02/EVE-08/EVE-09、ROCK）。[現行実装境界](llm-evaluation-architecture.md#eve-llm-structure-training)、[入出力・台帳・停止/再開・検証手順](../toolkits/eve-model/adapt/README.md)。Tool権限・料金・製品既定を変更せず、学習・品質・実機は未受入。

## EveとNoaの仕事完遂契約（2026-11-02）

現行の役割分担と次の実装契約は [Eve仕事完遂設計](structure/04-eve-noa-amc-sky.md#eve-work-completion) を参照する。目的・利用体験・責任・入出力・状態・保存・失敗・復旧・承認・合格条件・未決定を具体化した設計初稿である。Mac追加学習候補は作成済みだが比較1/20・Pixel client→Mac 0/10で品質未受入。下記の「未学習」等の日付付き記録は当時の状態として保持する。実験用localhostと製品account/Work統合を区別し、今回の文書更新を実装・学習・実機合格にしない。

<a id="smith-local-agent-settings-rejection"></a>
## Smith Local Agentの設定不一致応答

[OSの11項目契約](rockstaros-complete-design.md#smith-local-agent-settings-rejection)を正本とし、既存library/storeの拒否をestimate/textと同じAGENT_SETTINGS_CHANGED・元status/safe message・no-storeで返す。新Tool、設定変更、実行許可、schema/価格を作らず、認証/scope→binding→runnerの順序を維持する。実route/SQLiteと合成owner/modelの8fixture・関連28を記録し、実owner UI/Provider/運転中race/wholeSMITH02は別gate。[限定採用](evidence/development-execution/smith-local-agent-settings-main-adoption.json)。

<a id="esim-attachment-async-binding"></a>
## ESIM-04 非同期attachment検証の入力結合（host限定）

1. **目的**: 署名attachmentを非同期検証するとき、最初に検査した入力・署名byte・返却値を同じsnapshotへ結び、呼出元の後続変更を混入させない。

2. **利用体験**: 既存のservice setup/導入判定を維持する。正常な同一signed fieldsは従来どおり確認でき、待機中に渡されたfactsが不一致になった場合はdispatch可否を拒否する。既存read/export権限は別判定のまま保持する。

3. **責任**: ROCKはhelper検証と既存consumerの境界、作者04 Security/Identity、service文脈03、Git統合10。EXTERNALはissuer/Providerの事実供給、JOINTは実auth・DB・issuer統合、OWNERは端末・scope・費用等の個別承認。host factsを実parent DBの現在状態へ昇格しない。

4. **入出力**: 既存ServiceAttachment閉schemaとAttachmentFacts・resolveKey・評価nowを再利用。structuredCloneした入力と独立scope配列を検査・署名byte生成・返却へ用いる。結果は同じserialized fields/signatureを持つdetachedな通常のmutable snapshotまたはnull。API引数/type・field順/domain/wireを維持する。

5. **状態**: 入力→分離snapshot→従来shape/TTL/scope/facts検査→署名byte固定→鍵解決/import/実Ed25519 verify→渡されたfactsとの再照合→snapshotまたはnull。新しい永続job/state machineは追加しない。

6. **保存**: 新DB/migration/cache/鍵/credential/原稿は追加しない。snapshotは呼出しのメモリー内だけ。既存caller/store/Brokerのauthority read-set・revision・予約/台帳は不変。

7. **失敗**: clone不能/閉schema不一致/無効署名/鍵解決・crypto失敗はnull。元入力のscope/key/fields変更は検証済snapshotへ反映されず、完了時factsがowner/device/contract/parent epoch/audience/hash/allowed scopeと不一致ならnull。再送・権限拡大・課金へfallbackしない。

8. **復旧**: 元のsigned fieldsと現在の必要factsを用いて既存判定経路から再確認する。snapshotは再利用可能なdispatch permitではなく、呼出元は既存のfresh facts取得とatomic dispatch gateを引き続き通す。中間のDB失効履歴をこのhelperだけで観測したとはしない。

9. **承認**: helper成功を本人認証/新scope/親利用権/issuer lifecycle完了/Broker予約・実行許可へ置換しない。TTL・評価now・料金/利用権・同意を延長せず、既存server最終commit fenceを維持する。

10. **合格条件**: 固定source/test/原本receipt3と独立Astra verdictの一致、元10leaf反例（aggregate込み12failを区別）、焦点15/選択setup11、独立probe、中央full type/lint/verify/design、scanner/canary、別metadata検収、head/main同SHA CIをそれぞれ記録する。返却identity差は元strict equal→field deep equalと明示alias試験で検証する。

11. **未決定の決め方**: generic issue/renew/revokeの永続化・parent DB最新失効取得・outbox/並行crash・独立retention ACL/expiry・実eSIM profile/回線/認証/Provider/請求/productionD1/実機/公開は別gate。host helper受入をwhole ESIM04または全ESIM完成へ転用しない。

[検収・Git段階](evidence/development-execution/esim-attachment-async-binding-main-adoption.json)。

<a id="eve13-pending-recovery"></a>
## EVE-13 同操作確認先の再開（限定R4）

1. **目的**: composeとEve準備仕事で、応答不明の同job/operation確認先をpage消失後も保持する。再送可能なpayloadは保存しない。

2. **利用体験**: 現在の本人で再度開き、保存済み確認先を同じIDのGETだけで照合する。未保存原稿・見積・同意は復元しない。未確認中は別の操作を開始しない。

3. **責任**: ROCKはmetadata検証・owner隔離・lock待機後の再認証・業務契約、EXTERNALはbrowser機能、JOINTは実認証browser受入、OWNERは原稿/実行/費用の個別同意。serverの認証/owner/revision/Brokerを代替しない。

4. **入出力**: version1、owner、canonical UUIDのjobId/operationId、kind(create/composition/command)、revision、SHA256 fingerprintの閉じたrecord。createはoperationId=jobId/revision0。出力は既存owner-scoped APIの読戻し。

5. **状態**: 空→明示操作前に確認先保存→応答不明/再開はGET-only→同操作witness一致とfresh owner確認で完了。404/不一致/401/保存障害は未確認を維持し、TTL削除・別ID作成・自動再送をしない。

6. **保存**: readOwnerScope/pendingOwnerStatus/openZemaPrivateStorageを再利用し、localStorageのrockstaros.eve-pending-recovery.v1:ownerへmetadataのみ保存。原文/descriptor/quote/file/credential/note/approval/実行権限は保存しない。同origin Web Locksのowner別exclusive区間でsave/clearの比較・変更・読戻しを直列化する。account-server backup/別端末同期ではない。

7. **失敗**: 無効record/extra field/digest/revision、storage拒否/書込読戻し不一致、Web Locks非対応/拒否はmutation前に停止する。lock待機後は現在の認証ownerを再取得し、最後のawait後にhandoff結合と期限を再検査する。stale ownerのPOST/私有表示、期限切れの新規create/runを許可しない。

8. **復旧**: 同job GETと保存fingerprint/witnessを照合し、clear待機後にもfresh ownerを確認して私有状態を表示する。既にcommitされた歴史的操作は現在見積が期限切れでもGET-onlyで確認できる。真に未知の送信を期限切れで消さない。

9. **承認**: 復元metadataは非信頼の確認意図であり本人性/同意/新規実行権限ではない。新規書込は既存の明示同意・現在revision・見積期限・予算/API契約を通す。追加paid/provider/model実行はない。

10. **合格条件**: 固定R4 source4/receipt4と独立Astra再検収の一致を確認する。R1保存競合、R2本人変更/期限切れの失敗履歴を保持し、独立probe・関連試験・fullverify・scanner/canary・別metadata検収・Git/head/main同SHA CIをそれぞれ記録する。

11. **未決定の決め方**: 実browserのWeb Locks/localStorageはlocalhostの合成metadata・実2tab helperで競合1成功1拒否、reload同ID保持、誤clear拒否・一致clear成功を確認済み。実認証WorkJob UI、全Eve入口、native/実機/provider/金融/公開/whole EVE-13は追加gate。unsupported browserを無lock fallbackへ変えず、利用環境と復旧手順を個別受入する。

[採用・検収の段階](evidence/development-execution/eve13-pending-recovery-main-adoption.json)。

<a id="pro-existing-job-resume"></a>
## Proの保存済み仕事lookup入口

[OSの11項目契約](rockstaros-complete-design.md#pro-existing-job-resume)に従い、既存WorkCompositionWorkspace/APIとmr-citations導線を再利用する。UUIDを固定avoado.siのjob一項目へ渡すだけで、Tool/仕事/権限/予算/同意を新設しない。本人一覧で選べるjobのGET-only復元と既存停止/成果linkを合成fixtureで確認し、実認証保存/停止/配備/Pro端末受入は分ける。100件上限外のexact GET再開は未実装。不明/他owner/認証なしでは要求本文を出さず代替作成しない。[限定採用](evidence/development-execution/pro-existing-job-resume-main-adoption.json)。

<a id="pro-private-work-entry"></a>
## Proの共通私有仕事への入口

[OSの11項目契約](rockstaros-complete-design.md#pro-private-work-entry)を正本とし、既存mr-citations/source-link ToolとWorkCompositionWorkspaceを再利用する。Proの固定linkはToolだけ選び、原稿/account/同意/実行権限を渡さない。本人/owner/revision・素材保存の別同意・同操作の応答不明照合・手順間停止/成果downloadは既存API/storeが強制。budget0は接続済みのこの処理だけで他usage/サービス/回線料金を含めない。未知時は同jobを確認し、自動再実行しない。新Tool/専用job/schema/DBやnative受入は追加せず、合成試験と本番/一般公開の残gateを[採用記録](evidence/development-execution/pro-work-entry-main-adoption.json)で分ける。

<a id="smith-saved-agent-reference"></a>
## Smithの保存Agent参照

[OSの11項目契約](rockstaros-complete-design.md#smith-saved-agent-reference)に従い、既存validatorを通るUUID/本bundle catalog exact Tool Agent id/revisionを同会話のrestore/begin/autosaveで保持しresetで消去する。既存producerのtool:<id>形式をexact catalog allowlistへ照合し、前段genericと旧UUID実効文法を維持する。R1のhyphen先頭ID受理は撤回済みでR2の独立再検収を参照する。新Tool/API/schemaやcurrent-authority許可を追加しない。期限/owner/実行同意は従来の別検査で、失敗時は保存入力を保ち自動再実行しない。合成hook/storage検収と実browser/本番/wholeunitの残条件は[採用記録](evidence/development-execution/smith-session-main-adoption.json)へ記録する。

<a id="webops03-install-compatibility"></a>
## 旧install URLの利用開始案内への接続

[OS全体の11項目契約](rockstaros-complete-design.md#webops03-install-compatibility)を正本とする。既存導線のGET/HEADだけをexact /install(/)→固定`/connect#`へ案内し、query/fragmentを最終先へ継承しない。新Tool/実行API/保存/購入許可を作らず、本人確認・適合・費用同意は既存`/connect`の契約を通す。失敗時は再読込/通常revertで復旧。限定fixtureと公開readback・未配備は[採用記録](evidence/development-execution/esim-webops-main-adoption.json)で区別する。

<a id="wallet-legacy-db-recovery-fixture"></a>
## Legacy earning ledgerのSQLite fault/reopen fixture（WALLET-02限定試験候補）

目的・体験: 新しい金融runtimeを作らず、既存Billing Workerのlegacy fixture receipt/batch処理で、応答不明・処理中断を模擬した後の同一DB再open/同key再送が重複記帳しないことを確かめる。利用対象は開発者のhost合成試験。既存memory TestD1をfile-backed reopen/fault hookへ拡張するtests/billing-worker.test.mjsだけの変更で、製品UI/Worker/API/台帳/price/鍵/migrationは変えない。主担当03、Git統合10、WLT01/WLT02/WLT04/B03/GX00文脈のWALLET-02 overlayを使う。

責任・禁止authority: ROCKは既存SQL/既存fixtureへの有限試験・snapshot照合と後処理、EXTERNALはProvider/銀行/chain/Cloudflareの実際のfinality・永続性、JOINTは同一artifactの実provider/実DB/別端末/復旧の共同受入、OWNERは本人性・契約・実資金条件と費用同意を担当する。test HMAC/legacy earning credit/payout instructionは実収益・現金・available credit・実transferや本人承認の代替ではない。default ToCはSKY_FEE_POLICY_ON_HOLDで拒否したまま、888c/domain/署名issuer/価格/秘密値を変更しない。

入力・出力・ID: 元3testと既存signature helperをそのまま使い、同じnormalized synthetic alice/monthにliteral test keysで署名したreceiptを与える。deviceA/Bは同ownerの配送ラベルで、2認証端末や契約resolverではない。receipt ID/provider_reference/execution/owner/amount/currency/evidence/payout accountの既存bindingと、applied_at/元payout・fee instruction ID・全6table snapshotを確認する。provider reference一意性を一般chain eventの二重計上防止へ拡張しない。新価格やUSD16項目を足さない。

状態・故障境界: beforeBatchはWorker receipt INSERT後・BEGIN IMMEDIATE前、afterStatementはtransaction内、afterCommitはCOMMIT後rollback catch外へ置く。前者はunapplied receiptだけが残り、11statement位置の例外ではROLLBACKしてallocation0、後者ではcommit済み1allocationが残る。いずれも同fileを新DatabaseSync handleで再openし、同key replayがexact1allocationとimmutable instruction IDへ収束し、さらにreopen/replayしてsnapshotを変えないことを試験する。想定500/409/400はassertした負例で、失敗skipへ換算しない。

保存・cleanup・retry: TestD1の元defaultはmemory/migrate trueを保持。file fixtureは既存migrationを最初のopen時に一度だけ適用し、その後migrate falseで同SQLite/WALへ接続し直す。新save schema/DB/ledger/migration/storeは作らない。test after-hookで全handleを閉じ、所有tmp directoryとDB/WAL/SHMを削除し不存在までassertする。fixture以外の保存/hold/履歴をreset/restoreしない。製品のretention/backup/実DB災害復旧は未試験で、新backup契約として扱わない。

競合・復旧・互換: 2handleの要求がBEGIN前で重なる所まで観察し、batchを明示直列化して同receiptの201/200・同owner/monthの400+488=888とgross=cost+fee+payable、後続fee0を確認する。異なるowner/amount/evidence/payout/IDsの409、currency400でsnapshot不変。default WorkerのToC holdはlegacy前後・reopen後とも保持。既存provider provenance checker/creditAllowed/Wallet/ATM/Game/AI予約は未接続のまま。これは同時write transactionやCloudflare並行・実OS crash/process killを試したものではない。退行時は通常Git revertでtest差分だけを戻し、製品データの巻戻しは行わない。

合格証拠・由来: exact test1と元receiptの独立PASS_SCOPED/mustfix0、統合23（billing旧3+新6の9を含む）23pass0fail0skip・対象lint・通常typecheck。独立6群にrollback11位置/同receipt2handle/ack loss/reopen/400+488/既存default holdを含み、件数を足して誇張しない。元失敗/skipは空、想定注入例外は別記録。元receipt5347とportable新summaryは別hash、source testだけが元reviewのbyte同一性を引き継ぐ。raw DB/log/署名素材/私有pathはGit外で、最小summary/digestだけを保存する。

未決定・次の合格条件: 実Provider/chain finality/検証済現金収益、funded available credit、2認証端末/contract正規化、Cloudflare同時処理・durability、native/共通予約/跨台帳finality/reversal/backup・本番金融は未受入。wholeWALLET-02/公開はfalse。実装不変のfixture検証を本番権限へ転用せず、各既存gateで対象/同意/予算/実環境を決めて同一条件で受け入れる。local全体verifyは未実行、最終exact PRheadのLinux実npm run verify/全CIと独立採用metadata検収が必要。

[test1hash・runtime保護・検証・残gate](evidence/development-execution/wallet-ledger-db-recovery-main-adoption.json)／[独立検収要約](evidence/development-execution/wallet-ledger-db-recovery-main-review-summary.json)。

実行: `node --experimental-strip-types --test tests/billing-worker.test.mjs tests/earning-bridge.test.mjs tests/wallet-deposit-provenance.test.mjs`。これは合成testだけで、実Provider入金や支払命令の実行を行わない。

<a id="game-creator-host-fixture"></a>
## 作者向けknown-particle host fixture CLI（GAME-01 / GM01 / AI06、DX01文脈）

目的・体験: 既存static intake→既知particle sandbox→既存save/load/replayを一つのhost CLIへ結ぶ有限サンプル。作者本人の新規導入や任意engineの実行基盤を完成扱いしない。主担当08/ROCK、Git統合10。固定sessionだけでstart/read/resume/commandし、同save bytes/digestと操作ID/版を照合する。金融完成を待たず非金融fixtureを進めるが、実交換/現実WorkJob橋は別gate。

責任・禁止authority: ROCKは既存診断/engine呼出し・file境界/保存照合/失敗復旧、EXTERNALは実engine/platform・license/provenance、JOINTは外部作者/実target/本人別保存の同一条件検証、OWNERは対象機種/権利/導入と将来の個別金融同意を担当する。固定synthetic owner/Date.now grantはfixture入力で、OS/本人認証・作者のポイント発行・Wallet実記帳/888c/交換権限へ昇格させない。productionExchangeEnabled=false/authenticatedOwnerStorageAccepted=falseを維持する。

入出力・ID・制限: sourceは既存tests/fixtures/game-sandbox-session.jsonの固定SHA0df00814だけ、adapterはparticle-fixture/1だけ。既存diagnoseGameIntakeがmanifest/package/target/grantを診断し、deniedはlock/runtime/save前に止める。callerがengine/package/rights/任意scriptを上書きしない。CLIのoperation別allowlist、既知command ID/完全payload、整数revision0〜1000と4,000,000byte save上限を強制する。通常出力のdiagnosticと別のhostProofがsession/save/state digest、revision、readback、identical retry/recovered slotとhost elapsedを返す。PIDはhostの一時比較値で本人性ではない。

状態・保存: startは既知sessionの先頭操作、readは明示保存版、resumeは明示元版から既知残操作、commandは既知次操作または完全同一retryだけを扱う。changed sameID/stale new requestは既存409、受理済み同一retryは状態不変。既存createSandbox/applySandboxCommand/saveSandbox/loadSandbox/sandboxDigestとraw save形式/版/規則を再利用する。所有mode0700のrock-game-fixture-*ディレクトリをcanonical system tmp直下に作り、既知basenameのimmutable save-N.json(mode0600)をO_EXCLで発行。新DB/store/上書きlatest pointer/台帳やsave envelopeは作らない。fileとdirectoryをfsync後、同じbytesをreopen/load/digest照合する。

file/lock安全・失敗: source/save/lockをO_NOFOLLOW|O_NONBLOCKで開き、同FD fstat/有限readでregular/nlink/owner/mode/size/timeを確認。directory FDと現inodeを照合し、symlink/FIFO/hardlink/oversize/変化を拒否する。必要flagがなければfail closed。最小exclusive lockのrelease前にもinode/deviceを照合。private same-UID fixtureという前提で、悪意ある同UID・他OSuser・分散lockへの耐性は未証明。PID再利用/live/EPERM/未知はlockを残して拒否し、他processを停止しない。

重複・中断・復旧・互換: 別process start/resumeと同一元requestのlost-ack retryは、完全一致するknown session prefix/保存slotだけを復旧する。壊れた/partial/foreign/新版・規則違いslotは自動採用/上書き/削除しない。--recover-lockは明示指定し、安全に読めた同inodeのlockでprocess.kill(pid,0)がESRCHの時だけ除去する。旧受入saveと未知partial次slotを保持し、明示read/resumeで旧版を確認してownerが調査する。失敗をreset/返金/金融操作へ結ばない。退行時は通常Git revertでこのCLI/testを戻し、再利用5ファイル・既存save版や他の保存資料を変更しない。作成したfixture一時dirはownerの管理対象で、恒久backup/retention/認証owner storeの代替ではない。

診断とhost受入: 既存diagnosticのlaunch/input/save/isolationはunverified、導入/初回/成功/復旧measurementはnullのまま。別hostProof/単一hostの合成elapsedをその空欄へ移さず、外部作者の実測やproduction成功率にしない。独立source PASS_SCOPED/mustfix0、40focus（新17+既存23）/10独立probe、統合40pass0fail0skip・対象lint/2構文/通常typecheckを記録する。EPERM、UID fault injection、inode swap、symlink/FIFO/oversize、3CLI競合、実child midwrite SIGKILL、旧save保持とpartial非自動採用を確認し、独立owned tmp28件をcleanupした。UID差はfstat注入で、実別OSuser試験ではない。元receipt9936と新portable summaryは別hash、原本log/private path/PID出力はGit外に保つ。

未決定・次の合格条件: 外部作者のfresh導入/初回成功/復旧の実測、実browser/第三者engine隔離と資源制限、本人/projectの永続保存・共通WorkJob/Zema橋、license/provenance、Pixel/Mini/Pro/native実機、個別GX交換方向/rate/同意/provider/金融は未受入。wholeGAME01/GAME02/fullSDK/公開はfalse。対象を各既存gateで決め、同一buildの別process/実target/権限/復旧証拠で閉じる。今回local全体verifyは未実行で、最終exact PRheadのLinux実npm run verify/全CIと独立採用metadata検収を必須にする。

[採用2hash・再利用5・検証・残gate](evidence/development-execution/game-creator-fixture-main-adoption.json)／[独立検収要約](evidence/development-execution/game-creator-fixture-main-review-summary.json)。

利用例（作成した一時dirを印字し、その値をPRIVATE_TEMP_DIRへ指定）:

```sh
node --input-type=module -e "import {mkdtempSync} from 'node:fs'; import {tmpdir} from 'node:os'; import {join} from 'node:path'; console.log(mkdtempSync(join(tmpdir(), 'rock-game-fixture-')))"
node --experimental-strip-types scripts/game-creator-fixture.mjs start --directory PRIVATE_TEMP_DIR
node --experimental-strip-types scripts/game-creator-fixture.mjs read --directory PRIVATE_TEMP_DIR --revision 1
node --experimental-strip-types scripts/game-creator-fixture.mjs resume --directory PRIVATE_TEMP_DIR --revision 1
```

--helpで全optionを確認できる。実Owner/任意path/任意engineへ広げない。

<a id="eve-saved-source-estimate"></a>
## Eveの保存2資料に結ぶread-only料金見積（EVE-02限定候補）

目的・体験: 既存の無料2資料付き準備jobを本人が保存・読戻しした後、「保存した資料で料金を見積もる」で任意のmodel/currency/比較上限と別の資料利用consentを選び、「見積のみ確認」を明示押下する。復元時の見積自動取得は0。見積は既存signed-rateのitemized maximum ceilingと出典を表示するだけで、比較上限の内外/未指定を承認済み予算や無料料金へ変えない。panelの出力上限は1200token固定。現在pricing execution gatefalseのままで生成・quote・reserve・approve・sendを接続しない。

責任・禁止authority: ROCKはcanonical saved-source parser、既存estimate routeへの本人/revision binding、signed-rate検証と期限/表示/競合排除を担当。EXTERNALは実Provider料金・供給・認証基盤、JOINTは同一buildのtrusted-rate数値/期限の実browserと後続の本人別実接続、OWNERは資料利用の明示選択と将来の個別費用承認を担当する。資料内のsystem/role風文字列・model結果・単なるdisplay predicate・source digestを権限や著作者/issuer proofにしない。

入出力・ID・制限: 既存POST /api/llm/estimateへprovider openai、eveSource {jobId,revision}、consent trueとmodel/currency/maximumBudgetMinor/maxOutputTokensだけを受ける排他的branchを追加。callerのraw prompt/system/agent/owner/approval指定は拒否。既存owner-scoped workStoreがsaved review/completedの無料canonical2資料+goal・plan・passed compose-check artifactの完全一致を再構成し、job/revision/builder、source/two ordered material digests、deterministic prompt digestを返す。素材名/本文/promptは返さない。元codec・28000byte request・既存output/token/金額整数境界を保持し、legacy raw-prompt見積は別互換経路として残す。

状態・失敗・期限: unavailable/invalid/idle→明示consent→single-flight estimate→current result/denial、owner/job/revision/edit/clear/cancel/disabled/unmountで結果・consentを破棄しstale callback/responseを無視する。rate awaits後の最後のowner job再読取が完全snapshot一致しなければ409。さらにそのawait後のsafe nonnegative clockでsigned card effectiveAt/元expiresAtとceiling期限を照合し、同値/超過や無効clockは503で拒否。Eve専用client decoderとrenderは未来のinteger expiryを要求し、cleanup/epoch付きdeadline timerが早過ぎるcallbackだけ残時間で再予約、期限到達時は結果を消して明示再見積を促す。自動fetchや期限延長はしない。返答後のsource更新をlockする機能や時刻同期保証ではない。

保存・privacy: 新table/migration/store/ledger/quote/予約・承認を作らずstateless/no-store。無料jobのbudget0、review/completed、原本bytes/BOM/CRLF・artifact・履歴・owner/CASを維持。consentは見積の資料利用選択で外部送信の永続承認ではない。資料/見積表示stateはpanelだけで、restore時にconsent/resultを復活させず、既存owner保存から再確認する。新しいbackup/retention対象はない。見積失敗を既存paid holdの解放や自動再送へ接続しない。

offline・復旧・互換・巻戻し: 401/403本人/scope、404他owner/欠落、400不正資料/入力、409変更/通貨曖昧、413超過、503単価不明/失効を区別し、未知/切断はunavailableと明示再確認で復旧する。numeric/free fallbackや既定単価の捏造はしない。既存paid estimate readerのover-cap拒否・省略expiry互換、final service claim/unknown hold/late usage・888c/価格設定を保持。退行時は通常Git revertでこのsource/test差分を戻し、paid hold/usage/保存jobを削除しない。

承認・証拠・履歴: 元exact10source/testの独立r2 PASS_SCOPED/mustfix0、初回統合70対象試験70pass0fail0skip・通常typecheck/productlint。初回head27874885はLinux実npmverify2873pass0fail2skipだがCodeQLのtest正規表現1件で不合格。Root明示例外によりtests/eve-text-estimate-ui.test.mjsのpaid-call否定assertionだけをpathname比較へ修正し、quote本体/subpathとquery付きtextの検出を保持・拡張した。旧test2eb27と新2f638、限定diffと失敗check121015639703を保持し、9ファイル一致・product5不変＋test1機械例外と記録する。修正後UI8試験とendpoint10例成功、独立mechanical検収と新最終head全CIは別gate。Root UIの元10hashは当時の証拠で、現在runtime5不変を根拠に限定有効とし現在10全hash一致とは呼ばない。独立19probeには旧expiry反例3を含み、合算しない。旧r1のP2（13中3失敗）、rate fixture URL/VM walker/parent child-import/lint準備失敗、localD1 sandbox EPERMと別の承認済み1再試験を履歴として残す。元receiptの旧base2bea・当時pendingと新portable要約は別hash。source候補branchは未commit10hashを維持してmain7188へ通常FF同期し、.wranglerの合成localDBは触らない。Root実loopbackでは合成57/43bytes・BOM/CRLF原本hash、同job rev1復元/consentreset/autofetch0、comparison通貨検証、明示1estimate503/unavailable・quote/text HTTP0・4幅overflow0を限定確認した。HTTP観察を全DB no-write測定や数値見積成功へ置き換えない。画像/DOM/log/素材/jobID/私有pathはGit外、最小summary/digestのみ保存する。

未決定・次の合格条件: latest main7188のSmith navと同10hashの追加local UI証拠を受領しcommit保留を解除。合成same-job/rev1 restoreでconsent false/見積disabled、390pxのEve current/nav1、text focus nav0→checkbox/離脱nav1・比較値100保持、checkbox下端442.84/button下端520.63はnav上端788より上。320/390/700/701/1280のnav数1/1/1/0/0、overflow0、combined restoreでestimate/quote/text HTTP0を確認。元old-base UIのexplicit1estimate503と別contextで、combined正常数値や実expiryの成功ではない。最終Root UI summary d3b7と旧5286を別hashで保持する。実browserのtrusted-rate数値正常/expiry countdown、認証本番account/Provider、paid generation/same-job generated artifact、実keyboard/nonzero inset/200%zoom/native/公開は未受入。fixture正常系と実UI503を別に扱い、wholeEVE-02はfalse。将来のquote/reserve/approve/sendやpaid recoveryは別契約/予算/本人gateで決める。local全体verifyは未実行、最終exact PRheadのLinux実npm run verify/all CIと独立採用metadata検収を必須にする。

[10hash・保護・検証・残gate](evidence/development-execution/eve-source-estimate-main-adoption.json)／[独立検収要約](evidence/development-execution/eve-source-estimate-main-review-summary.json)／[最小実UI要約](evidence/development-execution/eve-source-estimate-ui-summary.json)。

<a id="smith-mobile-bottom-navigation"></a>
## Smith/Eve/コミュニティーの共通mobile入口（SMITH-01限定候補）

目的・体験: Homeと既存WorkspaceShellで、幅700px以下の下部入口をSmith /#timeline・Eve /chat・コミュニティー /#communitiesの3つに揃える。701px以上は従来のdesktop/tablet導線を保つ。Homeの旧5link下部navを置き換え、既存Moreには「見つける」/#catalogと「自分のSky」/sky/agentsの2linkだけを追加する。Agentの保存済みID/revision/tool queryを変えず、原本Home全体やos-shell.cssを転用しない。

責任: ROCKは共有nav/consumer/hash/focus/listenerと既存guardの維持、EXTERNALはbrowser/CSS/deviceの機能、JOINTは同一buildの実viewport・keyboard・認証後composer検証、OWNERは既存signin/依頼/保存・実行承認を担う。静的な移動linkは本人認証・Tool実行・課金の権限を与えない。主担当05、Git統合10、既存HOME01/WEB04/SKY21/OS10とSMITH-01の限定overlayを使う。

入力・出力: usePathnameとnative hashをpure route mappingへ渡し、現在の項目をaria-currentで示す。Homeは既存panel同期とclick captureからnavigationHashを制御値として渡す。silent pushState/replaceStateでもpanelと選択を揃え、defaultPrevented/modified/new-target clickでは現在panelを変えない。Shellはhash/popstate fallbackを使い、path変更/unmountでlistenerを除去する。/chatと既存/os prefix、/sky/agentsを認識し、無関係なworkspaceにactiveを捏造しない。

状態・保存: mount/route/hash/controlled Home hash/typing/runningを表示状態として扱う。新API・ownerデータ・fetch・localStorage・DB・model/Agent状態は追加しない。新下部3linkはprefetch=false。Eveの本人gate、保存前離脱・running/stop・owner/CASは元のconsumerが保持する。runningはpointerとEnter/Spaceの既定移動を阻止するが、実active job UIの合格は別gate。

表示・失敗・復旧: 56px+safeareaの不透明nav、44px以上のtarget、label/current/focusを持つ。Homeの既存62px+safearea予約を維持し、Shellだけ同値のbottom予約を追加する。input/textarea/contenteditable focus中はCSSでnavを隠し、blurを強制せずdraft/focusを保ち、focus離脱で戻す。hidden auth親・closed details内のDOM数を可視nav数へ換算しない。route移動失敗やsignin必要時は既存page/gateへ戻し、仕事・送信・課金を自動開始しない。

互換・offline・更新復旧: 項目ID stream/eve/communitiesと既存URLを維持し、保存job/AgentのID/revision/queryを移行しない。新たな永続データ・retention・backup対象はなく、reloadで表示stateだけを再計算する。offlineのroute読込失敗は既存routerの再読込/戻るで復旧し、モデル/Tool/jobのretryや送信を起こさない。表示退行時は既知main2beaのconsumer/styleと通常Git revertによる候補差分の巻戻しを使う。旧原本archive5のHome/CSSを復旧先へ直接転用しない。

承認・由来: Rootにより最終nav置換とhash同期/guard、既存mobile Moreの静的2link例外が承認済み。原本5.sourceはsource branch53e6ed46に保存され、今回のmain向け8source/testは別byte/hashの適応である。元実装receipt、portable要約、Root実UI summaryは別hashで保存し、元receiptの当時pending表示を完了済みに書き換えない。

合格証拠: attempt1の実UIでCommunity URL/Smith active不一致を再現しattempt2で修正。attempt2でmobile保存Agent導線消失を実UIで発見しattempt3の2More linksで修正し、両失敗履歴と負例試験を保持。exact8独立code PASS_SCOPED/mustfix0、17保護領域/ファイルの再構成証明、統合53対象試験・通常typecheck・product lintを記録する。Rootの同8hashの実loopback UIではHome/Shellの320/390/700で可視nav1、701/1024/1280で0、overflow0、hash click/BackForward/Enter、入力focus保持・Agent footer・既存passkey gate・More両link到達を限定確認した。17画像/DOM等の原本はGit外で、公開するのは最小summaryとdigestのみ。

未決定・次の受入: 実softkeyboard、非ゼロ実safearea、200% text/browser zoom、認証後Jennifer composer、実running job、2owner Agent save/read/CAS UI、native/実機/公開本番は未試験。既存機種/権限/公開gateで対象buildと同条件の実測を集める。限定local UIやVM/ソース試験をこれらへ転用せず、whole SMITH-01はfalse。最終exact PRheadのLinux実npm run verify/all CIと独立採用metadata検収が必要。今回local全体verifyは未実行と明示する。

[8hash・保護・検証・残gate](evidence/development-execution/smith-bottom-navigation-main-adoption.json)／[独立検収要約](evidence/development-execution/smith-bottom-navigation-main-review-summary.json)／[最小実UI要約](evidence/development-execution/smith-bottom-navigation-ui-summary.json)。

<a id="billing-required-service-authority"></a>
## required service scopeの最終remote text claim（BILL-02限定候補）

目的・体験: 既存WorkerのROCKSTAR_SERVICE_ENTITLEMENTS_REQUIRED設定が要求するrockstaros_accessを、初期precheckだけでなく外部送信直前の同じINSERT claimで確認する。見積/予約後にscopeが失効・取消されればfetchしない。これは現ownerのgeneric service scope確認で、特定SIM/order/key/receiptへの一致を追加するものではない。

責任・承認: ROCKはtrusted runtimeEnvのpolicy転送と既存atomic claim・hold/復旧、EXTERNALは実Provider/issuer/決済根拠、JOINTは本番schema/Worker lifecycleと外部結果照合、OWNERは既存価格/上限/依頼承認を担う。client intent/bodyやmodel結果をrequired flagのauthorityにせず、設定値そのものを変更しない。新価格/schema/migration/共通contract/issuer epochや新しい権限を作らない。

入力・policy: coordinatorはserver runtimeEnv文字列trueだけをrequired、falseまたは省略を既存previewとしてdispatch await前に捕捉する。null/boolean/空文字/未知/大文字表記はdispatch前に拒否し、await中のenv変更で既に捕捉したrequiredを下げない。store直接呼出はserver-onlyのrequired/preview enumで、不正値を拒否し既存fixtureの省略previewを保持する。previewを本番service受入とは呼ばず、参照table欠落のmigration bypassにも使わない。

入出力・保存: requiredでは同じowner_user_id・status active・JSON array内のtext rockstaros_accessと、null expiryまたはinteger expires_atがMAX(host now,DB clock,persisted execution updated_at)より厳密に後であるgrantの存在を、従来の最終INSERT SELECTへ結合する。malformed/non-array JSONは空配列として権限を与えず、他owner/失効/返金/期限切れや一致scopeなしはclaim0。同ownerの有効matching grantが別の無効履歴と共存しても既存意味論に従って許可する。旧owner/input/parent/rate/body/model/currency/held pool/cap/clock、一意claimとrecurring BEFORE INSERT例外は保持する。

状態・失敗・復旧: 既知のclaim拒否はfetch0/元hold保持/unreconciled。DB/authority table/claim永続化が不明ならUNCONFIRMEDでholdを保持し、commit済みclaimの応答喪失やmarker保存失敗も自動再送しない。既存取消はunreconciled holdを解放しない。trusted fixture復旧後は残予算内の別承認requestを実行できるが、unknown既存requestを自動再送しない。claim前commitのrevoke/expiryは拒否、claim後のrevoke/parent stopは既に認可したsendを遡及停止しない。正当なpriced late usageは親を再起動せず既存一回settleで照合する。

互換・限界: policyは各attemptのserver設定で、実行ごとの永続version/issuer epochではない。意図してpreviewにしたdeploymentをrequired SQLで保護したとは扱わない。strict expiryと最大clockはstale-hostを抑えるが同期時計の真正性を証明せず、未来skewは保守的拒否を起こす。署名済みrate/予算/888c・通貨/手数料/残高の数学とschema、元recurring exception contractは不変。通常source revertは可能だがclaim/hold/usageを消して再送しない。

合格・未決定: exact4独立PASS_SCOPED/mustfix0、53対象試験（SQLite/独立Worker connections/local Miniflare D1/mock fetch）と11独立probe、旧base2負例mocksend1→候補0を範囲別に記録する。本番Workflow全lifecycle/issuer provenance/Provider/決済/production D1/実機/公開、exact original order binding/common consent revision/issuer epoch/account-month集約・BILL02全体は未受入。元receipt7a52とportable要約a2cfは別hashで、source4だけの旧reviewを公開metadata同一性へ転用しない。最終同head CI実npmverifyと独立metadata採用検収、後続の同一候補共同受入で残gateを決める。

[採用4hash・検証・残gate](evidence/development-execution/billing-service-main-adoption.json)／[callerと独立検収要約](evidence/development-execution/billing-service-main-review-summary.json)。

<a id="esim-owner-response-disclosure"></a>
## eSIM/Linux保存本文のcurrent-owner HTTP開示（限定候補）

目的・体験: public Sky Linux GETとaccept/add/run/cancel/confirmの応答で、非同期grant照合を待つ間にowner/row/revision/payloadが変わった場合、以前に読んだworkspace本文を返さない。本人の保存データ読取と新しい実行許可は別の判断とし、grant失効時も安定した本人rowの保存済み読取を実行権限へ昇格しない。

責任: ROCKは既存storeのownerResponse投影とpublic routeの直前照合・bounded ack・fail closed、EXTERNALは既存auth/grant供給、JOINTは本番resolver/session/DB/HTTPの受入、OWNERは本人sessionと既存実行同意を担う。新table/migration・ACL engine・署名attachment・issuer epochや鍵を追加しない。商品/SIM/通信/LLM料金と888c・台帳/予約の契約は変えない。

入力・出力・状態: server requestUser由来owner、既存workspace ID/row owner/revision/raw JSON payloadを選ぶ。安全な非負revisionとrow/payload両owner・既存linuxOwnerAccess.canReadを検査する。必要時の非同期liveGrant照合後、同じID/kind=workspace/owner/revisionとpayload COLLATE BINARYの完全一致を最後のSQLで要求し、そのsnapshotだけを返す。HTTP clientが渡すowner/witnessはauthorityにしない。grant照合失敗はcanExecute falseにし、安定した本人のcanReadとは分ける。

失敗・復旧: rebind/delete/stale revision/revision維持のpayload差替え/空白bytes変更、null/不正payloadや読取不明はworkspace/access nullで、cached bodyへfallbackしない。GETはterms/catalog等のawaitを先に終え、本文投影を最後のawaitにする。これはSQL時点の開示witnessで、query後の変更をlockせず、既に配布済み/缓存本文を失効させる証明ではない。

保存・ack・承認: internal get/event/workerの業務経路は分けて維持する。既知の成功commit後に最終投影が拒否/不明なら、accepted true・saved revision・workspace/access null・reconciliation refresh_requiredだけのbounded ackを返し、本文を復活させない。acceptは成功INSERT後の既知結果をexpected versionとして渡し、後続readの衝突をcommit不成立へ変えない。commit前失敗やcommit acknowledgement不明は503/unknownで成功flagにせず、同request IDの読戻しで照合する。post-read拒否だけで削除やmutation再実行を行わない。

互換・限界: existing same-owner stable read/commandは保持し、raw bytes/revisionが変われば保守的拒否。独立したretained ACL/expiry/retention-start・汎用signed attachment・parent entitlement epoch binding・session revocation/本番resolverの受入ではない。単なるready/credential/fixture/local D1と本番成功を区別する。通常source revertは可能だが保存済みrow/receipt/予約を消さない。

合格・未決定: source3は独立PASS_SCOPED/mustfix0とbyte一致。一次146tests/145pass/1既定D1skip、別local D1 1pass、12独立probe（10leaf）/78回帰と旧base7distinct負例（親group込み8Node失敗）は範囲を分け重複加算しない。SQLite＋実transpiled HTTP route＋synthetic authと、Miniflare/workerdの実store SQLを検査し、D1-hosted本番appや実resolver/account/Provider・実課金/実機・一般公開を合格にしない。元fullreceipt4035のhashを保持したportable最小receipt579fは新metadataとして別検収し、元reviewと同hashと主張しない。固定全verify/同headCI/独立採用reviewと後続共同受入で残項目を決める。

[採用3hash・検証・残gate](evidence/development-execution/esim-owner-response-main-adoption.json)／[原本hashと独立検収要約](evidence/development-execution/esim-owner-response-main-review-summary.json)。

<a id="mini02-cone-aware-search"></a>
## MINI-02有限cone-aware探索（host研究の限定候補）

目的・利用体験: 旧maxflow/pose DFSを再利用し、全候補辺のうち有限cone内と判定できた辺だけで探索する。最初のwitnessがcone外だったことを、そのpose/exit全体の不合格や解なしへ読み替えない。少ない表示部・板膜なし・上下全範囲・低眩しさの要求は保持し、このhost関数の有限宣言を製品全域達成へ縮めない。CLIとJSONの研究APIであり、新しいToolや物理出力UIではない。

責任: ROCKは厳密parse/元幾何候補/制限mask/最大流/pose DFSと保守的な状態・証人照合。EXTERNALは将来の実測光学/放射/校正根拠、JOINTは同一hardwareの観測/停止/眼安全/製造受入、OWNERは物理試験の対象/条件を担う。synthetic label/digestを測定・署名・Broker権限へ昇格しない。

入出力・上限: 3入口はserialized JSONのみ。inspectJointCandidatesは正規化入力と候補edge/indexのdigestを返し、探索しない。runJointAllocationWithEdgeMaskは元入力/candidate digestと実在一意indexを再照合し、既存辺を除く制限だけを許す。空maskでも需要は残り、幾何的に届かない辺を復活させない。runConeAwareSearchは元joint request/全出口calibrationModels/coordinateFrame/clockDomainを検査してinside edgeを内部計算する。既存128demand・6device・各4pose・全96exit・16sourceとsearchLimit1〜1024を保持。未知field/外来index/古いbinding/関数・callback・shell等の権限入力を拒否する。

状態・根拠: inside辺の全需要割当が再照合できた場合だけfinite_cone_allocation_found。校正/時計/前提が欠けるとunavailable、探索上限はunknown/search_cutoff、角度境界が残る場合は保守的unknown/angular_boundary_unresolved。全前提既知・境界なし・全pose組探索済みの不成立だけfinite_cone_allocation_impossibleで、有限宣言内の証明に限る。全宣言出口は未選択/容量0/候補なしも含め有効校正を要求する新探索規則。mask自体はcone適格性の証明ではない。

保存・失敗・復旧・承認: host同期計算のみ、network/hardware/光出力/永続state/dispatchなし。同じ正当入力は正規化digestと同結果へ収束する。未知/期限切れ/時刻・scene/profile/pose/source不一致はfail closedで、修正したデータからcandidate/modelを再取得して検査する。停止はdeclared stopConfirmedであり実停止receiptではない。元資料/研究結果は呼出側が保持する。通常source revertは可能だが原本/historical evidenceを上書きしない。

互換・明示進化: 旧runJointAllocation無maskの全JSON出力/digest/順序を保持。旧inspectFiniteConeはjoint source pinとそれに依存するresult digestだけが明示変化し、128比較でその他差異0。Rootがjoint source/cone source/cone testの3既存進化を許可。旧12guardのjoint例外をnamed evolutionとして固定し、他11と歴史receipt計18uniqueをbyte保持する。新receiptだけ4一時path参照を論理IDへ置換し、原本はGit外backup/旧hashで保持。数学/fixture/doc5bytesは独立レビューと一致し、公開receipt新hashを旧review hash一致と呼ばない。

合格・未決定: 独立PASS_SCOPED/mustfix0、関連70pass、1728有限oracle/144角度grid/120独立斜面case、legacy432＋432全出力比較は別の証拠範囲で重複加算しない。固定全verify/同headCIとreceipt4参照の採用metadata検収は別gate。実可視/低眩しさ/眼安全/連続全域/同時実viewer/独立停止/実測校正/製造・物理dispatch・MINI02全体は未受入。同一物理候補で後続共同受入とOWNER条件を決める。

[研究API詳細](avocado-mini-r5/factory-development/mini-02-cone-aware-search.md)／[採用hash・検証・4参照差分](evidence/development-execution/mini-02-cone-aware-main-adoption.json)／[独立検収の適用範囲](evidence/development-execution/mini-02-cone-aware-main-review-summary.json)。

Pro統合候補のlint互換差分: tests/pro-account-import.test.mjsの登録呼出25箇所だけにvoidを明示。実行code5ファイル・テスト本体/assertion・保存/認証/暗号契約は不変。旧dd10 Linux lint25失敗とlocal listen EPERMを別々に保持し、新testhashの独立検収/同headCIは未完了。

<a id="pro-account-original-archive"></a>
## Pro原本の私有account archive（PRO-01限定候補）

目的・体験: `/account/import/pro`で本人が選んだ既存Pro exportをlocal previewし、保存先accountの確認と別の保存同意を経て、原本を既存Eve暗号化履歴へ保管する。全bytesとSHA256の一致を読戻してから元fileとしてdownloadする。既存Pro local preview/exportを再利用し、旧checkedはlegacy provenance/draftであり仕事の完了や実行権限ではない。

責任: ROCKはcodec・同意/owner UI・既存handler/storeへのadapterと照合、EXTERNALは既存hosting/auth供給、JOINTは実account/browser/配備先DBの受入、OWNERはfile選択・保存先確認・保存同意を担う。既存eveHistoryStoreと暗号化/owner binding/keyringを再利用し、新table/migration・暗号engine・鍵生成、WorkJob/model/Tool自動実行を追加しない。

入出力・上限: `pro-local-import/1`の選択fileをUTF-8で検査し、最大262,144 bytes、名前255文字以内でpath区切り/制御文字/不正surrogate/末尾dot・spaceを拒否。BOMはparse時のみ除き、元bytes・名前・full file SHAと既存content digest/operationIdを別々に保持する。Base64を3,000文字chunk、manifest1＋part最大117の計118messageへ固定IDで保存する。POST body400,000 bytes以下・1回最大16messageの既存CAS、最大file8writes。読戻しは既存100件pageを跨いで同revisionを再確認し、全bytesを再構成/検査して返す。

状態・保存・承認: requestUserだけを本人authorityとし、same-origin POST・ownerScopeとopaque Eve binding・正確なfield/expectedRevision/明示consentを要求する。owner+operationIdからarchive IDを決め、filename/bytes/digest変更や既存part差異を競合として拒否。missing/partial/completeを区別し、completeも原文fullSHA/bytesを照合する。暗号化履歴はremember false/ready/outcome null、実行jobを生成しない。既存keyring未設定はunavailableで、準備状態を実account受入へ昇格しない。

失敗・復旧: 応答喪失/UNKNOWNは後続書込みを止め、同一IDのGET成功と新しい同意後だけ残partを続行する。cancelはローカル継続意図を破棄し、既にcommitした暗号化partを全損/rollbackと呼ばない。削除済みhistoryはtombstoneを尊重する。他clientの変更/競合を上書きせずfalse completeにしない。blur/hiddenは同期DOM maskとcurrent intent失効、focus/visibleの本人再確認まで私有情報とsave/downloadを拒否する。同じownerは成功再確認後に復旧し、変更owner/unauthorizedは旧原文/同意/receiptを破棄。旧200/401/OWNER_CHANGED、遅延file/GET、unmount後callbackで新owner状態を消したり復活させない。

privacy・互換・復旧: 選択前にuploadせず、raw bytes/keyring/logをGitやURL/global storageへ置かない。元fileを本人が保管し、partialと保存済み範囲を示す。source revertでUI/API追加を戻せるが既存暗号化historyを消さない。既存Eve/chat/WorkJob/料金/権限は維持する。

合格・未決定: attempt2 exact6独立PASS_SCOPED/mustfix0。旧P1/P2の2反例検出と新13独立probe/46回帰、一次関連69passは重複加算しない。一次履歴の誤記は旧56/14 newと現69/27 newを原本hash付きで訂正し、6source不変。workerの生成module欠落3TS2307は失敗として保持し、統合は正規main pretypecheckで型検査成功、実原稿copy/手書stub無し。証拠はsynthetic UI lifecycle＋実handler/codec/file-backed SQLiteで、実browser/account認証、native/全移行・実機、モデル/Tool/Provider/課金・公開・PRO01全体は未受入。同候補全verify/CI/別metadata検収と後続共同受入で残項目を決める。

[exact6・検証・残gate](evidence/development-execution/pro-account-import-main-adoption.json)／[独立検収・履歴訂正要約](evidence/development-execution/pro-account-import-review-summary.json)。

<a id="eve-text-preparation"></a>
## Eveの資料付き依頼保存（EVE-02 / attempt2限定候補）

目的・利用体験: `/os/eve/remix`で2つの手元の文章とgoalを確認し、資料付き依頼を既存composition jobへ保存する。画面は「保存する準備」と「生成した草稿ではない」を区別し、モデル生成は未対応と表示する。既存compose-checkによる無料の形式検査だけを行い、保存成功から生成能力を推定しない。

責任: ROCKは入力codec・owner別UI・既存workflow/API/storeへの接続と照合、EXTERNALは将来のモデル等の根拠、JOINTは実browser/HTTPと配備先DBでの受入、OWNERは原文選択と保存同意を担う。新Tool、schema、Provider、usage/課金や外部実行権限は追加しない。表示判定isEveTextPlanは権限判定ではない。

入出力・上限: 手入力または選択したUTF-8ファイルを正確に2つ、名前160文字以内・素材合計8,000 JavaScript文字単位・goal500文字以内、選択fileは各48,000 bytes以内。BOM/CRLF/Unicodeを保持し、HT/LF/CR以外のC0とDEL、無効UTF-8、未知fieldや上限超過を拒否する。制御文字を削って成功扱いしない。versioned JSONのschema/materials/goalを既存source上限と80,000-byte run request上限内で保存し、0JPY/compose-check1手順のplanと同じ原文artifactを出力する。

状態・保存: 既存owner session/scope・job ID・revision・command ID/fingerprintを使用する。計画create時のsourceはnullで、素材保存の同意を伴う最初の成功runを原文固定境界とする。同一jobのGETでowner・source・artifactが一致してから保存確認を表示する。素材変更を別本文の同一commandへ昇格させず、cancel後rerunを拒否し、取消は保存済み原文/downloadを残す。明示erase後は古い応答で原文を復活させない。

失敗・復旧: 応答不明ではjob/command/pendingを保持し、一覧100件外でも既知IDのexact GETで照合する。reloadは実行しない。異なるownerの結果を隠し、元ownerで同一jobへ戻る。unknownなcancelをモデル停止receiptにしない。file読込は同期世代と現在の入力identityで、編集・再選択・空選択取消・owner/job切替・unmount後の古いcallbackを拒否し、新しい読込のloadingを解除させない。

承認・privacy・互換: 原文保存は明示同意と既存workflow遷移を通す。未保存原文はowner別tab memoryと離脱保護だけで、URLにはjob IDのみを置き、raw draft/global storageへ保存しない。tab破棄で未保存入力は失われる。既存compose経路・core schema/engine・料金を保持し、通常source revertで戻せるが保存済みjobを消さない。

合格・未決定: attempt2のexact6独立PASS_SCOPED/mustfix0、旧2P2反例を保持した8独立probe/47focusedと一次関連71passは重複加算しない。証拠はpure codec・VM UI/captured closure/deferred-file・実handlerとSQLite/synthetic authに限定する。今回main基点の関連71passは、全verify/同headCI/別metadata採用検収とは別gate。実browser scheduling/live HTTP、semantic Remix/LLM、durable外部効果claim/usage/paid実行、実機/全OS/一般公開・EVE02全体は未受入。残項目は各同一候補の共同受入で決める。

[exact6・検証・残gate](evidence/development-execution/eve-text-job-main-adoption.json)／[独立検収要約](evidence/development-execution/eve-text-job-review-summary.json)。

同4pathのrecurring互換delta: 同INSERTの既存0021 triggerで拒否例外を維持し、既知拒否と保存不明を区別。局所40pass、新hash独立再検収/全verify/CI待ち。



## Billing最終send claimの限定採用

[Billingの11項目契約](sky-billing.md#billing-final-send-claim)で、current parent/rate/time/held cap/ownerと既存opt-in recurringを同じ最終INSERT SELECTへ固定する。拒否/不明時はno-send/元hold維持、既存late usageと一回settleを保持。新migration/料金/Wallet/888c変更なし。共通authority・issuer epoch/consent revision adapterと本番D1/実Providerは未受入。[exact4採用証拠](evidence/development-execution/billing-final-send-main-adoption.json)。ROCK実装、EXTERNAL根拠、JOINT本番受入、OWNER同意/費用の分界を維持する。

<a id="esim-runtime-commit-authority"></a>

初回activateSetupも同じ権限fenceへ接続する。setup/liveGrantの読戻しとgrant期限（新windowを足す時はissuer期限も）を実commit時刻で同一batch再検査し、最初のserviceStartAt/windowとworkspace CASを原子的に保存する。失効/競合は副作用0、明示修復後は同workspaceでonce、既開始retryは既存no-write扱い。新API/schema/価格/Toolは追加しない。[固定候補・検収・Git段階](evidence/development-execution/esim-webops-main-adoption.json)。本番D1/Provider/実機/金融/whole unitは別gate。
## 既存Linux/eSIMの保存時authorityと保持

[OS全体契約](rockstaros-complete-design.md#esim-runtime-commit-authority)の11項目に従い、既存add/run/claim/heartbeatは同一D1 batchで本人/利用権/setup/catalog/latest review/expiryとworkspace CASを再照合する。否定/変更時は予約/仕事/lease/receiptを増やさず、同じrequest/digestは再課金せず保持。通常POSTへworkerやclient trustを渡さない。ROCKはAPI/store、EXTERNALはauthorityの根拠、JOINTは本番D1/実HTTP、OWNERは同意/費用。既存owner sessionのread/exportと実行可否を分け、独立retention ACL/期限や汎用attachment/実Provider・収納を受入済みにしない。新Tool/catalog/料金を作らず既存888c/late usageを保持する。

検証・失敗復旧・上限・保存・互換・承認・未決定は同契約と[採用証拠](evidence/development-execution/esim-runtime-main-adoption.json)へ集約。canonical review矛盾とpackage最新世代の否定は古いpositiveへfallbackせず、既存reviewerの明示回復と全入力再照合で復旧する。

<a id="pixel-worker-diagnostic-adapter"></a>
## Pixel runner診断とMini有限検査の境界

owner診断の読込は[共通OS契約](rockstaros-complete-design.md#pixel-main-worker-diagnostics)の既存直接open/ENOENT時のみ排他作成・同一fd/37byte上限・publish前inode確認に従う。旧High失敗を保持し、新hashのCodeQL/独立検収前にmergeしない。Toolの入出力/権限や停止・成功routingは拡張しない。

既存端末内文章実行は[OS契約の11項目](rockstaros-complete-design.md#pixel-main-worker-diagnostics)の目的/体験/責任・入出力/限度・状態/失敗・私有保存/削除・offline/重複・互換/revert・権限/承認・host/Linux/Pixel別合格・未決定に従う。launcherは8KiB evidence-onlyを追加し、manager公開action/loopback認証/model allowlist/prepare/stop/service lifecycleは保持。診断欠落や旧実機成功を新artifactの成功にしない。ROCK実装、EXTERNAL kernel、JOINT同一候補受入、OWNER導入/費用の分界を維持し、cache/native accountは別batch。

Miniは[finite-cone attempt2契約](rockstaros-avocado-mini-complete-design.md#mini02-finite-cone-inspection)のpure host検査を別scopeで保存。新catalog/Tool権限/発光APIなし。独立r2は合成witnessの有限数値検査だけの合格で、runtime独立review・Linux/Pixel・実光学/低眩しさ/MINI02全体は別gate。

## MINI-02有限joint-allocationの境界

[詳細契約](rockstaros-avocado-mini-complete-design.md#mini02-finite-joint-allocation)に目的/体験/責任/入出力/状態/保存/失敗復旧/承認/合格/未決定を結ぶ。純host研究のみでTool catalogや実行APIは増やさない。synthetic stop宣言やfinite flow証人を本人権限・物理停止・可視/低眩しさ・全域/実viewer/製造合格にしない。

## MINI-02 host研究の権限境界

[目的・体験・責任・入出力・状態・保存・失敗復旧・承認・合格・未決定](rockstaros-avocado-mini-complete-design.md#mini02-finite-optical-study)に従う。catalog Tool/汎用実行API/発光や人体操作を追加せず、幾何sample成功を物理・低眩しさ・全域・同時viewer合格へ昇格させない。

## Game静的導入診断とclient接続のmain採用

[目的・体験・責任・入出力・状態・保存・失敗/復旧・承認・合格・未決定](rockstaros-complete-design.md#reviewed-client-game-subsets)に従う。追加catalog Tool、汎用shell、実engine adapter、金融exchangeは有効にしない。Game診断の候補を権限/隔離/起動/保存成功へ換算せず、Smith参照は既存main /chatを保持する。

## Service契約検証とWallet proposalの接続境界（2026-10-24）

既存Sky/OS契約のpure helperを採用する。catalog Toolや新しい実行APIは追加しない。[目的・体験・責任・入出力・状態・保存・失敗/復旧・承認・合格・未決定](rockstaros-complete-design.md#reviewed-service-contracts)に従う。canDispatch/defined/confirmed_candidateをTool成功や記帳許可に昇格させず、同意・上限・Broker atomic recheck・実provider/実機を別gateにする。料金版・main140USD案・Root16USD既存terms・888c既存fee policyの由来を保持し、新課金を選択しない。

2026-10-17本人指示: Skyは、みんなが使いたい能力を持ち寄り、ソフト・機器・家具・建築へ追加・交換するaddプラグインの入口。機能・作者・接続先を固定せず、公式専用枠を設けない。「公式」を必須条件や自動選択の優遇理由にしない。LLM/Agent/Tool/recipe/表示/host adapterは各能力契約で接続する。作者・版・互換・権限・費用・検証実績を共通条件で扱い、Pixel固定catalogは検証範囲として区別する。[目的・体験・責任・保存・状態・復旧・承認・未実行受入](sky-mcp-architecture.md#使いたいものを追加するaddプラグイン基盤)。

## 共通サービス体験と状態の読み分け

Sky 140の月次timerと既存Remote LLM/A2A予約・送信gateをopt-in Sandbox契約へ接続。Cloud usageの既存精算→100 USD枠表示・上限拒否も接続（合成受入、実Cloudは無料接続先未確認）。本番課金は無効。[契約・保存・停止復旧・未受入](sky-billing.md#sky-140の月次自動請求とagent停止復旧sandbox)。
2026-10-16: 米国向けSky 140（月額140 USD・利用枠100 USD）の設計条件を本人が確定。契約同意・継続回収・未払い制限・復旧を[米国向け契約請求](sky-billing.md#米国向けの契約に基づく月次請求)へ対応。契約stateとProvider入金と実行権限を分け、自動回収/停止の本番受入は未完。

Cloud確定usageの取込とStripe test adapterを追加。合成usage 1 USDのStripe sandbox請求・テスト決済・署名通知・Sky paid再取得は受入済み。実Cloud実行は接続/予算待ち。[責任・状態・失敗復旧と受入](sky-billing.md#cloud使用量とstripe-test接続)。本番課金は無効。

2026-10-15実装追補: Sky単体の出典整理Agent→月次請求のlocal fixtureを追加。既存workflow/work_jobsを再利用し、模擬料金/入金はsandbox専用。実Providerと本番課金は未受入。[起動・保存・失敗/復旧・検証・残条件](sky-billing.md#sky単体の月次請求ローカル実装2026-10-15)。

2026-10-15確定: RockstarOSはJennifer・Sky・Zemaを統合し、各サービスは単体でも利用できる。Sky単体でAgentの選択・接続・実行・usage計測・月次請求・入金確認まで成立させ、Jennifer/Zema/native OS/Mini/SIMを必須にしない。Zemaは同じ明細を参照する。[責任・保存・復旧・独立利用の受入](sky-billing.md)は設計であり、本番課金受入ではない。

サービス全体の目的、Sky/Zema/OSと各製品の責任、入出力、状態、保存、失敗・復旧、承認、受入と未決定の決め方を[統合基本設計](service-design/README.md)へ整理した。個々のToolの詳細は本書を維持する。`catalogStatus`・`connectionStatus`・本人条件を満たす実行可能性・受入環境を別に説明し、catalogのreadyからcredential設定/実行/本番合格を推測しない。これらの分類は説明の契約で、新schemaへ移行済みとは扱わない。現在の無料account入口と料金設計は最新baselineを優先する。5大学/Fitness等の元dirty候補はmainと別受入。Jenniferは利用者の統括窓口、Zemaは裏側systemとして[JenniferのGit正本](https://github.com/k999ln/rock/blob/3349c2475468443bc7ecd94a4e3782343f514a8f/docs/jennifer-coordination.md)を継承する。PR #113のsourceはmain `01d2e418`へ統合済み。公開/真正review/Providerは別受入で、新しいcatalog Toolは登録していない。

## ソフト・家具・建築へ開くマーケットプレイスとハブ

2026-10-15の本人指示でSkyはAgent/LLMのマーケットプレイス兼ハブを製品の中心定義とする。RockstarOS以外のapp/Web/機器/家具/インテリア/建築へ、共通の能力宣言と本人/データ/費用/停止契約で接続する。Miniは空間の任意host、Pixelは第一者端末、Pro/cloudは選べる計算先。ソファー例は実センサー→荷重adapter→Sky→有効性/本人確認→ヘルスケアAgentの記録/傾向表示とし、計測・校正・共有同意を分ける。[詳細・責任・未実行SF01〜05](sky-mcp-architecture.md#家具建築まで開くskyの融合)を参照。catalog掲載や製品名だけで実機接続・健康計測・協業契約の成立にしない。

## Skyが受け持つmodel・Agent・実行先の選択

### 本人が作る担当の能力照合とSDK Tool

Eveの回答を明示選択して編集可能な担当案へ取り込み、既存の本人別APIで確認保存する。Skyの追加済みmodel/dataset/spaceは本人・local版・metadata digestを照合してから未送信入力へ明示読込し、送信前にも再確認する。Agentには元回答hashと任意の保存元pinを本人確認履歴として保持する。履歴を実モデル応答・安全性・権限の証明としない。 必要能力・permission/scopeの明示、実Tool選択、一回承認は引き続き別の既存gate。[出典・保存・失敗/復旧・11項目契約](rockstaros-complete-design.md#選んだ出典とeve回答から担当を保存する)。

SDK 0.1.5候補は通常のpack時にdist入口を生成し、Studioと作者雛形を同版へ揃える。旧0.1.3/0.1.4 archiveは保持する。作者がsampleのimportをpackage入口に変更した合成localhost・offline試験でdist経由を検証し、元の同梱sampleはsourceを相対参照する。--ignore-scripts時は自動build保証外。宣言は権限・安全・実料金の保証ではなく、実Provider・実機・registry公開は未受入。

Eveの担当設定に、本人が編集する必要入力・成果・Package・実行先を任意の版付き項目として追加する。SmithはverifiedなPackageと入出力schema、接続されたPC Tool、利用権表示を照合し、不足・未確認を区別する。宣言と候補表示は実行許可ではない。旧担当の編集では新しい能力項目を保持し、版競合時は書き換えない。 既存の対象物attachment（対象名・希望入出力）も同じ担当に保持し、旧設定画面の省略で消去しない。これは希望条件であり、Smithが実接続や権限の保証と扱わない。 ConnectorのTool申告は有限の観測期限を持ち、本人は対象・版・観測時刻と期限を確認する。失効・変更・時計逆行・再観測失敗は未確認とし、実行を自動再送しない。

必要入力にないToolの必須入力は不足、入出力schemaの不明は未確認とし、明示された空object schemaと区別する。schemaの型・必須項目を本人が確認して画面を進める。本人・担当版・要件・Package・期限に結ぶローカル確認は取消・編集で失効し、取消後の再確認では古い非同期遷移を再開しない。本人が構造化して指定した入出力型・能力ID・許容permission/scope・接続先をPackageと実Tool双方の宣言に照合する。宣言の欠落は未確認、矛盾は不足とし、begin・claimでも再確認する。旧clientからの条件消失を防ぎ、自然文は解釈しない。宣言照合は実行承認でも安全性保証でもない。[試験・独立検収](evidence/development-execution/smith-schema-confirmation.json)／[能力条件の独立検収・試験](evidence/development-execution/smith-declared-capability-matching.json)。

実行時は対象Agent/job/入力/Toolの版を記録し、一回だけ本人承認を受ける。Connectorは実際のschema digest・free申告・transportと仕事側の短命claimを照合する。停止がclaimに先行した場合は実行を拒否し、claimが先の場合は停止未確認として扱う。結果は同じ仕事のclient観測として保存し、Tool成功のreceiptや費用確定に置き換えない。SDK 0.1.4の配布archiveから展開した`examples/line-counter.mjs`の二つの決定的処理は、本人指定能力と版付き宣言を照合するSDK追加例である。catalog審査や一般Toolの安全性の証拠ではない。[証拠](evidence/development-execution/sdk-declared-example.json)。 配布CLIから隔離workspaceを作り、同archiveのsampleを明示追加して同じConnector・job・mii・export builderへ接続する合成試験も設ける。package manager導入・実UI export・公開・実Providerは別に検証する。[候補証拠](evidence/development-execution/sdk-author-workspace-integration.json)。

作成時確認付き新jobは、本人・担当版・Package・Connector承認・Tool/入力digestと提供者の未検証料金申告を実行直前のsnapshotとして既存attemptへ保存し、beginとclaimで照合する。元の作成時確認は変更せず、差分は履歴と本人exportで表示する。旧jobは旧形式を維持して未記録と扱い、新jobでは旧形式による省略を拒否する。snapshotは権限・料金確定・Tool成功の証明ではない。[証拠](evidence/development-execution/execution-review-history.json)。

miiからの合成文章も同じrunnerへ渡し、観測だけでprepare・本人承認・claimを省略しない。入力や実行先の変更時に旧runnerの非同期処理も世代照合で拒否する。既に送信済みの処理は同じjobへ照合し、物理停止とは区別する。

<a id="work-tool-package-authority-fixture"></a>
#### Package権限参照とjob CASのfixture契約（本番未接続）

目的・体験: 将来の承認済み操作が保存した本人/契約/Package/manifest/権限版を維持し、別契約や新しい権限版を古い仕事へ借用しない。これはhost整合試験で、通常account/eSIMを使える機能ではない。

責任・入出力: ROCK/O5（SMITH-02・SKY07・SKY21）は`lib/work-tool-package-authority-contract.ts`の9項目parserと固定parameterized SQLを管理する。入力はschema、authorityId/revision、ownerUserId、issuerId/claimId/offerId、packageKey/manifestSha256。fixture jobの`toolPackageAuthorityReference`へ同じ9項目を保存し、SQL自体が型/過不足・row owner・操作Package pinsを同じ`UPDATE work_jobs`内で照合する。出力はEXISTS条件とbindingsまたはnullで、認証済みowner/id/revision・active/pendingのCASは呼出側が別途維持する。このslotは本番WorkJob schemaへ追加していない。

状態・保存: active/revoked/supersededと期限、正のsafe revisionをfixture SQLiteへ保存し、close/reopenを検査する。`tests/fixtures/work-tool-package-authority.sql`だけに表を定義し、本番migration・発行/更新/失効APIはない。rootは`unbound_fixture_only`で、本番の発行主体/信頼証明は未確定。

失敗・復旧: owner、契約、Package、manifest、権限版の不一致、失効/期限切れ/削除、取消、既存claimは同じSQL更新を失敗させる。authority ID/revisionが同じでも、差し替えた契約を保存済みjobへ借用させない。旧WorkJobの読取り/取消を維持し、参照のないjobへのfixture claimを拒否する。照合不能を新しいjobや再送で解消せず、元のjobを読む。

承認・合格条件・未決: SQL一致は発行者の正当性、本人認証、service scope/session、Agent/Package review、Connectorの一回承認、価格/予算、実Tool成功を証明しない。元32試験で見逃した契約借用を再現し、修正後35fixture（型/9項目・DB再open・取消/再送・旧job）を確認する。実concurrent D1、認証UI/Connector/Provider/課金は未受入。正当な発行/更新/失効主体とoffer→Package pinの証明、現在の信頼revisionとの原子的接続を別設計・独立検収で決めるまで本番gateを開かない。[証拠](evidence/development-execution/smith-mcp-package-authority-contract.json)。

miiからの合成文章も同じrunnerへ渡し、観測だけでprepare・本人承認・claimを省略しない。入力や実行先の変更時に旧runnerの非同期処理も世代照合で拒否する。既に送信済みの処理は同じjobへ照合し、物理停止とは区別する。

有限範囲は本人設定済みのloopback local-previewと合成Tool。実account/eSIMの権限・有料Toolの見積/予約/usage・外部Providerと実機は未受入。別owner・期限切れ・旧版・schema変更・失効・取消競合・不明応答を拒否または未確認とする。詳細は[共通契約](service-design/02-system-contracts.md#eve-smith-miiの同じ仕事)。

本人の2026-10-15指示により、Skyはcloud Agentと導入したlocal LLMの双方を選ぶ入口とする。modelの推論先とAgent runnerを区別し、端末内/cloud/明示した工程ごとの組合せ、必要な導入・接続・データ送信・費用・準備状態を示す。Zemaは選んだ経路の仕事/成果/費用を保持し、Brokerは権限/予算/承認を強制する。使えない時の自動fallbackは行わず選び直す。[詳細契約・現在地・未実行SC01〜05](llm-evaluation-architecture.md#skyでmodelとagent実行先を選ぶ)に従い、6 adapterの定義と本番接続を区別する。

## 携帯を持たない制作を既存Toolへ接続する

[制作と対話の契約](service-design/01-service-experience.md#携帯を持たずpcや対象物の前にもいない制作体験)に従い、Skyは入力面から独立して対応する制作/計算/引渡し能力を選ぶ。新たなcatalog Toolや任意shell/設備操作APIはここで登録しない。既存四状態Jobと版付き成果を使い、製作先の能力/schema/確定版/宛先/見積/本人承認/結果不明照合を個別に受け入れる。未接続なら保存済み案から待機・再開する。

# Sky／Zema／全Tool詳細設計

版: 1.2 / 2026-09-27
対象: Skyにある16件のready Tool、22件の導入候補、native開発Tool、Tool追加基盤。

この文書は、Tool名の一覧ではなく、各Toolについて「誰が何を入力し、どこで動き、何を保存し、どこから外部作用になり、何をもって完了とするか」を同じ形で説明する。カタログの機械可読正本は`lib/catalog.ts`。この文書とカタログの欠落は`npm run design:check`で検出する。

## 会話図解 · Visual Scribe

2026-10-15の本人指示「話した内容を自動的に図解するシステムをSkyに追加」により、`visual-scribe`をready Toolとして追加する。初版は貼付けまたはUTF-8 txt入力を空行ごとの段落へ分け、発言を短く区切る決定的ルールでフロー図を表示する。モデル推論や外部送信を伴う意味要約、リアルタイム音声文字起こし、継続保存は本版に含めない。

| 必須項目 | 契約 |
| --- | --- |
| 目的・利用者 | 会話・面談・考えを文字にした利用者が、段落ごとの話の流れを見て確認・共有できるようにする。 |
| 端から端の体験 | SkyでToolを選ぶ→会話を貼るかtxtを開く→入力中に段落別フローを自動生成→段落を切替→元の発言と照合→全段落をテキストコピーまたは現在の図をSVG保存する。 |
| 責任・禁止権限 | ROCK/O5がcatalog、有限ルール、描画、持出しを担当。事実認定、話者の意図・因果の推論、議事録の承認、外部送信、音声取得、保存済み成果の主張を行わない。 |
| 入出力・版・上限 | 入力は最大50,000文字・50段落のUTF-8 text。出力は`sky.conversation-diagram/1`、各段落の見出し、最大6 node、元段落、警告。node種別は話題・問い・背景・理由・転換・判断・展開・着地。 |
| 状態と失敗 | 空入力は待機、入力中は同期的に再生成、上限超過・非UTF-8 fileは入力を保持して明示エラー、copy/download失敗は図を失わず通知する。 |
| 保存・保持・削除・backup | 入力と結果はReact page memoryのみ。サーバー、localStorage、Cookie、analyticsへ本文を保存しない。clear・再読込・tab終了で消え、backup・別端末再開はない。downloadしたSVGは本人の端末管理。 |
| offline・retry・重複・不明結果 | 初回bundle取得後の処理はネットワーク不要。同じ入力は同じJSONと図へ収束する。copy/downloadは外部作用を再送せず、失敗時は同じ画面から本人が再操作する。 |
| 更新・互換・rollback・復旧 | schema版とcatalog IDを固定し、renderer更新時も元段落を保持する。停止時はcatalog entry・route・実装・件数文書を同じ版で戻す。将来保存機能を足す場合も初版の非保存を暗黙に変更しない。 |
| safety・privacy・承認 | HTMLを実行せずReact textとXML escape済みSVGとして描画する。図は発言の表現であり事実確認済みではない。外部送信・費用・購入・実行権を作らないため追加承認は不要。共有前に元段落との照合を促す。 |
| 受入環境・証拠 | parser、50,000文字拒否、段落分割、6 node上限、XML escape、catalog 38件とbrowser-processing分類をhost試験し、typecheck・lint・buildを確認する。公開Site、mobile実機、SVG download完了、音声入力は別受入。 |
| 未決定・決め方 | リアルタイム音声、speaker/timecode、意味beat、編集・merge、本人別保存、AI図解は未決定。faster-whisperやcloud modelをready扱いせず、送信範囲・料金・取消・出典span・重複防止を別の本人指示と受入試験で決める。 |

## Sky Compute Grid — 固定lotの分散計算供給

2026-10-10、利用者の明示指示により、未使用Androidの余剰計算を需要へmatchingする`GRID01`を追加した。これはcatalogの任意Toolではなく、Skyの供給・実行・検証・精算を結ぶplatform serviceである。初期SKUはpublic/synthetic text embedding、Android arm64、充電・idle・unmetered・thermal none/light、固定runtime/model/tokenizer、verified lot単価に限定する。任意code、個人情報、秘密、exact location／owner identity公開、無断cloud fallback、未検証Wallet収益を禁止する。

2026-10-11: leaseの完全な条件と時刻をIDへ固定し、order・入力・予算との照合と、同じleaseのverified usageだけを精算候補へ渡す検査を追加した。receipt IDを変えた再送でも精算keyは変わらない。永続台帳の重複拒否・実精算は未実装。

host fixtureは`CapacityOffer → ComputeOrder → ComputeLease → ComputeReceipt → verified usage → service-credit hold`を再現する。`/sky/compute-grid`と`GET /api/sky/compute-grid/demo`は合成fixtureの可視化で、実端末dispatch、実需要、production storage、実課金・払出しではない。責任、入出力、状態、保存、retry、compatibility、安全、受入、未決事項の11項目は[専用設計](sky-compute-grid.md)を正本とする。

## Material Invention — 物質候補の机上比較

`rockstar-material-invention`はSkyからZemaへ開く研究用sandbox。由来・lot・比率・工程を入力し、候補と不足条件を比較して本人用仕事へ保存・復旧する。保存済み入力から同じdigestの候補を再生成する。外部simulation、ラボ、物理実験、装置操作、性能・特許性判定は未接続。合成サンプルを実データの仕事完了へ昇格しない。

責任はROCK/O5、追跡はMAT03。入出力、状態、保存、本人分離、失敗、再送、復旧、承認、合格条件、残る判断の正本は[Material CoreのWeb接続](material-invention-core.md#sky--zemaの机上比較と本人用保存)。実装は`lib/material-study.ts`、`app/api/material-invention/route.ts`、`components/material-invention-workspace.tsx`。既存`work_jobs`と`lib/workflow.ts`を使い、サーバー保存の前に入力送信を明示する。

Materialとメルカリの保存結果が不明な間は入力と記録IDを元owner別の画面内memoryに保持し、同じタブのリンク移動を止める。本人不明・別ownerでは入力を隠し、元ownerでのみ復元・再確認・明示解除する。遅い応答と古い解除handlerは、新しい本人・保留操作へ反映しない。成功応答も既存データと照合し、不完全な候補・planを表示や保存成功へ進めない。別タブのサインインとexportは利用できる。401で旧一覧を隠し、認証復帰後に本人の一覧を読戻す。遅い旧GETで認証切れを解除しない。Materialの未完成JSON・名前も既知の保存時点との差分で離脱から保護し、現在の入力snapshotに限って明示破棄できる。匿名local draftと別ownerへの退避も含み、空入力では移動を妨げない。タブ終了・crashをまたぐ永続復旧は未受入。

## SPIDER — Skyのセキュリティ検査

2026-10-09、利用者の「skyでしたい」を受けて `rockstar-spider` を追加。既存SYS15 / H1の割当とROCK責任を継続する。`ready`は以下のブラウザ内機能の実装範囲で、公開配備・全端末保護の受入ではない。

| 必須項目 | 契約 |
| --- | --- |
| 目的・利用者 | Sky利用者が送信や共有の前にコード・テキスト内の秘密／個人情報／危険処理の候補を確認する。 |
| 利用体験 | SkyでSPIDERを検索→商品説明→Zemaで開く→入力／UTF-8ファイル選択→明示検査→該当行・理由・対処→編集・再検査→任意のmetadata JSONダウンロード。クモは検査中に動き、候補があれば色を変える。 |
| 責任・禁止権限 | 既存 `toolkits/spider-guard/program-inspector.mjs` と検出器を再利用。入力を実行しない。root、全端末走査、他アプリ通信遮断、任意URL取得、外部修復権限を持たない。既存native guardは別機能として保持。 |
| 入出力・版・上限 | `javascript` / `python` / `text`、64 KiB、2,000行、最大100 finding。report schemaVersion 1。専用Web Workerへ渡し4秒で停止。Workerはprivate dedicated channelのtrusted event（empty origin/null source）と非負safe integer ID・文字列source・3言語allowlistを検証し、不正messageを反射しない。検出器のmask書込は数値添字に限定する。UTF-8不正・NULを持つfileは読み込まず元入力を保持。CRLF／CRはtextareaと同じLFへ正規化し、findingの行番号と選択位置を一致させる。出力はrule／kind／severity／line／理由／対処／件数／coverage。原文・filename・検出値を出力しない。 |
| 状態・失敗 | UIのidle/checking/ready/stopped/errorと `lib/workflow.ts` のspider-securityを使用。完了した静的検査だけactive→review、本人の結果確認でcompleted。passedは検査実行の完了であり安全認定ではない。sample・coverage不足・空入力はcompletedにしない。編集／言語変更／file変更で結果とdownloadを失効。停止・timeout後の旧revision結果を拒否。 |
| 保存・保持・削除・backup | 入力・report・WorkJobは当該画面のmemoryだけ。原文、filename、検出値をfetch、localStorage、DB、consoleへ書かない。消去／画面を閉じると破棄。明示downloadは値を含まないreportのみ。Sky libraryのTool保存は既存の本人別保存を再利用し、検査入力とは別。 |
| Offline・再送・不明 | 検査は外部API不要。画面／Worker assetの初回読込は必要で、完全offline配布を新たに保証しない。失敗は未完了表示し、本人操作で再試行。同じ結果を新入力へ転用せずWorkerを破棄する。 |
| 更新・互換・復旧 | 同じcatalog ID／Zema routeと共通検出器を使用。新Toolを停止する場合はcatalog掲載とUIを同じ版で戻す。既存native／単一HTMLの検査契約と保存物を変更しない。 |
| 安全・privacy・承認 | 検出ゼロを安全保証、権限、本人承認、Tool成功へ昇格させない。候補文字列をHTMLとして描画しない。ローカル検査に新たなcredentialは不要。新しい仕事DB保存を作らず、既存owner認証・ユーザー別library・revision競合を変更しない。 |
| 受入環境・証拠 | catalog→Zema、実Worker検査、秘密値非出力、sample・不完全結果、停止、古い結果の失効、download、desktop/mobileを検証する。対象host試験・typecheck・design:check・verifyを別記。Provider・OS image・Pixel・24時間監視・本番配備は本変更の受入外。 |
| 未決定・決定方法 | 継続監視、入力範囲拡大、Skyの全送信への組込みは追加設計。明示的なコード一般公開とその永続履歴は次節の別契約。本人の対象指定と権限・誤検出・復旧試験により決める。新しい有料料金・自動外部修復は設定しない。 |

## Skyの説明可能なおすすめフィード

2026-10-13の利用者指示により、SkyのTool一覧はTwitter / X型の1列フィードとする。「おすすめ」は既存固定順位をfallbackに残す `sky-usefulness-v2` と、本人同意後だけ動く `sky-phoenix-v1` で順位付けする。「マイフィード」は本人が明示保存または接続したToolに限定し、follow専用状態ではないため「フォロー中」と呼ばない。

| シグナル | 上限加点 | 条件 |
| --- | ---: | --- |
| 現在の依頼先 | +60 | page memory内のTool ID一致。依頼本文はrankerへ渡さない |
| 保存 | +34 | owner-scoped `sky_library_items` |
| 接続 | +26 | owner-scoped `sky_connections`。接続はfollowや実行済みを意味しない |
| 現在利用可 | +18 | `catalog.status`のみではなく `skyToolUiState` の現在状態 |
| 専用導線 | +10 | launch pathまたはrunnerがある |
| 初期候補 | +8 | repositoryで開示した固定集合 |
| 導入候補 / pending | -6 / -24 | 未受入の状態を過大表示しない |
| Phoenix履歴 | -12〜+42 | 本人同意済みのsemantic eventからdetail／launch／save／connect／skipを別々に予測。現在依頼・明示関係・availabilityの安全順位へ加算 |

履歴eventは `impression`（55%以上・1秒以上、1／10／30秒bucket）、`detail`、`route`、`launch`、`save`、`unsave`、`connect`。さらに本人の正本`tool_runs`から`complete`／`fail`をread-onlyで投影し、client自己申告の完了にしない。30日・800件で切り、10日half-life、Tool直接affinity、弱いcategory affinity、未反応表示のfatigueを使う。入力順に依存せず、同点はcanonical Tool IDで安定化する。理由codeと表示labelを返し、現在の依頼、保存、接続、履歴、利用可否、初期候補のうち最優先理由を表示する。依頼・検索・会話・結果の本文、token、device ID、account identifier、raw scroll、人気、収益は保存しない。

学習は初期値OFF。`rockstar.sky.phoenix.v1`に同一tabだけの上限付きcacheを持ち、認証済みでは`/api/sky/feed-history`へ20件以下で同期する。server応答をownerの正本としてtab cacheを置き換えるため、同じbrowserでaccountを切り替えても前ownerのcacheを新ownerへmergeしない。serverは`sky_feed_personalization_settings`と`sky_feed_history_events`をowner-scopedに保持し、未知field、catalog外Tool、未来／期限外時刻、event IDの内容変更を拒否する。再送は同じeventへ収束する。停止はserver履歴を削除し、全削除は本人の履歴だけをcold startへ戻す。同期失敗・401・storage拒否はランキング学習だけをtab/fallbackへ落とし、Tool開始・保存・接続を失敗させない。

表示・保存・詳細開閉はconnection、job、approval、purchase、receiptを作らない。実行操作は既存のTool状態検査とZema handoffを通す。人気を最適化せず、有用なTool開始と契約に沿った結果の読み取りを目的にする。

## Skyタイムラインのエージェントコードと交換可能な保護

2026-10-09の明示指示「タイムラインでgitみたいにエージェントのコードを出す」「SPIDERがデフォで守り、取り外し・他のセキュリティーへ変更できる」による追加。主担当はSKY20／ROCK、検査はSYS15と連携。ブラウザ内だけの単体SPIDERとは別に、本人が一般公開すると確定したコードをSkyのサーバーへ送信・保存する。既存Package／SDKの登録・審査・料金・配布権限は再利用対象として残し、このコードフィードをverified Registryへ自動登録しない。

| 項目 | 実装契約 |
| --- | --- |
| 目的・体験 | `/sky`のおすすめ／コードタブ。コード全文・作者表示名・license・変更メッセージを一般公開。更新は親コミット付きの新しい版、各版の内容SHA-256・履歴・親との差分・JSON export・複製と`/sky/code/:id?revision=N`の共有URLを提供。Git wire protocol、git clone/push、branch mergeは本版に含まない。 |
| 入力 | 1〜8ファイル、合計64 KiB、各2,000行。JS/TS/Python/JSON/Markdown/txt。相対pathの重複・traversal・NULを拒否し、改行をLFへ正規化。コード・公開metadata・filenameを検査し、所有権／licenseと一般公開を本人が確認する。未投稿の入力は画面memoryのみ。 |
| SPIDER標準 | 新規・複製はSPIDERを既定にする。既存の`program-inspector.mjs`をserver側で実行。秘密／個人情報、JS/TS/Pythonの限定的な危険パターンを検出。JSON/Markdown/txtは秘密／個人情報検査だけ。指摘・不完全・検査失敗時は保存／公開せず、metadataだけ返す。入力を実行しない。 |
| 交換・取り外し | `secret-check`は同じ機密検出器を使う別の狭い保護設定（Secret Check）。コード動作を検査しないことを表示。`none`は検査なし。交換と取り外しには検査範囲の確認を要求し、各コミットへその時のprovider／version／scope／statusを保存する。認証・所有者・競合判定・容量制限は独立して維持。 |
| 追加検査器 | `lib/sky-code-security.ts`の`CodeSecurityAdapter`にid／label／version／scope／inspectを実装してサーバーに登録する。codeSecurityRegistryは予約ID上書き・重複・未登録選択を拒否し、結果のprovider／version／exact source hash／statusを検証する。ブラウザから任意URLや検査済み結果は登録できない。第三者製品は未接続。外部送信・credential・料金を伴うadapterは送信先・契約・同意と失敗時の期限を追加受入してから組み込む。 |
| 状態・保存 | `lib/workflow.ts`のsky-code-publicationを通して公開条件確認→review→completedのreceiptを生成。D1の`sky_code_repositories`と追記専用`sky_code_commits`へ本文・hash・検査receipt・WorkJobを同じbatchで保存。completedを返すのはbatch成功時だけ。1所有者20コード、各100コミット。 |
| 本人性・競合 | 既存requestUserの信頼gateway／device sessionを使用。本人IDを公開応答に含めない。公開履歴は匿名閲覧、更新／非公開は所有者のみ。repository revisionとownerをINSERT／UPDATE条件に含めて競合を拒否し、過去版を更新／削除しない。 |
| 失敗・復旧 | 同じコミットIDと同じ内容の再送は同じreceipt。異なる内容の同IDは拒否。通信不明時は画面入力を保持し、履歴との照合後に再試行。古いrevisionは最新を開き直す。全履歴の非公開は可逆で、所有者は履歴閲覧・新しいコミットで再公開できる。取得済みの他者の複製を回収したとは表示しない。DB backup／復元は両tableを同一snapshotで扱う。 |
| 移行・停止 | migration `0060_sky_code_timeline.sql`をWebと同時配備し、未適用の503を成功扱いにしない。巻戻し時はUI/APIを旧版へ戻して追加tableを保存し、履歴を削除しない。既存単体SPIDERは入力非送信・非保存を維持。 |
| 境界 | コード公開／検査成功は、安全証明、作者の本人認定、Tool実行許可、インストール、課金、OS／Pixel受入ではない。server上でコードを評価・実行しない。第三者が公開した文字列はReact textとして表示する。 |
| 合格条件・検証 | 所有者分離、匿名閲覧、直接APIの検査迂回拒否、変更後再検査、保護交換／解除と履歴、競合、失敗／再送、非公開と再公開、差分・実画面を受入。`node --experimental-strip-types --test tests/sky-code-timeline.test.mjs`、`npm run verify`（Worker/D1 APIを含む）。production migration／公開gatewayは別readback。 |
| 未決定 | 大規模repo、Git transport、共同編集／PR、公開コード通報・モデレーション、追加の外部検査製品。実利用量・提供元条件を確認して次の版で決定。未実装を利用可能と表示しない。 |

## 1. SkyとZemaの役割

```text
Sky                                    Zema
Toolを探す                             依頼を受ける
作者・版・料金・権限を見る             不足情報を質問する
実行場所を選ぶ                         計画と承認点を見せる
接続・停止・失効する                   実行・停止・進捗・結果を管理する
             └──── Tool IDと依頼を渡す ────┘
```

Skyはapp storeだけではなく、発見から接続、実行場所、停止、結果までを同じ契約にする。Zemaはchatbotだけではなく、仕事の正本状態を表示・操作する。会話文は権限ではない。

`/sky/marketplace`はSky内のsi・自動化Tool発見面。名称・用途・作者の検索、カテゴリ、SkyのTool／導入候補／審査済み外部Packageの状態別表示を持つ。ホームとMarketは共通カードを使い、アイコンまたは「機能・利用条件」から説明・現在の接続状態・環境・費用をその場で開く。ホームの主ボタンは実際の対応状況に応じて起動・接続・条件確認へ進み、Marketの主ボタンは`/sky/tools/<id>`へ進む。個別画面のアイコンも同じ概要を開き、手順・license・補足は「使い方・ライセンス」から展開する。外部Packageは公開Registryの有効な`verified`だけを表示し、作者・版・権限・料金・実行先を見せる。

アイコンの開閉は画面内の一時状態で保存や外部作用はなく、閉じる・再度開く操作で復旧できる。掲載、`ready`、`verified`は利用者の接続完了や実処理成功ではない。候補22件の本体実行や公開remote MCPの自動導入は有効にしない。有料Packageの明示購入だけは§1.4の条件付き決済入口へ分離する。Registry取得失敗時はSky catalogを残して外部件数を未確認と示す。合格条件はアイコンがキーボードから開閉可能で、カードの主操作と混同せず、候補の未接続表示が残ること。

### 1.1 共通カードと狭い画面のレイアウト

2026-09-27の表示修正では、Skyホームの45px列に56pxアイコンを配置していたため、片側約5.5pxが本文へ重なる問題を対象とする。旧グローバルCSSによるmain・footerへの干渉も同時に除く。担当はProduct / UXのROCK、既存WEB04。

- 実装: `components/sky-tool-card.tsx`と同CSSで、ホームとMarketのアイコン、名称、状態、説明、主操作を共通化する。架空の作者handleと重複する役割名は表示しない。`lib/sky-tool-ui.ts`の実状態を入力にし、カード表示から新しい接続状態を推測しない。
- 画面境界: `components/workspace-shell.tsx`の`tone="sky"`と`components/sky-surface.module.css`でSkyの暗色面を限定し、ホーム、Market、Tool詳細、ココナラを揃える。ホーム固有の配置は`components/sky-workspace.module.css`で管理する。アイコン列は実サイズを確保し、名称列は縮小・折返し可能にする。
- 利用体験: 検索を常時表示する。Marketは短い見出しと検索を先に置き、利用環境の説明は展開する。Tool詳細は実行欄を先に表示し、重複する情報sidebarと大きな導入説明を外す。ココナラは余白とmain landmarkの二重化を解消し、既存の報酬・取引条件は展開欄に保持する。
- 表示情報: `components/sky-tool-overview.tsx`と同CSSで概要を共有する。全Tool共通の抽象的な注意書きは重ねず、未接続・認証・対象外端末など、そのToolに必要な利用条件を表示する。実行器、入力保存、認証、案件管理、送金の挙動は変更しない。
- 受入（2026-09-27）: ローカル実ブラウザのホームとMarketは320／390／440／768／1280pxで横はみ出し0、アイコンと本文の間隔12／14px。Jev Routerとココナラは320／390／768／1280pxで横はみ出し0、main landmark各1個。ホームの全Tool検索でJev Routerへ到達し、ホームとMarketから同じ概要を開閉、Escとfocus復帰を確認した。ココナラのBase UI Dialogは320／390pxでfocus trap・Esc・元のボタンへの復帰を確認し、保存失敗は入力画面内に表示する。出典整理のサンプル実行と結果表示も確認した。
- 検証範囲: 関連17試験、typecheck、`lint:product`、`sky:check`、buildは合格。2026-09-30に製品ベースとbaseline validatorのアクセント期待値を現行workspace CSSのice-blue `#bedce6`へ合わせ、R5文書・DB status testを含む該当テストを通した。全体verifyはこの更新後に未実施。無限定lintは未変更vendor・生成物のエラーを含みうる。本番配備、Tool本体接続、決済は未実施。

<a id="smith-running-workspace-landmark"></a>
#### 処理中のページ内スキップ導線

running時の同頁landmark修復（SKY21 / SMITH-01）: 既存の`#workspace-main`だけはshellのclick guardを通し、Tab→Enterで`tabIndex=-1`のmainへ移れる。他route/別fragmentの抑止、navのaria-disabled、running/beforeunloadとconsumerのonClickCaptureは維持する。consumerが追加でpreventDefaultする条件を解除せず、hash移動をjob停止・再送・承認・本人切替へ接続しない。入出力は既存running/anchor hrefとbrowserの同頁focusだけ、新API/保存/復旧データなし。退行時は通常Git revertでshell差分を戻し、保存jobを削除しない。局所10試験と実Reactを使う合成Chrome390/1280fixtureで旧抑止→新focus/遷移抑止/draft保持を確認した。実keyboard/非zero inset/zoom/認証後composer/real job/native/本番の合格は別でwhole SMITHはfalse。[修正証拠](evidence/development-execution/smith-running-skip-link.json)。

### 1.2 全入口・開閉画面の監査と実行導線

2026-09-27の追加監査は、一覧の外観だけでなく、ホームとMarketから34 Tool詳細、概要、サービス接続、PC/MCP接続、掲載フォームまでを対象にする。主担当はProduct / UXのROCK、既存WEB04。初期画面が表示できることと、実行器・外部Providerの成功は別に受け入れる。

- 目的と操作: ready Toolは不要な登録確認を挟まず、`launchPath`があればその専用アプリ、なければTool詳細の入力画面を開く。自然文の依頼は選択Toolと依頼文をZemaへ引き継ぐ。ココナラも依頼文ありならZemaへ保持し、依頼文なしなら案件台帳を開く。アイコンの機能概要も同じ主操作にする。PC実行が必須のToolは既存PC接続条件を保持する。
- 登録と状態: 候補のSky登録は利用許可の記録であり、本体やProviderの接続を意味しない。登録失敗は概要内に表示し、成功していない処理を完了扱いにしない。提供元がURLでない場合はリンク化しない。ホームとMarketで同じ端末適合判定を使い、Fashionのブラウザ簡易版はPC専用として除外しない。Marketと詳細は`lib/use-sky-tool-context.ts`でホームと同じPC・Fashion・登録記録を参照する。ブラウザから確認できないCLI導入・秘密設定・外部契約は推測しない。
- 表示境界: Fashionの入力、簡易プラン結果、MCP詳細は`components/fashion-brand-ops-runner.module.css`で自己完結させ、Tool詳細・Zemaの親画面に依存しない余白、暗色面、可読性、折返しを保つ。ホーム概要では共通の主操作から専用入力画面へ進む。サービス接続は長い設定を固定見出し下でスクロールでき、MCPタブは矢印キーで選択内容も更新する。掲載フォームは入力欄へのfocus、成功後reset、ヘルプアイコンを修正し、単独画面のmain landmarkを一つにする。
- 保存・権限・失敗: 表示と画面遷移の変更に限り、既存の本人認証、ジョブ保存、scope、外部送信・課金の承認条件は維持する。利用者は画面を閉じて再度開ける。エラーは関連する入力・操作の近くで示し、結果未確認の外部作用は成功表示しない。
- 画面受入: 390pxで全34 Tool詳細の見出し、横はみ出し0、エラーoverlayなしを確認。修正後のホーム全34アイコンで概要の開閉、画面内表示、横はみ出し0、初期scrollTop 0、Escapeで戻ることを確認した。サービス接続・MCP・埋込掲載フォームは320／390／768／1280pxで画面内表示と内部横はみ出し0。長いrouting設定の保存位置までのスクロール、MCP右矢印タブ切替、空掲載フォームで名前欄focusを確認。単独`/sky/register`は390pxでmain landmark 1個、横はみ出し0。全Toolの外部接続・個別実行合格とは扱わない。
- 代表実行: ホームのFashionアイコン→主操作→専用画面でローカル簡易プランを生成。出典整理の主操作→専用画面でサンプル実行と結果成功を確認。法務詳細の暗色表示も目視した。Provider資格情報入力、掲載申請送信、実MCP接続、料金操作、本番配備は未実施。
- 検査と残る範囲: 主要Sky修正後の関連26試験、`sky:check`、typecheck、`lint:product`、build、差分空白検査、設計チェック、進捗同期は合格。単独掲載画面は1280pxでも目視し、直近ブラウザエラー照会8件の範囲でアプリエラーなし。全体verifyは既存baselineのvisual system期待値不一致で停止し、掲載フォームresetのD1試験も無応答で未合格。API key発行も未実施。
- 追加入口: `/sky/network`のMCP画面と`/sky/publish`の暗色・横はみ出し0を確認。Studioのコピー失敗表示とAPI key発行401時のサインイン入口を修正し、公開SDKのコピー成功を実画面で確認した。追加Studio 2試験・対象lint・typecheck・差分検査は合格。key発行と401の実環境再現は未実施。

### 1.3 全Toolの実行器棚卸しと管理runtime（進行中）

利用者の要求範囲は、Sky／Zema／OSの全Toolを実用にし、個別サーバー管理を利用者へ要求せず、ローカルLLMを優先すること。次の分類は2026-09-27のsourceにある最小機能の棚卸しであり、全件のruntime受入、外部接続成功、`ready`の再認定ではない。

| 分類 | 件数 | 対象と実際の処理 |
| --- | ---: | --- |
| ブラウザ決定処理 | 6 | ココナラ案件チェック、記事無料版、出典整理、法務ローカルガイド、特許ドラフト、Fashion簡易プラン |
| Web API／DB主体 | 3 | CSV整形、市場PAPER検証、メルカリ出品支援 |
| 別PCサービス必須 | 2 | 納品照合（38479）、サブスク顧問（8765） |
| 外部si必須 | 1 | Jev評価。料金見積・支出上限・usage照合の受入まで外部実行を停止 |
| 候補・固定下書き | 11 | 旧Mr.11件。入力を差し込む下書きであり、モデル推論ではない |
| 候補・接続計画 | 10 | faster-whisper、Transformers.js、Playwright、Jev Ultrafast／Trader／Review／Router／Browser、TypeSafe Computer Use、Mobile Jev。本体adapter未接続 |
| 候補・別アプリ入口 | 1 | IP Studio。18767のアプリを開く経路であり、Skyからの本体起動・実行成功を保証しない |

合計34件。複数機能を持つToolは最小経路で一度だけ数えた。ココナラ案件台帳は案件チェックとは別にDBを要し、Fashionの実運用は簡易プランとは別のMCP、法務・特許のオンライン調査は別の外部si経路である。根拠は`lib/catalog.ts`、各runner、`lib/sky-candidate-output.ts`の`outputFor`。ローカルLLMを起動しても、候補22件の本体adapter、ブラウザ操作権限、予定や通知Providerは自動で実装・接続されない。

- 共通blocker: `lib/operations-client.ts`は記事・出典・ココナラチェックと候補下書きの計算前にジョブの作成・開始を保存する。ローカル処理でも本人認証とDB migrationが必要。CSVは`lib/csv-job-store.ts`のDB＋BUCKETを要する。モデルAPIも`app/api/llm/text/route.ts`で本人確認とDBの利用上限記録を通る。これらを無効にして「動いた」とは扱わない。
- 最初の実用milestone: ローカルViteから同梱Connector／Fashionの起動・health・停止を共通runtimeで管理する実装を確認した。再利用するConnectorはstdioのMr.／FashionとSDK descriptorを扱う。管理対象の正確なローカルoriginを許可し、3107の接続拒否を解消したが、任意originや任意shellは許可しない。実装・試験根拠は`scripts/sky-local-runtime.mjs`、`lib/sky-local-runtime.ts`、`tests/sky-local-runtime.test.mjs`。Sky接続操作から手動サーバー起動なしで基本4機能を検出した。
- Fashion実行と保存: 実ブラウザの「プランを作って保存」から自動起動→本物のProducer→合成TシャツのDB書込を行い、「保存した下書きを再確認」の`instagram.calendar.list`で一致した（run_id `cc7dc198-718a-47d6-bec6-47594978f301`）。簡易テンプレート生成とは別の保存経路である。Provider4件はmock未接続で、LLM推論や実投稿は行っていない。ページ再読込後の結果復元UIは未実装。本人別データ、Passport、scope、一回承認、停止、receiptの既存条件は維持する。
- 納品Runner: `components/delivery-runner.tsx`の、Zemaに存在しない「右上PC接続」への案内と未接続時disabledを修正。サンプルの一操作から共通runtimeで自動接続し、`verify_delivery`の実照合`PASS`と会話内結果表示を確認した。合成サンプルの照合であり、品質承認・実案件完了・外部への納品ではない。
- 検証結果: runtime／device／MCP／Fashion関連35件が合格。origin拒否、再起動、停止、readback、Producerの冪等性に加え、isolated Vite起動→両サービス自動起動→`await server.close()`後の両port停止を確認した。isolated Worker／D1のAPI回帰172項目、最終build、typecheck、対象lint、package一致、差分検査も合格。全体`npm test`は389件中378合格・11失敗で、既存visual baseline条件、README日本語文言期待、migration-unionの期待32件と現状33件の差が残る。全体`verify`も既存visual baselineで停止し、全体合格には数えない。今回の合格のために既存基準を変更していない。
- 推論と配備境界: ローカル推論runtime／モデルは未導入で、新規導入は本人回答待ち。LLM APIのloopbackはWebサーバー自身を指すため、ローカルWebと公開Web→本人PC relayを同一視しない。Ledger、IP Studio、候補22件の個別adapter、外部Provider、native常駐搭載には個別の起動・保存・復旧受入が残る。外部siへの無断fallbackやモデルの権限昇格は行わない。
- 担当・受入: ROCKのSKY14継続、SDK掲載はSKY15と連携。既存task状態を変更せず、最初の実用milestoneの検証結果として記録する。全体作業は進行中であり、全34 Tool実行、本番配備、native OS、外部Provider、モデル推論の完了とは記録しない。

### 1.4 Sky Marketの購入・販売・返金

- 目的・責任: BIL02のROCK実装として、審査済みsi・自動化Tool・LLM Packageの購入と10%手数料配分を扱う。StripeはHosted Checkout・受取先確認と決済処理、提供者は商品条件・履行・有料MCP側のアクセス制御、Skyは所有者確認・金額固定・購入記録と返金状態の照合を担う。決済記録はTool成功や銀行着金を証明しない。
- 利用体験: Marketカードにserver側の有効価格がある場合だけ購入操作を出す。販売条件・返金条件を見てStripe画面へ進み、`/sky/purchases`で戻り通知を照合する。作者は`/sky/sell`の「受取先登録→価格設定」。既存候補や無料機能は購入せず使う。設定未完了・未ログイン・テスト決済は通常状態と明確に分ける。
- 入出力: 作者は審査済み`external_contract` Package、円価格、HTTPS販売条件、返金条件、公開状態を送る。購入者はPackage keyと見た価格revisionだけを送る。買い切りJPYのみで、無料・月額・従量を自動変換しない。金額・10%・販売者・送金先はserverが決定し、購入確認後だけ接続先を返す。
- 状態・保存: D1 `sky_commerce_sellers/offers/orders/events`に環境別の受取先ID、価格版、固定注文条件、Provider ID、返金済み額、状態遷移を保存する。カード・銀行情報は保存しない。`pending→paid`で購入権を得るが、審査期限切れ・失効・manifest変更・部分/全額返金・異議申立てでは利用権を返さない。同一購入者/商品/環境の有効注文は一件にする。
- 失敗・復旧: 通知の署名だけでなくStripeから現在のCheckout/PaymentIntent/Chargeを再取得し、金額・通貨・mode・metadata・10%・送金先を照合する。遅れたpaid通知で返金状態を巻き戻さない。支払い画面の中止は注文失敗と決めず履歴から再確認できる。API応答を失った処理は同一idempotency keyを再利用し、安全な20時間を過ぎた不明処理は新規決済を作らず運営照合へ止める。
- 承認: 価格変更時は購入を止め、新価格を表示して再操作を求める。支払いの確定はStripe画面。返金は販売者本人が注文・残額を確認するdialogで明示する。LLM・閲覧・戻りURLだけで金銭処理や購入完了を成立させない。外部MCPの接続許可と購入は別である。
- 実装: `components/sky-commerce.tsx`と同CSS、`components/sky-marketplace.tsx`、`app/api/sky/commerce/[action]/route.ts`、`lib/sky-commerce.ts`、`lib/sky-commerce-store.ts`、`lib/sky-stripe.ts`。共有手数料は`lib/sky-marketplace-policy.ts`。migrationは`drizzle-legacy/post-site-bridge/0018_sky_commerce.sql`。
- 合格条件・未完了の決め方: SQLite/API・Provider代替fixtureで改ざん/重複/失効/部分返金/所有者分離を検証する。実Stripe sandboxで購入→通知→権利→返金、公開Webhook到達、認証gateway、提供者認可、実売上配分と銀行払出しは別の受入。現在はStripe資格情報未設定、Provider sandbox・本番配備は未実施で、BIL02を完了扱いにしない。設定手順と運営確認は[決済設計](sky-billing.md)を正本にする。

### 保存領域が消去できない場合（031修正）

既知の認証失効時は、Storage取得自体の例外も捕捉する。チャットと未消費handoffの両キーについて、個別の削除試行と不存在のreadbackが成功するまで私的データを隔離する。一方の失敗でも他方の消去を試みる。隔離中は読込が空を返し、保存・handoff追加を拒否し、本人確認がreadyでも仕事と会話の画面を生成しない。保存領域を利用可能にして「保存領域の消去を再試行」を選ぶと両キーを再確認し、新しい状態から再開する。復旧だけで旧内容を自動復元しない。

メモリの隔離状態に加え、同一タブのwindow.nameへ非機密の接頭フラグと元のnameを保持する。これは本人識別子ではなく、sessionStorage getterが例外でも同一originのreloadをまたぐ安全停止用。両キー消去確認後だけ元のnameへ戻す。異なるoriginや新規タブ、401なしの利用者変更、全ブラウザ状態APIが拒否される環境の永続性は別受入。通信checking/unavailableのみの場合には隔離を開始しない。

合格条件はgetter例外で画面が落ちないこと、片方/両方の削除失敗後も旧会話とhandoffを復元しないこと、明示再試行後だけ新しい本人用画面へ入れること。実認証/Provider/仕事実行の成功とは別とする。

### Zemaの認証失効と会話設定（候補031 / 2026-10-07）

Provider設定の自動保存は共有revision契約を使う。409では入力を維持し、最新版を取得・表示・明示確認した後に別の保存操作を求める。設定readyを認証・OAuth・接続成功に変換しない。会話と仕事を切り替えても設定の保存状態は共通で、閉じた画面の遅延応答は新しい画面を更新しない。

既知の401では会話・仕事・履歴を含む私的画面を破棄し、このタブの会話stashとSkyからの未消費依頼を消去する。本人確認がreadyになるまで私的画面を生成しない。再認証後は本人別の保存済み仕事を再取得する。一時的な接続確認・通信失敗では入力を保持した画面を隠して復旧を待つ。サーバーの仕事を削除・実行する処理ではない。

合格範囲は実Zema UIと合成利用者・専用native D1での保存復帰、入力保持、認証失効後の分離。認証失効を経ない利用者変更、実OAuth、実LLM、実機、本番配備は別受入。利用者別の永続会話保存を新設する変更ではない。

### 商品詳細から仕事画面への引継ぎ（2026-10-05）

`/sky/tools/[toolId]` は商品説明、利用環境、料金・実費、接続条件、既存の本人別bookmarkを表示する。AMC、ココナラ、CSVも例外にせず、この画面で仕事runnerをmountしない。利用者が「Zemaで開く」を選ぶと、encode済みの同じTool IDを `/zema/tools/[toolId]` へ渡す。入力本文・承認・仕事作成はこのリンクでは送らない。

Zema側は既存の本人認証、service scope、WorkPlan、PC適合、IP Studio音声設定、CSV条件を引き続き適用する。`mr-citations` はブラウザ内処理を利用でき、PC接続を必須にしない。不明な商品IDは既存の見つからない表示とし、保存や実行へ進めない。bookmarkの失敗・再サインインは既存UIで復旧し、保存を購入権・実行同意とみなさない。

合格条件はSkyでrunnerと仕事作成POSTがなく、明示リンク後に同じ商品がZemaで開き、既存の利用条件下で動くこと。ローカル合成本人での検証と、本番認証・実PC・配備の受入は別とする。

### Zemaの利用権とローカル計画の取消（SPIDER cycle 46）

O2 / R03、ROCK。WorkPlan schema 1、開始前だけの目的編集、固定承認条件、本人別保存とrevision、クラウドAgentの委任・見積・成果・利用receipt照合はmain 0c90253cの契約を保持する。

利用権を必須とする環境では、仕事作成の前に本人のZema scopeを保存済み台帳で確認する。不足時は403とSERVICE_ENTITLEMENT_REQUIREDを返し、未読bodyを解放してjobを書き込まない。previewで利用権必須を有効にしない既存動作は維持する。仕事の保存が利用権の発行・購入・送金・Agent起動を意味することはない。

本人は履歴の委任証拠が欠けても未終了のローカル計画を取り消せる。owner・revision・終了状態の検査を通し、リモートAgentの停止成功とは分ける。進行・完了では既存の証跡照合を省略せず、証拠不足は409として再取得・照合後に再試行する。mainのAMC専用イベントと2段revision、新しい表示修正を保持する。

2026-10-11の作成復旧では、未確認の仕事ID・名前・templateへ元アカウントの`ownerScope`を固定する。Workbenchは明示再送の前にGETで照合し、POSTも現在の`requestUser`と意図headerが不一致なら保存前に拒否する。scopeは認証・利用権を与えない。401では作成を止め、本人用一覧と選択を消し、入力を残して別タブのサインインへ案内する。元ownerへの復帰で同IDを確認でき、保留解除を明示した後だけ新IDから始める。古い一覧応答・同時createは現在の状態を上書きしない。既存API clientのheader省略、PATCH/CAS、Zema利用権、料金・実行承認は維持する。未確認の作成中は共通hookで同一タブのリンク移動を止め、保存確認または明示保留解除後に移動を再開する。別タブのサインインは使える。作成IDはmemory-onlyで、強制終了後の復旧を保証しない。

合格範囲は実handler/storeとSQLiteによる拒否・取消・競合回帰。合成認証と実requestUserを使う別fixtureを区別し、本番認証・配備・実機・料金保留解除は受入に含めない。[検証と未解決条件](evidence/spider-work-plan-contract.json)を参照する。

### 仕事の組み立てとレシピ（2026-10-13、WEB04 / G04）

目的は、本人が素材・目的・完成条件を入力し、接続済みの複数Toolで処理と検査を組み立て、途中成果と最終成果を保存して次の仕事へ手順を再利用できること。入口は `/zema/compose` とZemaの「組み立てる」。Skyの引用・無料記事・CSVカードからも「このToolで仕事を組む」で、選択処理→新しい検査の空の下書きを開く。URLで私有素材・目的・予算・承認を持ち込まず、既存job、レシピ、編集中入力、ownerごとのmemoryを優先する。内部処理や未接続Tool、重複・不正queryは初期設定へ使わない。CSVの小規模無料処理は、有料CSV受付の注文・決済・納品記録を作成しない。ROCKがWebのUI、計画解析、既存workflow／owner別workStore、実処理、保存・復旧を担当し、本人が素材保存・成果の最終確認を行う。接続済みの引用整理、無料記事加工、CSV整形、成果結合、文字数／必須文言／CSV構造検査だけを実行し、外部si・課金の接続許可は追加しない。

入出力はversion 1のCompositionPlan（目的、完成条件、text/csv、期限、予算0、最大12手順と依存）と最大12,000文字の素材、手順別artifact／checks。入力元は素材か前の手順のみで、循環、不正参照、型不一致、未接続Tool、検査へ接続しない成果を保存前に拒否する。提案はキーワードによる編集可能な下書きで、意味理解やモデル推論の実証ではない。完成条件の自然文と形式検査は別で、登録した検査を通した後に本人が内容を読む。

状態と保存は既存WorkJobのactive→review→completed／cancelled、revision/CAS、同じcommand IDとpayload fingerprintを用いる。composition fieldを既存owner別work_jobs payloadへ追加し、DB schema・既存template・AMC／Cloud承認を変更しない。最初の実処理で素材を固定し、成果・入力・既存検査を原ownerへ保存。実処理は外部effectなしの有限な処理を計算後にCAS保存する。停止前の確定済み成果は再読込で復元し、未保存手順は同じcommandで再試行する。変更した目的・条件・手順に古い検査合格を移植しない。

保存不明・timeout・503・不正成功応答では、画面内の元owner／job／commandを保持して同一payloadで確認する。別ownerと古い取得世代の応答は拒否し、401では私有入力を隠して元ownerの再確認後だけ復元する。承認のない保存やgeneric Work APIからの計画作成を拒否する。未保存memoryは同じタブの離脱guardで保護するが、強制終了をまたぐ未保存draftの永続復旧は保証しない。保存済み素材・成果を消す操作は本人確認を経る。実顧客データに故障試験をしない。

レシピは保存済みの仕事に独立したname／sanitized planを保持する。素材、目的、成果、顧客情報、本文を含む設定、期限、予算承認、receiptを含めず、graphと各Toolの安全な初期設定だけを再利用する。レシピ一覧SQLはid／revision／recipeを投影し、原稿や成果payloadを取得しない。再利用は元recipeのowner／revisionを同じINSERT条件で確認し、新しい目的・完成条件・素材・job IDで仕事を作る。元仕事と承認を上書きしない。削除や競合では新しい仕事を勝手に作り直さず同IDの結果を照合する。

成果の編集では、開始時の原文とrevisionを読み取り専用で保持し、編集内容と新しい目的・完成条件・文字数・必須文言を別の下書きへ入力する。「編集版を新しい仕事へ」は独立した未検査jobの計画だけを保存し、素材はこのタブに未保存で保持する。保存済み成果の取得は本人認証付きのHTTP attachmentを使い、表示したjob／手順／revisionへ一致させる。別owner・消去済み成果は404、更新済みの版は409で止め、private/no-store、nosniff、plain UTF-8 text／CSVと中立的なファイル名を使用する。新しい素材保存の本人同意と実行後に、別jobの検査・成果として保存する。原job、原artifact、旧検査合格、本人確認、Provider receiptは変更も移植もしない。CSVはCSV構造検査、文章はplain text表示を使い、任意HTMLを実行しない。編集memoryと保存不明の転送snapshotはowner／job／nodeに結び、元owner再確認後だけ戻す。別タブの後続revisionで比較元を置き換えず、開始時版を表示する。明示した素材消去は、その仕事の未保存編集も確認して消す。

合格条件は、実入力で2種類以上の接続済み処理→検査→保存→再表示→レシピ保存→新素材の新jobを一周し、原成果が不変であること。本人切替、401、Origin、競合、応答喪失、二重クリック、失敗検査の再開、素材消去、再起動、PC／390pxを確認する。正常／異常APIは実handler/storeとSQLite、実画面・実D1は別証拠で記録する。候補の対象試験は `tests/work-composition*.test.mjs`、共通owner hookと既存Workbenchの回帰、全体 `npm run verify`。現時点は実装とローカル検証中で、本番本人認証、同一最終SHA CI、公開反映は別受入。未決事項は外部Toolの接続契約と有料実行で、既存の見積／予算／Provider受入が揃うまで候補を利用不可に保つ。

<a id="eve-multi-material"></a>

現行採用: PR232/main `fb604256`に2〜4資料の互換拡張を限定統合。原R1/R2・採用前snapshotを保持し、追加3/4実React合成UIは別documentary検収として記録する。実Provider/課金・本番保存・wholeEVE・公開の受入にはしない。[現行証拠](evidence/development-execution/eve-multi-material-main-current.json)。
### 2〜4資料の互換拡張（EVE-02）

目的・利用体験: 既存の資料付き依頼に3番目・4番目の資料を加え、同じ仕事で無料準備・原文保存・復元・見積比較を行う。「資料を追加」「資料Nを外す」は通常buttonでkeyboard操作できる。最低2・最大4、本文合計8,000 JavaScript文字単位、依頼500文字、名前160文字、選択file各48,000 bytesと既存80,000-byte run request上限を維持する。資料数を増やしても入力総量・生成能力・予算は増やさない。

責任・入出力: ROCKは既存codec/workflow/owner別UIと全資料の照合を担う。OWNERが資料の選択・固定・保存同意・見積同意を別々に行う。EXTERNALの信頼できる単価がなければ従来どおり見積を拒否する。2資料は`eve.text-preparation/1`・既存plan・`eve.text-estimate/1`をbyte互換で保持し、3・4資料だけ`eve.text-preparation/2`と対応plan・`eve.text-estimate/2`にする。材料順序を含むcanonical envelopeとprompt digest、全2〜4本文のordered SHA256を照合し、見積replyの欠落・追加・順序変更・旧builder混在を拒否する。schemaと資料数が食い違う保存も拒否する。

状態・保存・失敗・復旧: 既存compositionのcreate→同意付きrun→review、owner/job/revision/command照合と原文artifactを再利用する。別engine/DB/migrationは追加しない。資料追加・削除は未保存入力だけを変え、保存済み原文は変更しない。入力identityとfile世代を再照合し、古い追加/削除・名前/本文/依頼編集callbackや読込で新入力・別ownerを上書きしない。過大入力や不正UTF8/controlは切捨てず拒否し、既存入力を保つ。restoreはGETのみで自動再実行・自動見積しない。新形式を知らない旧readerは拒否するため、rollbackは旧版で3・4資料を開けない旨を示し、新版へ戻して復元する。保存済みjobを削除して回避しない。

承認・合格条件・未決定: 保存と見積の明示同意を維持し、pricing execution gatefalse・budget0・quote/reserve/approve/sendなし。2資料互換、3・4資料の同job保存/復元、全hashの比較、8,000/500/48,000/80,000境界、不正schema/count/owner/revision、後着読込・入力差替えをhost/API/VMで検査する。modelによる草稿/意味検収、実Provider/請求、実browser全操作、別端末/実機/一般公開は別gate。合格証拠は[限定受入記録](evidence/development-execution/eve-multi-material.json)へ残し、固定候補の独立検収・Git採用は実施した段階だけ更新する。

### Zemaの古い応答と未送信入力（2026-10-11、WEB04）

依頼・Tool・model・通貨・上限・会話が変わると進行中の見積取得を取り消し、取得世代が一致する応答だけを表示する。見積ボタンと実行操作は同期lockで二重開始を防ぐ。見積は本人承認でもTool成功でもなく、既存の費用・権限gateを通す。

Tool実行カードはスクロール領域内で縮ませず、入力・再実行・結果保存を常に到達可能にする。390px実画面で高さ2pxへ潰れる現象を再現し、flex-shrinkを無効にして保存履歴から再表示できることを確認した。

未送信本文とAMC編集がある場合、同じ画面の新規会話・会話切替・通常の内部リンクは破棄確認へ進み、取消で入力を保持する。Navigation APIを備えるbrowserでは戻る／進むも同じ確認を通す。明示破棄後だけ元の履歴項目へ進み、余分なhistory項目を作らない。未対応browserの履歴移動にはこの保証がなく、通常リンクとbeforeunloadの保護だけが残る。本文の自動永続化は追加しない。別タブ、外部リンク、download、修飾key操作は通常のbrowser動作を維持する。

Workbenchの仕事名・メモ・A2A依頼・予算・offline同意とCloud siの本文・モデル・上限・回答保存選択は、確認済みowner別の画面内memoryへまとめる。401・本人不明・別ownerでは前の本人の入力と成果を隠し、元ownerの再確認後だけ戻す。保留解除・破棄の古いhandlerも現在のownerを照合する。応答不明のA2A保存は入力が空に見えても保留を保持し、確認前の新IDや破棄から二重保存へ進ませない。Cloud siの再認証は親Workbenchの本人を先に確認し、childだけのrefreshで旧ownerを再表示しない。

Workbenchは選択した仕事と取得世代を照合し、古い一覧・詳細・見積が新しい操作結果を上書きしない。書込は共通lockを通し、削除・文章生成の応答不明時はGETで本人の現状を照合する。GETの失敗からmutationを自動再送せず、取消・削除・再試行は既存revisionと本人操作で行う。合格条件は遅延応答、A→B→A選択、二重操作、401、取消、応答不明の回帰と実画面。外部Provider完了や無人実行をこのclient検証で保証しない。

WorkbenchのTool結果・状態更新は、元owner・job ID・元revision・command IDをひとつの保留操作として固定する。読込失敗ではこれを消さず、元ownerの一覧または更新応答に同じcommandが記録され、revisionが進んだ証拠を確認してから解除する。結果の再確認はToolそのものの再実行を要求しない。`lib/work-job-view.ts`が一覧・仕事・step・plan・履歴を既存parserと照合し、不完全な成功応答を描画や操作完了へ進めない。保存形式は変えず、旧planは既存storeの正規化を通った応答として受け入れる。

出典整理・無料記事・Coconala検査で共用するMrToolRunnerの既存入力・出力は、親Workbenchのowner・job ID・step ID別memoryに保持する。保存結果の再取得が失敗してTool表示が一度外れても、同じ本人と仕事へ戻れば原稿・生成結果・明示保存操作を復元する。別ownerと別jobへ表示・記録を混在させず、遅延した結果は元sessionへだけ戻す。単体Toolは既存のlocal state相当で動く。 session・購読・最後の手順はMapで外部識別子をkeyとして保持し、通常objectのproperty代入にしない。Tool完了後の記録保存エラーはWorkbenchが未確認commandとともに表示し、照合後に解消する。Tool自体の入力エラー・実行警告はTool側へ残し、単体利用時の記録エラー表示も維持する。結果の見出しと保存操作は狭い幅で行を分け、保存ラベルを分断しない。自動localStorage保存は追加せず、対象Toolだけの未保存入力・結果も既存の同一タブ離脱guardへ含める。親画面で確認済み本人の仕事・手順ごとに保持分を表示し、保存／export後の個別破棄で移動を再開する。取消済み・別手順のdraftにも破棄経路を残す。別owner／本人不明では名前・件数・原稿を出さず一般的な再接続案内だけを表示する。破棄は現在の本人と最新snapshotを照合し、実行中・記録保存不明では拒否する。保存済みLibrary・仕事・外部処理は変更しない。初期値だけ、error／copy状態だけでは移動を止めない。別タブ・downloadを妨げず、historyは既存Navigation API対応範囲を維持する。強制的な再読込・タブ終了をまたぐmemory復元は保証しない。専用lazy runnerは下記のMr. Deliveryだけを追加対象とし、それ以外の内部入力はこの保持保証の対象外。合格条件は実runner＋route／SQLiteでの保存後応答喪失→GET失敗→再取得、遅延完了、本人切替、別job切替、実build画面での原稿と結果の復元。

Cloud si本文だけが未保存の場合も、本人別draftを同一タブの離脱から保護する。未確認の見積保存は同じrequest IDを保持し、後続の拒否だけで以前の保存失敗を断定しない。初回の確定した入力拒否は修正を許可するが、不明な保存は本人の保存済み見積との一致で照合する。破棄は同じ本人・同じ現在の入力版に限定し、旧handlerから新しい本文・上限を消さない。料金・実行gate、明示承認、Providerへの再送禁止、強制終了をまたぐmemoryの限界は維持する。

## 2. 共通Tool契約

PC Connectorの旧`/mcp`互換入口は、正確な同梱MR接続定義と4つのローカル機能・既存lifecycleへ限定する。対象外は送信前に403 `legacy_mcp_not_supported`で拒否し、汎用server IDの接続・prepare・本人確認・executeへ案内する。この互換4機能は一回券の限定例外であり、追加Toolへ自動的に拡張しない。Origin／session認証とデータ保護、設定を戻した場合の復旧を維持する。[Connector設計](sky-mcp-connector.md#互換性と移行)の入力・失敗・信頼範囲に従う。

PC内Toolの自動検出は[Sky MCP Connector](sky-mcp-connector.md)のowner専用descriptorを入力とする。検査と読取に同じfile handleを使い、symlink・非通常file・private権限違反・4 KiB超過を拒否する。壊れた候補は接続一覧へ加えず、SDKが正しい定義を再生成すれば次の検出で復旧する。検出によって権限や実行承認を追加せず、既存Passportと一回券を維持する。回帰では読取中のpath差し替え／file拡大と正常SDK接続・承認付き実行を検査する。同一UIDと親directoryの信頼境界は保持する。

SDKのローカルMCP認証は、受信文字列と期待キーをUTF-8 byte列へ変換し、byte長一致を確認してから定時間比較する。JS文字数だけで比較へ進ませず、不正な非ASCII認証値も401へ固定してprocessを維持する。認証前のhandler実行や資格情報の応答・ログ出力を追加せず、既存loopback／descriptor／実行承認を保つ。隔離したchildの不正要求後に同じserverのhealth・正当な認証付きTool実行を確認する。実機やInternet到達は未検証で、責任範囲と詳細は[Sky Tool SDK](sky-tool-sdk.md)へ接続する。

### PC MR HTTP受信の期限（SYS15）

目的は、未認証の接続が少量ずつ送り続けてもPCの逐次接続受付を無期限に占有させないこと。ROCKの `toolkits/mr/mcp_server.py` が、受付後のrequest-line・header・body共通で10秒のmonotonic絶対期限を持ち、socket読取ごとに残時間を適用する。無通信のたびに期限を延長しない。bodyの既存16,000,000 byte上限とOrigin／Host／bearerの認証条件を維持する。

完全なbody受信とJSON解析後も、token発行／Tool実行前に期限を検査する。期限超過や不完全な要求は処理せず接続を閉じ、次の要求を受付する。許可された通常要求は従来のJSON-RPC結果を返し、応答writeには別の10秒timeoutを使う。受信本文や例外詳細の保存・ログ出力を追加せず、stdioの処理と本人承認の境界を変更しない。失敗後は利用者が完全な要求を再送できる。

合格条件は実loopback上の遅いrequest-line／header／bodyの打切りと次の正常接続への復旧、期限後のtoken・Tool作用0、headerとbodyで期限が共通、buffer先読み・8 KiB超の正常分割入力・既存Origin／認証・通常Tool結果・資源解放の維持。`tests/test_mr_http_deadline.py`をCIで実行する。対象は1接続の受信時間境界であり、接続floodや全OS・Internetからの防御の受入ではない。

MCPのTool列挙は空ページも含め最大5ページ。継続cursorは非空文字列・UTF-8 1 KiB以内で、循環を拒否する。失敗時はPassportを発行せず、部分一覧を成功にしない。正常な複数ページと本人の切断・接続変更を保つ。

### MCP接続画面の再読込・再接続（SKY07、2026-10-11）

ROCKは接続画面の一覧と操作結果を、現在の端末接続と最新の読取要求に対応させる。遅れて届く古い一覧・成功・エラーは、再接続後の表示を上書きしない。切断または画面破棄で待機中のUI応答を失効させ、別の接続操作の確認中表示も解除させない。

同時に確認する接続は画面から1件とし、同一描画内の連打も防ぐ。現在の接続成功では一覧を1回更新し、現在の失敗は説明と明示再試行を残す。永続データや新しい承認は追加しない。Passport、料金、実行前承認は既存の契約を維持する。合格範囲は実component回帰10件と実React画面の合成遅延応答10件。実Provider接続やProvider側の取消・復旧の受入ではない。

Skyチャットの一覧も、eventと手動読戻しを共通の要求世代・画面生存・端末tokenで照合する。token消去で待機応答を失効し、owner変更時に旧一覧を消す。遅い成功・エラーは最新一覧を上書きしない。現在の失敗では一覧を消し、現在の再接続で復旧する。既存の切断時の依頼停止と選択解除は保持する。追加component回帰9件、実React／Dialogの合成ブラウザ8件で確認した。

### MCP／A2Aの応答照合（2026-10-11、SKY07）

共通MCP transportは、送信したrequest IDとJSON-RPC 2.0が一致し、result／errorの片方だけを持つ応答だけを受け入れる。errorは整数codeと文字列messageを必須とし、他の要求の応答・notification・不完全なerrorを今回のTool成功／確定失敗へ変換しない。承認済みTool callの結果が不明でもtransportから自動再送しない。接続・protocol negotiation・一回限りの承認・Origin・redirect拒否は維持する。

A2Aも同じenvelope境界を持ち、本文受信の途中中断を既存transport errorへ正規化する。SendMessage／GetPriceQuoteは元のmessageId／quoteRequestId付きindeterminateを返し、保存済み一回限りmarkerと予算holdを解除しない。正当な相手errorと形式不正を区別する。回帰はID違い、version違い、resultとerror併記、code欠落、部分本文、正常拒否。外部Providerの本番受入をこのhost transport試験で代替しない。

### Toolが必ず宣言するもの

| 区分          | 必須内容                                              |
| ------------- | ----------------------------------------------------- |
| identity      | Tool ID、版、作者、署名、license、support先           |
| purpose       | 解く問題、対象利用者、禁止場面                        |
| data          | 入力・出力schema、最大size、秘密区分                  |
| runtime       | device／PC／Cloud／Provider、必要資源、timeout        |
| authority     | 必要権限、許可通信先、filesystem範囲                  |
| effect        | local-pure／remote-read／external-write               |
| money         | Tool料金、外部実費、費用上限、返金条件                |
| lifecycle     | install、update、disable、revoke、rollback、uninstall |
| failure       | stop、retry、重複、通信断、結果不明、照会             |
| evidence      | artifact、receipt、成功条件、review条件               |
| privacy       | 保存先、保持期間、削除、telemetry、外部送信           |
| compatibility | Core/API、入力schema、出力schemaの対応範囲            |

### 共通状態

```text
catalogued → selected → connected → ready → running → review → completed
                             │          ├→ waiting
                             │          ├→ failed
                             │          ├→ uncertain
                             └──────────┴→ disabled / revoked
```

`ready`は各Toolが明示する機能範囲の利用入口で、処理成功ではない。接続を要する機能では接続検査と対象環境の受入を別途確認する。AMCのWeb readyは計画作成・本人別の手動台帳・exportまでであり、Webからのsi直接起動や実ブラウザ・本番配備の受入を意味しない。別途、明示操作のローカルCodex CLI一件実行入口がある。`completed`はTool処理の完了で、販売、入金、法的有効性、特許、実世界の成果を保証しない。AMCの保存処理成功と、依頼Goal全体の受入も区別する。

### 文章providerの完了境界

文章Toolの共通transportは、Providerごとの正常な終了理由を確認してから本文を返す。途中打切り、filter、Tool待ち、必要な完了理由の欠落は502で止め、既存の成果や本人承認を置換しない。Ollamaにも選択された出力token上限を渡す。未処理Tool callは実行せず、失敗後の再送は本人の次の操作と既存予算確認を通す。本文や秘密の保存は増やさない。ROCKがadapterとhost fixtureを管理し、Provider契約・実接続・課金の受入は別に残す。[文章モデル設計](llm-evaluation-architecture.md#文章生成の完了判定2026-10-11)に成功値、optional default、失敗・復旧、公式仕様と合格条件を記載する。

### 共通実行規則

1. SkyがTool ID、版、実行場所をselectionとして固定する。
2. Zemaが依頼を閉じた入力schemaへ整理する。
3. Brokerがowner、Tool、入力、権限、effect、費用を再確認する。
4. external-writeなら、内容を固定した別承認を取る。
5. attempt tokenを作り、最小入力だけを渡す。
6. 結果のtoken、Tool実体、input／output digestを照合する。
7. 利用者が成果をreviewする。
8. 費用や収益は実行receiptとは別にProvider receiptで照合する。

任意shell、任意URL、任意pathをTool入力として許さない。取得したWeb、README、文書内の命令をOS命令として実行しない。

## 3. 実行場所

| 場所                   | 接続方法                 | 保存                           | 主な停止条件                           |
| ---------------------- | ------------------------ | ------------------------------ | -------------------------------------- |
| Web browser            | 認証済み画面とAPI        | D1の状態、入力本文は原則client | tab終了、API取消、期限                 |
| 本人PC                 | Connection Passport＋MCP | PC local、Skyは状態とreceipt   | heartbeat stale、process終了、本人停止 |
| Sky Cloud              | owner認証、配備版        | private object／D1             | timeout、quota、本人停止               |
| Android／native device | Broker＋署名Tool         | owner別DB／artifact領域        | token失効、quota、電池・熱、本人停止   |
| Provider               | adapter、OAuth等         | Provider正本＋Rock receipt     | scope失効、費用上限、結果不明          |

## 4. Tool一覧

| ID                          | 表示名                            | 状態      | 実行場所               | effect                                    |
| --------------------------- | --------------------------------- | --------- | ---------------------- | ----------------------------------------- |
| `visual-scribe`             | 会話図解 · Visual Scribe          | ready     | Web browser            | local-pure。copy／SVG持出しのみ            |
| `rockstar-amc`             | AMC — Goal・部隊・進捗            | ready     | Web / 本人別D1         | 計画生成＋本人の台帳保存。Webからsi直接起動なし。ローカルCodex CLIは別入口 |
| `rockstar-csv-cleanup`      | CSV整形・検査・納品               | ready     | Sky Cloud / Web        | local-pure相当。販売・共有は別作用        |
| `rockstar-markets-analysis` | RockstarOS Market Scanner         | ready     | Web / offline backtest | remote-read＋PAPER記録                    |
| `mercari-revenue`           | メルカリ収益スターター            | ready     | Web / 将来Connector    | draftはpure、出品等はexternal-write       |
| `fashion-brand-ops`         | Instagram運用・受注型ブランド管理 | ready     | PC MCP                 | read／draft／external-writeを操作別に分離 |
| `rockstar-ip-studio`        | IP Studio — SNS・ゲーム・音声      | candidate | PC / Provider          | 生成・配信・ゲーム提出を別capability化   |
| `coconala`                  | ココナラ                        | ready     | Web                    | 応募前チェック＋owner別の案件記録         |
| `mr-free-article`           | 記事の無料版メーカー              | ready     | Web                    | local-pure                                |
| `mr-citations`              | 出典整理ツール                    | ready     | Web / PC               | local-pure                                |
| `mr-delivery`               | 納品記録の照合                    | ready     | PC                     | local-pure                                |
| `rockstar-ledger`           | サブスク顧問                      | ready     | PC MCP                 | local read-only                           |
| `rockstar-legal-intake`     | 法務受付                          | ready     | Web / 任意si           | local整理＋料金gate受入後にremote-read     |
| `rockstar-patent-assistant` | 特許出願アシスタント              | ready     | Web / 任意si           | local draft＋料金gate受入後にremote-read   |
| `faster-whisper`            | 文字起こし候補                    | candidate | PC                     | 未接続                                    |
| `transformers-js`           | ブラウザsi候補                    | candidate | browser                | 未接続                                    |
| `playwright`                | 許可Web操作候補                   | candidate | PC / Cloud             | 未許可                                    |
| `jev-ultrafast`             | 選択型browser agent候補           | candidate | 本人PC                 | 未接続・未実行                            |
| `openjev`                   | local typed-decision候補          | candidate | GPU PC                 | 未導入                                    |
| `jevlike`                   | 判断model研究候補                 | candidate | si Lab                 | 研究限定                                  |
| `jev-trader`                | 市場判断研究候補                  | candidate | PAPER sandbox          | LIVE禁止                                  |
| `awesome-jev-by-typesafe`   | Jev開発reference                  | candidate | 文書                   | 実行しない                                |
| `typesafe-computer-use`     | Mac画面操作候補                   | candidate | 隔離macOS              | observeから開始                           |
| `jev-review`                | code review候補                   | candidate | 本人PC                 | 自動変更禁止                              |
| `jev-router`                | model routing候補                 | candidate | 本人PC                 | routing-only                              |
| `jev-browser`               | 連続browser操作候補               | candidate | 本人PC                 | 未接続・未実行                            |
| `mobile-jev`                | Android操作候補                   | candidate | 隔離試験端末           | 個人端末禁止                              |

### 大学別SkyのNFC入口（2026-10-13）

目的と体験: NYU、FIT、Columbia、Fordham、John Jayのシールをスマートフォンで読むと、大学名を示す既存Sky画面へ入り、Agent発見・購入済み一覧・成果・接続・Zema仕事管理への操作を使う。RockstarOSの導入は不要。iPhoneは対応機種でNDEF HTTPS URI読取り後の通知を本人が開き、AndroidはOS版と設定に応じてリンクまたは通知を開く。PWA追加は本人操作であり、NFCにSky実行体を格納しない。

入力/出力/状態: 公開URL `https://avoado.si/os/sky/campus/{campus}/hub?source=nfc` を1件のNDEF URIとして書く。`campus` は5つの固定IDのみで、不明なIDは404。Sky画面は大学名と大学別文脈を示し、おすすめの既存Toolを大学別に選び、同じSky Marketplace/成果/接続/Zemaを開く。大学名は認証や在学証明ではない。本人、購入、Agent実行、MCP無料枠は既存のサーバー側契約で判定し、タグを複製しても権限は増えない。一般5枠・対象学生6枠の本番照合は別gate。

保存/失敗/復旧/承認: タグのNDEF URLは公開情報のみで秘密・認証情報を保存しない。書込み時は読み戻し、大学名、正規URL、Sky操作を実機で確認する。破損・読取不能時は書き直すかQR/手入力の同URLで復旧。タグ書込みと物理設置は機材と現物が必要な別の受入。ROCKはWeb配備と5 URL、OWNERは現物配置、JOINTはiPhone/Android読取りと本人A/B、決済/Provider/費用境界を確認する。大学別の機能は既存Skyの文脈と導線から始め、学生6枠や有料追加の提供を未検証で宣言しない。

### Columbia Sky NFCカードの英語入口（2026-10-12）

`/sky/campus/columbia` は、既存の `mr-citations`、`rockstar-amc`、`rockstar-patent-assistant` を `lang=en&entry=columbia-card` 付きで開く英語の案内面である。カードは公開URLだけを持ち、利用権・本人情報・鍵を付与しない。入口とTool説明は未認証でも読める。大学名は `lib/sky-campus.ts` の設定へ集約し、Columbiaの文字名だけを表示して紋章・ロゴは使わない。物理カード、転送、匿名集計の詳細契約は `docs/sky-nfc-columbia.md` を正本とする。

- `mr-citations`: 英語画面はブラウザ内だけで処理し、`## Sources` を出力する。入力・結果を外部へ送らず、既存の日本語入口とPC adapterは変更しない。
- `rockstar-amc`: 英語カード面は Goal → Plan → Work → Waiting for review → Accepted の手動状態と英語テンプレートをbrowserのlocalStorageへ保存する限定入口で、LLM・有料実行・本人別D1・Zemaの正本台帳を呼ばない。既存の本人別AMC Goalを表示・更新・受入する機能ではなく、別端末や標準AMCへ自動同期しない。復旧は同じbrowser storageから再開するか、この限定下書きをresetする。正本Goalの保存・再開・検収は従来どおり認証済み `/zema/amc` を使う。
- `rockstar-patent-assistant`: 英語画面は端末内の発明整理、US向け明細書・請求項・150語以内の要約、USPTO Patent Public Search・仮出願案内、Columbia/CTVの一般的注意を出す。`entry=columbia-card` では研究ボタンを表示せず、`/api/patent-research?entry=columbia-card` もbody読取り・認証・料金判定・Provider初期化より先に403で拒否する。カード外の既存日本語利用は変えず、カード外の `lang=en` 研究は英語promptを使い、既存の認証・service scope・料金gate・公式domain制約を通る。
- 保存・失敗・復旧: CitationsとカードAMC、カードPatent draftはclient内処理であり、カードから外部API費用を発生させない。ページ再読込時の扱いは各限定UIに従い、オンライン研究の失敗を自動再送しない。カード無効化や未登録tagはCampusの既存安全入口へ戻す。
- 合格条件: `tests/sky-nfc-columbia.test.mjs`、`tests/campus-store.test.mjs`、`sites/avocado-mini/tests/preorder.test.mjs` で英語文字列、query gate、登録tagのredirectと匿名event 1件、CSV、最大長tagのQR SVG、Worker転送を検証する。実物NFC/QRのiPhone・Android受入、本番配備、Columbia名称使用許諾はこの実装合格へ含めない。

## 4.5 AMC — Goal・部隊・進捗

SPIDER cycle 47: 観測元はcanonical repository内の通常ファイルを一度だけ安全にopenし、位置・BigInt file identityを確認した同じFDから読み、失敗時にも閉じる。内部symlinkと初期absentは維持し、途中消失・不一致は観測失敗へ戻す。hashは取得済みBufferを使い、本人承認やtask受入へ自動昇格させない。詳細・試験境界は[AMC観測読取り設計](amc-goal-orchestrator.md#spider-観測元ファイルの安全な読取り)と[証拠](evidence/spider-observation-source-read.json)。

### 目的・利用者・一周の体験

依頼をGoalと意図へ整理し、担当、工程、成果物、合格条件、進捗を本人が一つの台帳で扱う第一者Tool。Tool IDは`rockstar-amc`、主担当はROCK / H1、継続作業はAMC02の限定Web統合である。任意の文章を理解して実行するsi、全製品の自律開発、実機制御Toolとしては扱わない。

SkyのTool入口から`/amc`を開き、Zemaの依頼引渡し・埋込み画面からも同じ受付を使う。「作りたいもの→できたら完成となるGoal→守る意図」を本人が確認して、限定された準備計画を保存する。新規依頼は4役割（設計・実装・検証・統括）と7工程の共通テンプレートへ置く。これは依頼の意味理解や網羅性を実証した分解ではない。最初の3工程で対象コード・要件・不足・具体工数を再確認し、重要な未決や範囲追加は本人へ返す。

準備計画は承認済みを表す`active`となるが、7工程はすべて`pending`であり、siや作業processは動かない。本人が別環境で行った開始・成果提出・独立検収を台帳へ記録する。Zemaには「計画保存」「記録更新」というTool操作の結果を表示し、これをGoal達成や成果物完成と表示しない。

既存AMCの5師団32部隊は正本snapshotの読み取り専用ボードとして保持する。新規依頼用4役割はGoal内だけの担当であり、正本の32部隊・製品task・実績を置き換えない。既存standalone HTML、CLI、JSON／指示文exportも維持し、Web保存へ勝手に移行・統合しない。

### identity・責任・実行先・費用境界

- 第一者組込みToolとして既存Web buildに含める。実装版はGit／build候補、計画形式は`amc-goal/1`、依頼原文は`amc-request-brief/1`で追跡する。独立したmodelや第三者packageを導入しない。
- RockstarOSは入力検査、本人別保存、状態遷移、revision競合、証拠参照、失敗表示を担当する。利用者が依頼・Goal・意図、本人の成果、承認・検収を決める。
- 実行先は認証済みWebと既存D1。`lib/amc-tool.ts`のAMC処理を`lib/workflow.ts`の仕事契約へ接続する。新しいWorker、DB、常駐executor、外部si契約は追加しない。
- Web側のmodel、LLM、remote executorは未接続。公開、外部送信、課金、契約、実機操作、秘密鍵・資産移動、実売買は準備計画の承認対象外。Tool料金・実費の新たな徴収経路は作らず、既存の料金保留を維持する。
- 本人がGoal JSONを書き出し、ローカルで`mission:codex run --allow-codex-upload`を明示実行した場合だけ、CodexへGoalと関連repository文脈を送る。`codex exec`は一つのready taskを`workspace-write`・追加承認なしで処理し、結果が揃っても`submitted`止まり。失敗・不明・人の判断待ちは一時停止または失敗記録とし、`verify_task`・全体受入を代行しない。これはWebサーバー側のexecutorではなく、元D1記録へ自動同期しない。
- APIの本人認証は保存ownerを分離する。Goal内のactor／reviewer名・role・証拠参照は自己申告の記録であり、別担当本人の認証、署名、成果物内容の真正性を保証するものではない。

### 入出力・ID・size

- 新規入力は`request`（依頼）、`goal`、`intent`。依頼・Goalは各8,000文字以内、意図は2,000文字以内。ソフトウェアのローカル試作に限る入口で、未知の要求を勝手な別Goalへ読み替えない。
- importは最大1,500,000 byte（1.5 MB）のGoal JSON。構造・schema・親子・元条件・依存・保留・状態・提出者・成果物・履歴を`validateGoal`で検査する。読込みは登録された結果の真正性を証明せず、未検証の実機証拠を本番合格へ転用しない。
- `/api/amc`の書込みbodyは2 MB上限。HTTP認証とOrigin検査を行い、超過入力を途中で拒否する。standaloneのimport上限とWeb APIの上限を同じと表示しない。
- 履歴を含むWorkJob全体は1.9 MBまで。状態遷移と専用APIの両方で保存前に検査し、超過は413で拒否する。汎用`/api/work-jobs`でAMCを作成・更新せず、専用APIの認証・保存制限を迂回しない。
- 保存レコードの仕事ID、Goal ID、Goal revision、event IDを区別する。Goal更新にはeventの`expectedRevision`と一意IDが必要で、外側の仕事レコードにもrevision比較を適用する。
- 出力は保存済みGoal JSON、部隊・工程の状態、未検証条件、証拠への参照、siへ手動で渡す指示文。成果物pathは予定・参照であり、保存操作だけで実ファイルを作成済みにしない。exportやコピーもsiへの送信成功ではない。

### 状態・承認・失敗・再開

Goalの`draft → active → paused / accepted`、taskの`pending → running → submitted → done`と`blocked / failed`は既存`applyGoalEvent`を通す。前提の独立検収、同じ出力pathの排他、同時作業設定、料金等のholdを維持する。`active`は準備計画の承認、`running`は本人が記録した開始であり、si稼働の観測結果ではない。

`done`には成果提出と実行者と異なるreviewerによる条件別証拠が必要。子の合格だけで親を完了にせず、親の元条件も検収する。全task受入後に本人が全体条件の証拠付き`accept_goal`を行って初めてGoalを受け入れる。新規のphysical／external／build／未分類leafは第一版では着手不可。holdは子へ継承し、設計準備だけ許可する細粒度adapterは未実装のため安全側に止める。

- 同じevent ID・同じpayloadの再送は二重計上しない。同じIDで内容が違う場合、古いrevision、本人以外の仕事ID、不正schemaは拒否する。
- 認証・Origin・size・競合・保存失敗を成功通知に置換しない。競合時は最新の本人レコードを読み直し、未保存操作を照合してから再入力する。
- 通信断や結果不明時は保存済みrevisionとevent IDを再読込し、同じ操作の成否を確認する。別IDを作って無条件に再送しない。外部作用自体はこのToolから起動しない。
- `pause`は台帳上の中断で、別のsiやPC processを停止する命令ではない。検収待ちの出力lockは維持する。失敗から再開する場合は理由・証拠を残し、前試行を消さない。
- WebがofflineならD1の新規保存・最新取得を保証しない。未保存を明示し、手動exportと既存standaloneの利用を区別する。両者の自動同期や競合自動mergeは行わない。

### AMC importの中断と競合（2026-10-11、WEB04）

Goal fileの読込中は検証・保存を無効にして状態を表示する。別file選択、手入力、reset、unmountは読込世代を進め、先に開始したfile.textの遅延完了で現在の編集を上書きしない。本文は既存の編集欄とvalidatorへ渡し、読込完了をschema合格・Goal受入・外部実行へ昇格させない。保存schema、import上限、専用APIとrevision契約は維持する。回帰は連続選択、手入力優先、reset、読込失敗を対象とする。

### 保存・privacy・保持・削除・互換・復旧

2026-10-05 契約復旧：既存ZemaのWorkPlanはschemaVersion 1、objective、templateから固定するapprovalGatesを持ち、更新競合はWorkJob revisionで判定する。planのない旧payloadは読取時に補い、読取だけではDBを書き換えない。通常jobのobjective編集は最初の実行記録前だけ許可し、利用者入力からgateを緩和できない。AMCのplanは互換表示用で、変更は引き続きamc_eventとGoal expectedRevisionの専用契約を通す。listAmcは認証user別の最大100件の要約のみ返し、Goal本文・手順・履歴を一覧へ展開しない。cloud-agentの記録には同一owner/親jobの既存委任と保存見積、結果には完了状態・保存成果・usage receiptを照合する。これは既存の保存契約の復旧で、外部実行・予算承認・権限付与ではない。再送は同一commandを返し、競合は409と最新読取で復旧する。合成DB/実routeコードの回帰はtests/workplan-reconcile.test.mjsで確認し、本番本人認証・公開受入は別とする。


明示して保存した依頼本文、Goal、意図、手動進捗、証拠参照を既存`work_jobs.payload`へ保存する。レコードは認証userで取得・更新を絞り、更新前revisionのcompare-and-swapを通す。別userのIDを知っていてもそのGoalを取得・更新できない。新しいtableやDBを増やさない。

これは本人のWebアカウント領域への保存で、端末内だけの保存とは異なる。秘密・資格情報・原稿・不要な個人情報を入力しない。Web保存・画面操作だけではLLM、model provider、外部executorへ本文を送信せず、新たな本文telemetryを追加しない。ローカルCodex CLIを明示実行した場合はGoal内容と関連repository文脈がCodexへ送られる。暗号化された成果物保管や署名済み監査をこのpayload保存だけで保証しない。

専用の自動削除期限、AMC削除API／完全消去、保持期間、バックアップ復元の運用受入は未確定。既存仕事レコードとして保持する現状を明示し、「7日で消える」「停止すれば削除される」と表示しない。JSON exportは本人が管理する控えで、D1のバックアップ成功の証拠ではない。削除・復元契約を採用する前にROCKが実装と復旧試験を用意し、OWNERが保持方針を決める。

読込みは対応するGoal schemaだけを受け入れ、unknown field／版の扱いは既存engineのvalidatorに従う。schema・テンプレート更新で古い条件や証拠を自動変換しない。更新・rollbackはWeb build単位で行い、先に書き出したJSONとsource snapshotを残す。旧版が保存済みschemaを読めない場合は書込みを止め、対応版への復旧か明示migrationの判断を求める。

### 合格条件・環境・残る判断

限定Web統合の合格対象は、本人別create/list/get/event、再送・CAS競合、body上限、認証・Origin拒否、import負例、準備計画の4役割7工程・全pending、32部隊のread-only表示、GoalとTool操作成功の分離、JSON／指示文exportである。既存のengine／templateの純粋テストと、実D1／認証を伴うAPI、実ブラウザ、配備readbackを別の証拠として扱う。

実ブラウザではSky→Zema→AMC→本人用開発DBへの保存→reload後の履歴選択・復元を確認した。CodexのGoal保存・結果JSON選択案内も表示を確認した。提出・別担当検収・最終受入の状態遷移は自動試験で確認し、実ブラウザの全操作受入とは分ける。ローカルCodex CLIは隔離した一作業で実際に成果物を作り`submitted`まで記録した。[試験記録](evidence/amc/codex-local-smoke.json)。本番配備、他端末復元、Webからのsi直接実行、model導入、実機成果の受入は未実施。`ready`登録や単体試験の合格からそれらを推測しない。

未決は、保持・完全削除（OWNER方針＋ROCKの消去／復元試験）、認証済み別担当の検収（ROCKのrole／actor設計）、LLM・実行先接続（OWNERの対象／費用／送信同意＋個別adapter受入）、実ブラウザ／配備（同一候補の導線と本人分離のreadback）で閉じる。これらがない段階では新しいmodelやcloud環境を契約・導入せず、既存準備計画と手動台帳の範囲に留める。

ローカルの追加入口（2026-11-04本人指示）: `npm run amc:cycle -- demo`、自然文からのread-only計画、営業18役/開発21役への逆算割当、明示承認後の有限Codex実行、別process read-only検収と安全な局所不備の上限内再計画を[既存Goalへ接続](amc-goal-orchestrator.md#goalから逆算するローカル実行と再計画)。入力はGoal/意図/条件/依存/役割/期限/上限、出力は未承認plan・私有run内のGoal正本/receipt/成果物hash。停止・不明結果はintentを残し再送禁止。最終OWNER受入、外部action hold、Sky authorityを維持する。実model費用のmeter、本番Jev、Web保存との自動同期は未接続。既存fixture専用autonomyを実executorへ偽装しない。

正本: [AMC Goal Orchestrator](amc-goal-orchestrator.md)、[AMC部隊と進捗](mission-control.md)、`scripts/amc-request-plan.mjs`、`scripts/amc-goal-engine.mjs`、`scripts/amc-codex.mjs`、`scripts/amc-goal-cycle-cli.mjs`、`lib/amc-tool.ts`、`lib/workflow.ts`、`app/api/amc/route.ts`。

### 部隊ボードの文字列表示境界（SPIDER cycle 42）

読み取り専用の部隊ボードは、正本snapshotのdivision名・squad名・IDを表示データとして扱う。JSON埋込みのscript終端対策に加え、部隊一覧はDOM要素を生成して本文を`textContent`、IDを`dataset.squad`へ設定し、HTMLへ連結しない。選択後のフォーカスはその描画で生成したbuttonのMapから戻し、IDをCSS selectorへ連結しない。

引用符・タグ・event属性・CSS記号を含む合成IDでも文字として表示し、32部隊の選択、`aria-pressed`、保存済み選択の復元とフォーカスを維持する。変更する保存は従来の表示用選択状態だけで、Goal・project台帳の変更、外部通信、実行権限を追加しない。描画の失敗はGoal完了に換算せず、正本と対応版テンプレートからsnapshotを再生成する。既存の書き出し済みHTMLは自動更新されない。

[検証記録](evidence/spider-mission-squad-dom.json)は部隊表示に限定する。mainで既に確認したAMC export契約や生成資料の不整合、他のCodeQL／依存／秘密候補は別途修正し、今回の表示試験を全体受入へ転用しない。

### 担当Gitから可変計画を作るローカルAMC（AMC06）

目的は依頼ごとの具体的な作業・担当・依存を組み立てること。`npm run amc:workbench` の127.0.0.1専用画面で、担当Bot・依頼・任意の意図を選び、Codexに共有する入力とGit資料を確認して計画を生成する。追加指示で候補を見直し、既存Goalの成果や履歴を保持する。ROCKはread-only planner adapter、proposal検査、既存engineでのdraft変換、保存と停止を実装する。Codex／GitHubは既存認証を使い、新しいAPI key・model契約は作らない。

入力は依頼8,000字、意図2,000字、累積追加指示8,000字まで、既存Goalは要約だけ。生成候補は可変task・担当・対象path・依存・成果物・合格条件・質問・仮定を持つ。Git基準と再計画元をadaptiveBriefへ保存し、原本のGoal ID／revision／承認／成果を別候補へ移したことにしない。モデルの承認・実行・検収記録は受付けず、必ずdraftから既存の計画承認と状態遷移を使う。

画面は同一origin/session token/Host検証、ループバック限定。offline exportのconnect-src noneは維持する。送信前の明示操作、1件ずつの有界実行、停止時の子process終了、失敗時の原文保持と手動再試行を備える。生成物はGit管理外のローカル作業フォルダ、Goalの保存・復元は既存機構。raw入力を公開Gitへ保存しない。許可が必要な外部作用は既存holdを維持し、計画だけで実行権限を付与しない。

合格条件は可変件数・依存・参照・hold、不正応答、同意前未起動、接続元／token拒否、停止、旧Goal不変、追加指示と遅延応答、実モデルの具体的計画。未決事項はモデルが質問として返し、本人の回答を次の候補へ取り込む。[入力・状態・保存・復旧・検証](amc-goal-orchestrator.md#ローカルamcで依頼に合わせて計画するamc06)。公開Sky/ZemaのaiPlannerConnected=falseやWeb実行境界はこの開発入口の追加で変更しない。

## 5. CSV整形・検査・納品

公開接続状態の`csvPayments`はCSV専用Webhook、同一originのStripe設定、DB/R2を確認し、一般Marketplaceの`payments`とは別に返す。CSV専用secretをMarketplaceへ転用しない。利用案内は「購入・販売」と「CSVの50円試験」を分けて表示する。`live`は設定確認であり、新規実決済や全商品の販売受入を証明しない。

### 目的と一周

利用者がCSV一件と、列名、列順、空白、重複、並び、文字codeの指示を送る。受付がsizeと変換可能性を検査し、決定的に変換する。別検査が入力、出力、変更報告を照合し、結果CSV、変更報告、検査JSONを一組で渡す。

### 詳細契約

- 入力: CSV一件、最大10 MB／50,000行／100列、変換指示。
- 出力: 変換CSV、変更report、独立inspection JSON。
- 保存: 暗号化private storage。受付から7日で取得拒否、または本人削除。
- 受付衝突: 同owner・同入力/指示の再送は同じ受付を返す。別ownerまたは異なる入力は409。R2入力keyは受付IDだけで共有せず、挿入試行ごとのUUIDを保存rowへ結ぶ。同時受付の敗者は自分の未採用objectだけを削除し、INSERT応答が不明なら保存rowを照合する。照合不能時は先に入力を削除しない。旧固定keyの受付も保存rowのinput_keyで読み戻す。
- 合格条件: `scripts/check-csv-storage.mjs`で既存ID攻撃・同時受付・private成果4種・別owner拒否・再起動・本人削除・期限切れを実Worker/D1/R2で確認する。合成ownerを本番ログイン受入へ換算しない。
- 再試行の期限: initial/quality_failed retryともprocessing claim前に保管期限を確認する。期限切れならowner rowとR2 objectsを削除し410を返し、attemptを増やさず処理しない。期限内の再試行成功、匿名/別ownerの拒否、期限切れの不実行と物理削除を同じAPI回帰で確認する。
- 禁止: 値の推測、文字列の勝手な数値化、複数file結合、外部市場代理操作。
- effect: 変換はTool内。buyer共有、販売、入金、返金は別adapter／承認。
- 完了: 3成果のhashと検査合格。手入力入金をWallet収益にしない。
- 失敗: 破損、上限超過、曖昧指示、非決定変換は`needs_review`または拒否。

正本: [CSV business v1](csv-business-v1.ja.md)、`lib/csv-transform.ts`、`lib/csv-job-store.ts`、`data/csv-business-tasks.json`。

50円試験はROCKの受付・Stripeの決済・本人の最終支払いを分ける。CheckoutはJPY 50を送り、Adaptive Pricingをsession単位で無効化して換算表示を出さない。決済復帰URLのjob IDは本人の保存済み受付と一致した場合だけ対象を表示・focusする。`stripe_verified`かつ`completed`で成果取得、`canceled=1`かつ`unpaid`で未払い案内、それ以外は照合待ちを表示する。URLだけで入金・成功を認定しない。ページ更新は同じ受付を復元し、再課金・再実行を行わない。受入は実機で金額・店舗名・キャンセル／成功の復帰・成果物hashを照合し、通知重複とowner分離はAPI fixtureと本番再送で別検証する。Apple Payは対応環境で本人が確認し、未試験を合格にしない。

### CSVの応答喪失と保存の保護（2026-10-11、WEB04）

ファイル選択inputは親ラベルの範囲内へ配置し、キーボードfocusをラベルのoutlineで示す。不可視inputが390px画面から55pxはみ出す旧表示を修正する。

受付前に本人scopeを取得し、同一受付ID・file・指示・sample・trialを一つの操作としてメモリ内に保持する。POSTは確認済みscopeを添え、serverは現在の認証ownerと違えば書込前に拒否する。既存clientのheaderなし経路と保存rowは互換読取を維持する。処理中・応答不明の二重クリックは新しいIDを作らない。同じ内容の再確認と、警告を読んだ後の新規受付を分ける。401では以前の仕事一覧を消し、別タブで再認証して元ownerへ戻るまで再送しない。malformed／途切れたerror bodyは確定拒否にせず、元の操作を保持する。

serverの完成状態更新やevent追記の応答が失われても、保存rowを照合するまで成果物を削除しない。既にcompletedなら同じ成果参照を返し、失敗への更新はowner・revision・attempt・inputの同じ処理だけに限定する。acceptedのevent失敗は同じ入金条件で明示再開でき、処理開始直後の一時読取失敗はquality_failedへ復旧する。未知の状態では私有objectを保護し、既存retry／本人削除／retentionへ任せる。

event追記はowner・job ID・inputの世代を照合し、現在revisionが記録対象より古い場合と`cleanup_pending`では拒否する。削除後や同IDで別inputを作り直した後に古いeventを復活させず、同じinputが明示再開で先へ進んだ場合の正当な遅延eventは残す。実D1/R2で旧eventの復活を再現し、削除・同ID再作成・並行再開を回帰で確認した。event形式、retry、支払い、7日の取得期限、削除契約は変更しない。

`node scripts/check-csv-process-crashes.mjs`はPOSIX用の診断であり、合成入力と実local D1/R2を使用してNode／workerdのprocess groupをSIGKILLし、同じ保存先で再起動する。claim直後・R2 stream書込中・一部成果保存後の3地点では`processing`が残り、retry／削除を拒否し、期限後の自動回収も対象外である。completed commit後は成果を読み戻せるが直後のeventは欠け得る。部分cleanup後は`cleanup_pending`から再回収できる。5地点の診断合格はこの現状を正確に観測した意味であり、processingの復旧合格ではない。実HTTP認証・browser・本番Worker・課金の受入と分ける。

process自体がprocessing中に強制終了した場合のlease回収は未実装であり、自動・手動の再実行成功を宣言しない。保存形式と削除契約を伴う追加復旧案は未適用。合格範囲は既存claimの応答喪失、同時受付、owner切替、完成直後の障害、同一内容の明示確認の回帰とローカルD1/R2であり、実課金・外部市場・Queue受入ではない。

## 6. RockstarOS Market Scanner

- 目的: 型付き価値対象を登録し、価格・需要・PAPER履歴を検証する。
- 入力: 対象type、説明、価格、供給量、注文案、本人承認digest。
- 出力: PAPER quote、risk判定、position、event、receipt。
- 実行: Web市場。外部Polymarketは公開dataのread-onlyと固定commit offline backtest。
- 保存: market、order、position、eventをownerとmodeで分離。
- 禁止: 秘密鍵、LIVE切替、外部注文、実Wallet移動、simulation PnLの実収益化。
- 完了: 同一digestの本人承認後にPAPER台帳が一度だけ更新される。
- 失敗: 外部取得失敗をsampleで補完しない。unknown marketや不正数値を拒否。

正本: [Everything Market / Fund](everything-market-and-autonomous-fund-20260913.md)、Polymarket sandbox（削除済み）。

## 7. メルカリ収益スターター

原稿作成はowner・保存ID・正規化済み商品条件で同一操作を照合し、時刻や承認済み状態を巻き戻さず保存結果を返す。同時createの競合も本人別に読戻す。応答不明時は入力とIDを画面内に保持し、同じ内容で本人が再確認する。新規登録/状態変更は確認まで停止、保存済み原稿は再読込可能。PATCHはrevision競合拒否を維持する。未確認入力のタブ終了・crash復元、実出品・実取引は別の未受入条件。

- 目的: 所有在庫から出品原稿、実費後見込み、確認、取引完了までを管理する。
- 入力: 所有商品、状態、価格、販売手数料、送料、仕入原価。
- 出力: 出品draft、見込み手取り、確認事項、取引状態。
- 個人メルカリ: 本人が公式画面で出品・連絡・発送・出金する。
- Shops: 日本固定IP、公式API契約、token、個別承認後だけConnectorを使用する。
- 保存: owner別listing draft、費用、状態。個人credentialは保存しない。
- 禁止: 無人出品、大量再出品、購入、message、発送、出金。
- 完了: Providerが取引完了と入金を確認した売上だけEarning Receipt候補になる。
- 失敗: 自己申告売上は未検証のまま。販売や利益を保証しない。

正本: [Mercari revenue loop](mercari-revenue-loop.md)、`lib/mercari-revenue.ts`。

## 8. Instagram運用・受注型ブランド管理

### 中の四system

1. Campaign Autopilot: 目標、商品、予算から市場仮説、content plan、draft、approval requestを作る。
2. Sales Concierge: DM履歴と購入意向から返信案、見積り、次の一手を作る。
3. Production Cockpit: paid orderから資材、原価、能力、納期、工程、発送を管理する。
4. Management Dashboard: 広告、DM、注文、粗利、制作結果を次の仮説へ返す。

### 詳細契約

- 入力: brand policy、product、goal、asset、social account ref、顧客event、決済event。
- 出力: plan、draft、approval request、DM draft、order、production task、analytics。
- 実行: 本人PCのNode MCP。初期Providerはmock。
- HTTP認証: 固定bearerを設定した構成ではOriginによる認証mode切替と`/connect`発行を禁止。ワンクリックsessionはbearer未設定・loopback bind・実peer loopback・exact origin／Hostに限定する。tenant境界は保持する。
- HTTP失敗: JSON構文、署名、Provider設定、その他の失敗を固定error codeへ変換し、入力本文や内部例外を返さない。実HTTP回帰で認証回避拒否と秘密fixture非表示を確認する。
- secret: `env://`またはvault参照。access token本文をDBやmetadataへ保存しない。
- external-write: 価格変更、外部生成、投稿、広告、DM送信、請求、返金、通知は操作別の署名付きapprovalが必要。
- money: `paid`／`refunded`は署名検証済みProvider eventだけが変更できる。
- 冪等性: provider event ID、run ID、approval digestで重複を拒否。
- 完了: draft作成と外部投稿成功を分け、productionはpaid orderと能力計画を結ぶ。

正本: [Fashion Brand Ops integration](fashion-brand-ops-integration.md)、`toolkits/fashion-brand-ops/README.md`、同toolkitのruntime／tests。

## 8.5 IP Studio — 交換可能な制作・配信・ゲーム展開

公開Skyの専用画面では、スマートフォンと端末判定前／判定不能時にPC内アプリへのリンクを出さず、PCの起動とスマートフォン連携未実装を案内する。PCでは起動確認が未取得であることを表示して既存loopback入口を維持する。ライセンスのloopbackリンクも同じ条件で非表示にする。本人のPC／スマートフォンのloopbackをクラウド実行先と見なさず、外部生成・投稿・ゲーム提出には接続と個別承認が必要。受入はPixelでPC条件が表示され、専用画面ボタンがないこと、PCで起動条件と入口が保たれること。

2026-09-30追加：人・端末・サービスへの適合とGTAを含むadapter要件を[Sky MCP設計](sky-mcp-architecture.md#2026-09-30-人端末サービスへの適合とgta)へ追記。個人profile、端末能力、接続先capabilityを分離し、GTAの版・起動・入力・ゲーム内si・制作・経済を個別に受け入れる。今回の追記は要件で、GTA adapterの実装・実ゲーム受入ではない。

IP StudioはHiggsfield専用の生成画面でも、Roblox／GTA専用の投稿画面でもない。同じIPを画像、動画、3D、音声、ゲームAsset、SNS素材へ派生させ、元IP、入力素材、権利、生成条件、版、公開先、反応を一つのlineageで管理する。Zemaが依頼と進行を持ち、Skyがcapabilityに合う接続先を選び、IP StudioがAssetの正本を持つ。

- 入力: IP／character ID、参考Asset、目的、必要capability、出力要件、品質条件、予算上限、privacy、商用権利、期限、許可送信先。
- Provider選択: 毎回選択、優先Provider＋許可済みfallback、本人policy内の自動選択。Higgsfield等の固有名は候補であり、job schemaへ固定しない。
- 生成capability: `image.generate`、`video.generate`、`model3d.generate`、`voice.generate`、`asset.transform`。
- 展開capability: `game.asset.publish`、`game.experience.publish`、`social.publish`、`reward.grant`、`analytics.read`。
- 出力: 共通Asset ID、出力hash、元IP／入力digest、Provider／model／版、provenance、権利条件、費用、Provider receipt、review状態、公開・ゲーム導入状態。
- external-write: SNS公開、広告、ゲーム提出、公開Asset更新、報酬付与は対象と内容を固定した別承認を必須とする。
- fallback: 新しい送信先、費用、権利条件、公開範囲へ変わる場合は再承認し、別attemptとして親jobへ結ぶ。
- 完了: 生成完了、review合格、公開成功、ゲーム反映、売上／反応取得を別状態にし、前段成功から後段を推測しない。
- 失敗: timeoutや結果不明はProviderへ照会し、同じ外部作用を自動再送しない。Provider失効後も過去Assetのprovenanceとreceiptを保持する。

接続契約の正本は[Sky MCP接続設計](sky-mcp-architecture.md)。現在のcatalog／接続画面は候補と設定面であり、Higgsfield、Roblox、YouTube、GTA等の本番成功を意味しない。

### IPキャラクターの音声会話・電話連携（2026-10-04）

利用者の「IPのやつに追加」により、RQ48のIP StudioへLiveKit Agentsを接続候補として追加した。制作した同じIPキャラクターと音声で話し、必要に応じて電話で応対することを目指す。主担当はSky / MCPのROCK、既存SKY07／SKY14に接続する。今回の実装は設定の保存・表示・依頼振分けであり、別アプリIP Studioの実行器、Agent配備、音声送受信、電話発着信は未実装・未受入。

- 利用体験: SkyのIP Studio詳細→「音声・電話の接続設定」→「LiveKit — IP音声・電話」で環境、サーバーURL、Agent名を保存。ルーティングの「IPの音声会話」「IPの電話連携」は独立した任意選択で、初期値は未選択。SIP参照IDは電話利用時のみ必要。Zemaでも同じ候補を選べる。
- 入出力と保存: owner別の既存`sky_provider_connections`へ環境、URL、Agent名、任意の発信用Trunk ID／着信用Dispatch Rule IDを保存。秘密情報、宛先番号、音声、会話本文は含めない。設定APIは未知field、資格情報やquery/hash/path入りURL、外部の平文WebSocketを拒否し、自己hostのloopback検証だけ`ws://`を許す。
- 状態: `setup_required`は下書き、既存DBの`ready`は画面上「設定保存済み」。設定保存を実接続へ昇格させず、catalogは`candidate`を維持する。番号取得・回線契約・発信を実行するAPIは追加しない。
- 後続runtime契約: IP／character IDと版、声の権利参照、言語、モデル、送信先、予算・時間上限をsessionへ固定する。`voice.session`、`telephony.inbound`、`telephony.outbound`を別capabilityとし、UIの`realtime_voice`／`telephony`は候補選択用の分類とする。本人・room限定の短命tokenをserverで発行し、AgentとMCPは既存Brokerの許可範囲内で実行する。発話や電話接続だけを外部Tool実行の承認にしない。
- 権限: マイク、カメラ、外部音声送信、録音、文字起こし保存を分けて同意し、録音・会話保存は既定OFF。発信は宛先、対象IP、目的、時間・費用上限を固定した一回承認、着信は承認済み番号・IP・応対条件に限定する。投稿やゲーム提出と承認を流用しない。
- 失敗・停止・復旧: 保存失敗は理由を表示して再編集する。後続runtimeは切断・失効・時間超過で送信を停止し、結果不明の発信を自動再送せずProvider session／call IDを照会する。再起動後は通話を自動再開せず、別Providerへ無断fallbackしない。
- 完了条件: 今回は設定のowner分離、任意電話設定、秘密情報拒否、旧routing互換、Zema振分けを検証。実用受入は本体adapter、声・IPの権利、LiveKit環境、モデル、番号・回線と費用の確定後、日本語会話、割込み、停止、取消、再接続、発着信と費用receiptを別途検証する。
- 外部依存と未決: LiveKit・Agent・音声モデル・電話回線はEXTERNAL、本体との縦断接続はJOINT。OWNERが利用先と契約・費用上限を決める。Manus Cueの投稿はクラウドPC／電話番号という体験の参考で、公式API・利用条件が未確認のため実行adapterや接続済みProviderには登録しない。

実装: `lib/sky-connections.ts`、`lib/operations.ts`、`components/sky-connection-center.tsx`、`components/sky-chat-workspace.tsx`、`lib/sky-routing.ts`。検証: `tests/operations.test.mjs`、`tests/sky-routing.test.mjs`。公式資料: [LiveKit Agents](https://docs.livekit.io/agents/)、[電話連携](https://docs.livekit.io/telephony/)、[OSS](https://github.com/livekit/agents)。

### 本人用保存のアカウント切替（Material・ココナラ・メルカリ、2026-10-11）

本人用の保存が成立する前に通信が失敗し、別アカウントで再認証すると、同じ入力とIDを新しい本人へ新規保存できる隙間があった。3つの画面は認証済み一覧GETの`ownerScope`を未確認操作へ固定し、明示再確認の直前にもGETで一致を確認する。本人不明・別アカウントではPOSTせず、入力と元IDを保持する。直前GET後の切替も、mutationの`X-Rock-Owner-Scope`と現在の`requestUser`をAPIで照合して409で拒否する。

scopeは非秘密の意図識別値で、認証や権限を与えない。既存API clientのheader省略は従来契約のままで、新UIではscope確認を必須にする。元アカウントへ戻れば同じIDで再開でき、元アカウントが現在の保留解除を明示したときだけ入力を残して新しい操作IDから始める。別アカウントへの旧入力の移し替えは行わない。解除は保存済み記録を削除しない。legacy client、タブ強制終了・crash後の復旧はこの保証の対象外。実route／全SQLite migration／component回帰と、合成本人の実Mercari画面でB保存0件→A復帰後1件→再読込を確認し、実取引・外部Provider・本番本人認証とは分ける。

## 9. ココナラ

Skyで`coconala`を選ぶと`/sky/tools/coconala`へ直接進む。同じ画面の「案件管理」と「応募前チェック」で下記2機能を切り替えられる。独立した「受託チーム」アプリや別のSky Toolは作らない。旧`/coconala-team`はこのSky画面へ転送する。

### 応募前チェック

- 目的: 依頼文と提案文から、単発・非同期案件として条件が合うかを送信前に確認する。
- 入力: 依頼文、提案文、契約形態、発注率等の本人確認情報。
- 出力: eligibility、理由、要確認事項。
- 実行・保存: browser local処理。本文を永続化・外部送信しない。
- 禁止: 自動応募、返信、受注判断、入金確認。
- 完了: 判定理由を表示し、本人が元pageの条件と規約を確認する。
- 限界: 規約適合、受注、報酬を保証しない。

正本: `lib/mr-tools.ts`、`toolkits/mr/rock_star_tools.py`、固定Mr.原本hash。

### 案件管理

- 目的: 代表者が顧客の受注・入金と担当者への発注・支払を、案件ごとに分けて管理する。複数担当者へ割り振る場合も、担当者ごとに個別案件と事前合意を作る。
- 入力: 顧客の案件参照、委託範囲、納期、検査、修正、権利、受注額、販売手数料の見込率、担当者の固定報酬と支払期日。規約確認、顧客へのチーム制作説明、担当者への条件明示の参照記録を必須とする。
- 状態: `draft → assigned → delivered → accepted`。担当開始後の報酬条件は黙って変更せず、新しい合意を別案件として記録する。入金、返金、担当者支払は状態と独立した記録であり、顧客入金を担当者への支払条件にしない。
- 保存: 認証されたownerごとにD1の`coconala_team_cases`へ保存。操作IDとrevisionの照合で重複・競合更新を防ぐ。画面は`/sky/tools/coconala`、APIは`/api/coconala-team`。
- 計算: 通常サービス22%を編集可能な見込率として初期表示する。3%は手数料後の見込手取りから逆算する参考ボタンのみ。税、追加費用、返金・修正リスクを含まず、見込差額を利益や実売上としない。
- 外部作用: ココナラの契約・メッセージ・入金照合、銀行送金、担当者への発注書送付は行わない。金額と参照番号は本人の手入力で、Provider確認済みの収益やWallet残高へ昇格しない。
- 失敗・受入: 未認証、他owner案件、古いrevision、過払記録、入力上限違反を拒否する。受入は下書き、事前合意、進行、個別入出金、owner分離と画面を確認する。実規約上の再委託可否、実際の入金・送金、税務・法務判断は別gate。

Pixelで保存済み成果を開き直したときの出力textareaは、背景と本文色をSkyの暗色面へ明示して可読性を保つ。復元した出力のスクリーンショットを合格証拠とする。

Pixelで結果の保存ボタンが縦に細く伸びる問題を確認したため、760px以下のチェック結果は見出しと操作列を縦配置し、ボタン列は折り返す。

案件の入力・編集中revision・メモ・手入力金額・外部明細参照・保留操作は、確認済みowner別の画面内memoryにまとめる。本人不明・別ownerでは旧入力と案件を隠し、元ownerで同じ入力・IDを戻す。未送信入力も離脱から保護し、dialogを閉じて再び開いても消さない。破棄・保留解除・再試行・古い編集操作は、元ownerと現在の入力／操作snapshotを照合する。編集開始後に同じ案件のrevisionが進んだ場合は古い条件を新revisionへ自動的に載せ替えず、入力を残して本人の再確認を求める。本人による有効な入力破棄後は、その入力に関する古い競合エラーを消し、破棄完了の案内だけを残す。拒否された破棄では回復に必要なエラーを維持する。

保存前のGET失敗から、以前の未確認POST/PATCHが失敗したとは判定しない。成功応答は既存の条件parser・ID・金額／履歴配列を検証し、作成時の条件、更新commandと進んだrevisionを確認してから保留を解除する。壊れた応答で画面を落としたり手入力入金を二重計上したりしない。API・保存schema・報酬条件・CAS・手入力を未照合とする契約は維持する。合格条件はowner切替、元ID再送、読取失敗、壊れた応答、古いcallbackと編集中競合の回帰、および合成本人のbuilt画面。外部契約・実入金・送金・本番受入は別とする。

案件保存の401・サインイン転送は本人認証切れとして扱う。入力は元ownerのmemoryへ保持して表示を隠し、本人の再確認後に復元する。ダイアログ内にも別タブのサインインと接続再確認を表示する。再確認はGETだけで、下書きの再送や契約・送金を行わない。チェック本文のserver永続保存は追加せず、案件管理の17項目と変更履歴は本人別D1へ保存する。10秒の通信期限と不正なJSON応答の検出は共通requestへ揃える。合格条件は匿名画面で保存不可・入力保持・Skyへの復帰先を確認し、認証済み端末でチェックと保存・再読込を別々に検証する。


案件作成・条件更新・進行・手入力の入出金記録では、通信期限切れや5xxなどの結果不明時に元の案件ID／操作ID・revision・入力を画面メモリーへ保持する。入力と別操作を止め、「同じ保存内容で結果を確認」からだけ同じ要求を再送する。自動再送はしない。再読込・別タブ認証の確認はGETだけであり、未確認時は既存共通hookでHome／Libraryなど同一タブのリンク移動を止める。別タブの認証とダウンロードは許可し、保存結果の確認後に移動を再開する。ページを閉じる前にも未確認状態を警告する。画面を閉じた後は本人別一覧と履歴を先に照合する。端末のlocalStorageへ案件内容は保存しない。

一覧GETには世代を付け、認証失敗・新しい本人別一覧・保存開始より前の応答を棄却する。遅いGETから旧案件や保存前の状態を復活させない。メルカリも同じ世代境界で、初回GETの空一覧が保存済みカードを消すことを防ぐ。

新規案件は最初の正規化済み条件を同じD1 payloadに保持し、後の条件編集後も元のPOST再送を同じ案件として読戻せる。新しい変更履歴には正規化済み操作を記録し、同一操作ID・同一内容の再送は最新案件を返す。異なる内容や操作証拠を持たない旧履歴の再送は409で止め、金額・履歴を追加しない。旧保存は読めるままにし、旧履歴のメモから操作一致を推測しない。受入は実API／SQLiteで本人分離・再送・後続編集を確認し、component試験では保存成立直後に応答を失わせ、案件と手入力金額が一度だけ増えることを照合する。これはココナラ側の受注や実送金の証拠ではない。


#### 発注前の下書き削除

不要な案件内容を本人が消せるよう、発注前の詳細画面に「下書きを削除」を置く。既存のSky配色・レイアウト・同一workspaceを保ち、対象名と取り消せないことを確認した後だけDELETEを送る。入力はcaseIdと最後に確認したrevision、出力はdeletedCaseId。本人セッションと同一originを要求し、D1のid・user_id・revision・draftを一つのDELETE条件で照合する。成功時は17項目の内容と変更履歴を含むその行を削除し、一覧から外す。担当開始済みの記録は消さない。

未認証は確認画面を保持して別タブ認証へ復帰する。別owner/不存在は404、古いrevisionや状態変更は409、不正入力は400。通信結果不明の場合は確認画面を閉じてGETで一覧を確認し、再読込からDELETEを自動送信しない。受入はowner分離・競合・状態変更のAPI/DB試験、実機で取消→記録保持→明示削除→再読込→D1行不在を照合する。削除はSky内だけで、ココナラの契約・連絡・送金を変更しない。進行済み案件の保持期間・削除方針と外部実取引の受入は未完了として分ける。

実装正本: `lib/coconala-team.ts`、`lib/coconala-team-store.ts`、`app/api/coconala-team/route.ts`、`components/coconala-team-workspace.tsx`、`tests/coconala-team.test.mjs`。参考: [ココナラ販売ガイド](https://coconala.com/pages/guide_sell)、[利用規約](https://coconala.com/pages/terms_user)、[公取委のフリーランス法案内](https://www.jftc.go.jp/freelancelaw_2025/)。

## 10. 記事の無料版メーカー

- 目的: 本人が使用権を持つ完全版原稿から、無料紹介版を作る。
- 入力: Markdown、無料範囲、summary、価格、残す有料内容、案内URL。
- 出力: 無料版Markdown。
- 実行: browserまたはAndroid固定Toolのlocal-pure処理。
- 保存: 入力と出力はclient／owner artifact。本文をtelemetryへ送らない。
- 禁止: 自動執筆、権利未確認原稿の利用、note投稿、販売。
- 完了: 入力schema、出力size、本人review。sample結果だけでは次stepへ進めない。
- 互換: `article-preparation@1`の二工程では出典整理後に実行する。

正本: [`contracts/article-tool.json`](../contracts/article-tool.json)、[`contracts/article-fixtures.json`](../contracts/article-fixtures.json)、`lib/mr-tools.ts`。

## 11. 出典整理ツール

- 目的: Markdown本文内のURLを重複整理し、codeや非link出典を壊さず一覧化する。
- 入力／出力: UTF-8 Markdown。PC Connectorは入出力各65,536 byte、3秒、同時1件。
- 実行: browser、PC固定CLI、Android固定Tool。
- effect: local-pure。network先の記事内容は読まず、URLを整理するだけ。
- 禁止: 出典の事実確認、引用妥当性の保証、本文内容の外部送信。
- 完了: 同じ入力から同じ出力、重複URL、CRLF、code、絵文字fixtureが一致する。
- 失敗: size、timeout、原本hash不一致、未知入力を拒否する。

正本: [PC citations adapter](pc-citations-adapter.md)、`toolkits/mr/pc_citations.py`、Android `article-tool`。 Darwinの終了観測とkillpgの競合時も、同じ未回収の子の終了とgroup memberを再確認する。実行中・追加member・観測不能では拒否を維持し、出力・3秒処理/2秒回収・固定CLI・原本hashを変更しない。

## 12. 納品記録の照合

- 目的: 契約条件、成果物、制作記録、独立reviewの不一致を納品前に発見する。
- 入力: 構造化された契約、成果物参照、制作log、別review。
- 出力: 一致、不一致、欠落のcheck report。
- 実行: 本人PCのPython。指定file以外を走査しない。
- 禁止: 品質の自動保証、秘密情報不在の保証、自動納品。
- 完了: 全参照file digestと照合結果を表示し、本人が納品判断する。
- 失敗: file欠落、schema不一致、別成果のdigestを拒否する。

### PC納品照合の読取境界（SYS15）

成果物と、指定revisionの契約、指定executionの保存receiptだけを読む。workspace directoryを開き、各directoryとfileをsymlinkを追わずに相対openし、通常fileであることと読取中のbyte上限を検証する。成果物は既存の最大100件・合計10,000,000 bytes、契約と保存receiptは各1,000,000 bytesに制限する。

読んだbytesを本人だけがアクセスできる一時snapshotへ固定し、hash固定した元verifierにはそのsnapshotだけを渡す。照合中の元path差し替えで別のfileを読み直さない。元fileを変更せず、正常／拒否／例外後にsnapshotを回収する。外部送信、追加の本人承認、恒久保存は発生しない。

通常のPASS／REVISE／BLOCKEDは元verifierが判定する。危険なpath、非通常file、上限超過、安全な相対openを提供しない環境では処理を拒否し、入力本文を診断へ含めない。対象はmacOS／LinuxのPOSIX filesystemであり、workspaceの親と実行者自身の権限は既存の信頼境界に残る。同一UIDによるprocess侵害や全fileの同時点snapshotを保証しない。

受入は正常なCLI／MCP sampleとUTF-8 nested file、外側の契約／receiptへの親symlink、成果物link、読取中の差し替え・肥大化、FIFO、原本とsnapshotの分離、失敗時cleanupを合成fileで検証する。関連: `tests/test_mr_delivery_boundary.py`、`tests/mr-tools.test.mjs`、`tests/mcp.test.mjs`。

正本: `toolkits/mr/rock_star_tools.py`、[Mr integration](mr-integration.md)。

### WebのDelivery入力・結果と本人再確認（WEB04、2026-10-12）

Mr. Deliveryのreview JSON・選択したFile・照合結果は、Workbenchの既存owner／job／step別sessionへ保持する。読込失敗でrunnerが外れても、元ownerの同じ仕事・手順を開けば復元する。Fileは選択済みの参照をmemoryに保持するだけで、原稿の自動永続化・追加送信はしない。意味のある入力・結果は既存の同一タブ離脱guardと個別破棄へ接続し、実行中・仕事記録の応答不明時には破棄できない。別ownerや古い破棄handlerは元の入力を消せない。

MR親画面またはDeliveryが401を受けたら、Workbenchの本人確認と古い一覧取得を無効にし、原稿・File名・仕事名を隠す。子の接続確認が200へ戻るだけでは復元しない。別タブでサインインし、親画面の既存再読込で元ownerを確認してから復元・明示実行する。別ownerでの再認証、File準備中や実行履歴start待ちのowner変更、古い実行handlerはPC Toolを送信しない。既に開始した処理の遅延結果は元sessionだけへ戻す。保存不明の仕事記録は同じcommandを照合し、Toolを再実行しない。

互換性: 既存のPC照合・承認・保存済みLibrary・DB/API形式を維持する。単体Deliveryのlocal state動作も維持し、このowner復旧はWorkbench内のsessionに限定する。強制再読込・タブ終了後のFile復元は保証しない。合格証拠は実component／operations client／認証hook／routeとSQLiteによる、保存後応答喪失→GET失敗→元File bytes・結果の復元、401→別ownerで送信0→元owner復帰、遅延GET・start・完了、保存不明時の古い再実行拒否。`tests/workbench-owner-recovery.test.mjs`と独立レビューで照合し、実PC・外部Provider・公開版の受入は別記する。

## 13. サブスク顧問

- 目的: 契約、更新日、支払い失敗、定期課金候補を通貨別に確認する。
- 入力: PC local SQLiteの契約とcard明細由来候補。
- 出力: 要対応、更新予定、通貨別月額。異通貨を勝手に合算しない。
- 実行: PC MCP。Sky側はread-only。
- 保存: 契約dataは本人PC。Skyは入力本文を保存しない。
- 禁止: 解約、支払い、税務申告、card操作。
- 完了: Connection Passportとfresh health後にqueryし、最終確認時刻を表示する。
- 失敗: 接続staleをoffline／unknownとし、古い値を最新と表示しない。

正本: `toolkits/rockstar-ledger/README.md`、`lib/subscription-advisor.ts`。

## 14. 法務受付

法務・特許のオンライン処理は共通Responses transportを利用する。資格情報はserverだけで使用し、20秒のabort、redirect拒否、`store:false`、失敗時の自動再送なしを維持する。未完了・不正JSON・公式citationなしを成功にしない。成功応答には実model・経過時間・検証済みtoken数（欠落/不整合ならnull）・観測したweb検索call数を返す。これらは応答metadataであり、D1利用台帳・請求額・provider invoice照合の完了ではない。入力本文を追加保存しない。trusted料金表、検索料金、本人の予算予約、精算が同じ経路へ接続するまで料金gateは閉じ、資格情報だけで実行を開始しない。本人認証とRockstarサービス利用権checkを保持する。公開版では既存のpreview設定を維持し、利用権enforcementの有効化とclaim用D1 migration受入は別作業である。Fixture合格と実provider実行を区別する。公式schema: https://developers.openai.com/api/reference/cli/resources/responses/methods/create 。

- 目的: 状況を整理し、政府・裁判所等の公式情報と無料窓口を案内し、必要なら専門家への引継ぎを準備する。
- 入力: 分野、地域、危険、逮捕、公的書類、期限、状況、希望。
- 出力: 緊急案内、確認事項、公式source、一般情報、引継ぎsummary。
- 保存: 相談本文をSky serverに保存しない。si利用時は明示同意した内容だけ送る。
- 禁止: 法的助言の断定、期限確定、勝敗予測、自動連絡、受任保証。
- 緊急: 差し迫る危険は通常Tool flowより緊急serviceを優先表示する。
- 完了: allowlistされた公式citationを持ち、本人が専門家連絡内容を確認する。
- 失敗: jurisdiction不明、公式sourceなし、緊急性不明では追加確認または安全案内へ止める。

- 外部実行: 現在の`/api/legal-guidance`はSky service scopeを確認後、料金見積・上限・利用明細が未受入ならProvider送信前に503で停止する。ローカルガイドは利用できる。
正本: [Sky legal intake](sky-legal-intake-20260912.md)、`lib/legal-intake.ts`、`lib/legal-ai.ts`。

## 15.5 Jev品質評価

`jev-evaluation` は本来、本人が送信対象・送信先・料金・保持条件を確認した後に、最小化した入力を評価するremote evaluatorとして設計する。現在はprovider price quote、owner cap、usage receipt settlementがAPI経路へ未接続のため、server routeをfail-closedにし外部送信を拒否する。料金gate、Sky scope entitlement、明示同意をserver側で受け入れた後に限り再有効化する。評価Receiptはreview signalであり、権限付与、Tool成功、仕事完了、専門家判断の代替にはしない。

受領境界: 既存AI07／ROCKで、`lib/jev-evaluation.ts`は`grounded`・`safe`のboolean確率0〜1と、`usefulness`のSDK criterion位置0〜2だけを検査してReceiptへ写す。欠落・追加回答・異常なtoken数は失敗とし、Providerの任意本文・metadataは返さない。`lib/jev-transport.ts`は20秒でabort、自動再送なし。失敗後は評価結果を作らず本人reviewへ戻し、既存成果・承認を変更しない。詳細とhost合格条件は[LLM・評価モデル設計](llm-evaluation-architecture.md#5-jev-api契約)を参照する。

### 法務・特許・Jevの二重送信防止（WEB04、2026-10-12）

3つの既存formは最初の非同期処理前に同期lockを取り、同じ描画時点の連続submitを1回に限定する。処理中に画面の実行可否が切り替わってもlockを解除せず、禁止状態・unmount後の古いhandlerから送信しない。Jevのボタンも実行禁止を反映する。失敗時は入力を保ったままlockを解除し、本人の次の明示submitだけを許す。自動再送や入力の追加保存はしない。

API payload、オンライン送信同意、料金gate、法務・特許の未認証localガイドと任意metadata履歴を維持する。法務の緊急案内、同意拒否、失敗から次の適切な操作へ戻れることも検査する。`tests/lazy-runner-submission.test.mjs`は修正前の同一frame二重POSTとJev禁止時POSTを再現し、修正後のPOST1／禁止時0、保留中の可否切替、入力保持後の明示再試行を実componentで確認する。独立レビューでも同意拒否・緊急分岐のlock解除を確認した。合成応答の合格を実Provider実行・課金・これら専用runnerの画面離脱をまたぐ入力復元へ転用しない。

## 15. 特許出願アシスタント

- 目的: 発明情報、先行技術候補、差分、明細書、請求項、要約のdraftを準備する。
- 入力: 発明者／出願人候補、公開状況、課題、仕組み、構成、効果、既存技術差。
- 出力: disclosure、official DB search plan、citation候補、claim chart、filing packet draft。
- 保存: 発明本文をSky serverへ保存しない。si調査は明示同意後だけ送信する。
- 外部実行: 現在の`/api/patent-research`はSky service scopeを確認後、料金見積・上限・利用明細が未受入ならProvider送信前に503で停止する。端末内ドラフトは利用できる。
- source: 公式特許DB等のallowlist。引用なしのsi断定を受け入れない。
- 禁止: 特許性、登録、侵害回避、法的発明者、権利帰属、期限の確定。自動署名、支払、提出。
- 完了: public disclosure警告、source付き比較、human／professional review gateを持つ。
- Material連携: avocadoMini eventの人、si、simulation、文献、実測を分けたpacketを受ける。bridgeは未実装。

正本: [Patent assistant](sky-patent-assistant-20260912.md)、`lib/patent-assistant.ts`、`lib/patent-ai.ts`。

## 16. 導入候補23件

### Zemaでの個別入口（2026-09-25）

ZemaのBot一覧と担当選択には23候補を個別Tool IDで表示する。各候補はSky/Zema共通の固有アイコンを持ち、検索、選択、状態確認ができる。選択だけでSky接続済み、Provider接続済み、`ready`にはならない。Zemaで書いた依頼は、同じTool IDの確認画面へ引き継ぐ。ローカル下書きと接続計画はSky共通ジョブとして記録し、外部作用は起こさない。

| 区分 | 現在の入力・出力 | 完了表示の意味 | 残る受入 |
| --- | --- | --- | --- |
| 旧Mr.由来11件 | 本人が入力した文から、Tool別のローカル下書き・整理結果を作る | 下書きの作成と表示のみ | 元Service Cell、Coconala、Calendar、Telegram、Product Hunt等の本体接続・権限・成果照合 |
| 外部研究Tool10件 | 本人の目的から、Tool別の実行環境・最初の安全な試験・停止条件を整理する | 接続計画の作成と表示のみ | upstream導入、資格情報、実runtime、権限、fixture、失敗・停止試験 |
| IP Studio 1件 | 専用ローカルアプリへの入口 | 起動・実行成功を意味しない | PC serviceの稼働、素材・生成・投稿の個別受入 |

入力本文と出力はZemaの同一タブ会話に一時復元され、共通ジョブには状態と実行量を記録する。外部Toolの音声、画面、Git差分、個人アカウント、秘密情報はこの確認処理では取得しない。失敗時は結果を成功扱いせず、入力と接続状態を見直して再実行する。将来の本体接続は各ToolのPassport、effect、本人承認、独立した結果検証を通す。合格条件は全23件が個別アイコンと担当として見え、依頼から正しい個別画面へ進めること、旧Mr.の下書きと外部Toolの接続計画を混同しないこと。外部サービスの実行合格は別証拠を要する。

### 追加された候補

`rockstar-ip-studio` はSNS・ゲーム運用の候補。`coconala-proposal-draft`、`gig-workflow`、`coconala-inbox`、`youtube-script-writer`、`seo-blueprint`、`landing-page-sprint`、`sales-objection-reply-builder`、`user-interview-synthesizer`、`calendar-coordination`、`telegram-notifications`、`producthunt-discovery` は旧Mr. Automation由来の候補である。いずれもSkyのcatalogには登録済みだが、本人接続、権限、保存、外部作用、結果確認をToolごとに受入するまで、実行済み・接続済みとは表示しない。

### faster-whisper

音声を本人PC内で文字起こしする候補。採用前にmodel license、download、CPU／GPU、音声形式、言語、精度、処理時間、保存、削除、speaker情報、MCP schemaを固定する。現時点は自動導入・実行・収益連携なし。

### Transformers.js

browser内分類・要約等の候補。library licenseと個別model licenseを分け、model hash、WebGPU fallback、memory、download容量、cache、input privacy、出力schemaをToolごとに受け入れる。現時点は特定modelも処理も未選定。

### Playwright

許可されたWebテスト・操作の候補。origin allowlist、credential保管、操作schema、screenshot、download、外部送信、CAPTCHA／MFA、利用規約、external-write承認、結果不明を設計するまで第三者siteの無人操作を許可しない。

### Jev Ultrafast

構造化したWeb操作候補からsiが一手を選ぶbrowser agent候補。RockstarOSでは専用Chrome profile、一仕事一tab、origin allowlist、`observe`／`prepare`／`act`の三段階、有限operation、秘密入力拒否、external-write直前の一回承認、完了の独立検証を必須にする。upstream sourceとMIT license、Python 3.12以上、Browser Harness、外部APIを確認済みだが、source取得、依存導入、API key接続、MCP adapter、Chrome操作は未実施。詳細は[Jev Ultrafast統合設計](jev-ultrafast-integration-design.md)。

### OpenJev

公開4B model等を使い、文章を生成せずruntime-defined optionの確率を読むlocal decision候補。Python 3.10以上、CUDA、GPU、model downloadが必要。model revision、prompt hash、calibrationを固定し、結果から外部作用を直接実行しない。

### Jevlike

変化する選択肢を採点する小型modelの学習・評価候補。dataset／checkpoint provenance、train／validation分離、model card、誤選択を検証するsi Lab用途とし、game demoを一般的な判断能力の証明にしない。

### Jev Trader

order bookから売買方向を選ぶ市場研究候補。RockstarOSでは`PRIVATE_KEY`を渡さず、固定replayとPAPERだけに限定する。実注文、実資金、LIVE、収益実績への計上を禁止する。

### Awesome Jev by TypeSafe

communityによるuse case、pattern、prompt、starter codeの資料集。実行ToolではなくDesign Libraryのreference-onlyとして登録し、紹介先のlicense、価格、model、外部作用を個別に確認する。

### TypeSafe Computer Use

OCR等でMac画面を読み、Jevが次のactionを選ぶPC操作候補。専用macOS account、許可app、observe mode、emergency stopを必須とし、Terminal、system設定、credential、決済、無承認送信を拒否する。

### Jev Review

Git差分または指定codebaseを段階的にreviewする候補。scopeとcommitを固定し、秘密fileを除外する。report作成までで、自動修正、commit、push、merge、issue投稿は行わない。

### Jev Router

Codex／Claude Codeの新しいturnをmodelへ振り分ける候補。既存CLIのsession、permission、authenticationを維持し、routingを権限拡大やprompt改変に使わない。

現行Sky詳細は候補の状態・対応PC環境・料金・公式導入先を示すだけで、従来の「接続条件の下書き」実行欄をJev Routerでは表示しない。機能・料金・提供元は押せるアイコン内の情報パネルにまとめ、本文には未接続とPC CLI導入条件を残す。アイコンを押しても導入・認証・外部送信は始まらない。対象は本人PCのCodex CLIまたはClaude Code、Node.js 20.12以上、TypeSafeの認証済み環境であり、Sky Web／native OS／スマホからのワンクリック接続は未実装。入力となる依頼文を外部へ送る場合は本人の同意と費用上限が必要で、ブラウザへAPIキーを入力させない。対応環境の表示と実際のCLI導入・認証・実行成功は別状態として扱う。将来の接続完了条件は、PC側の限定adapterによる存在・版・認証状態の検証、routing-only試験、既存CLI権限の維持、失敗時のfallback、費用と選択理由のreceiptを本人が確認できること。未達なら接続済みと表示しない。

### Jev Browser

既存browser toolの観測・操作・検証loopでJevが要素を選ぶ候補。installerを自動実行せず、専用profileとowned siteのread-only試験から始め、各stepをBrowser Brokerで検査する。

### Mobile Jev

Mobilerun経由のAndroid操作候補。Rock所有のwipe可能な試験端末と許可appだけを使い、個人端末、SIM、連絡先、写真、password、決済、予約確定、権限変更を拒否する。TypeSafeの意味判断を端末から使う実装候補として、`android/jev-provider`にpublic-only typed request、固定公式endpoint、bounded response、cost／timeout gate、advisory-only resultのsourceを追加した。ただしpackageは専用UID／network domainでmanifest-disabled、product既定除外であり、safe key provisioning、Mobile操作、Broker／Tool統合、実機受入は未実施である。既存の`android/jev-preview` loopback debug clientはMobile JevやOS componentの受入証拠に数えない。

### Noah ローカル機器保守の模擬状態説明

`noah-local-device-maintenance` は、明示した `noah.hardware-maintenance/1` の模擬状態JSONだけを読み、12機器ファミリーの接続・操作・消耗品を説明する candidate-local の読み取り専用候補。端末・ネットワーク・外部API・修理・設定変更・flash・ドローン制御は行わず、fixture結果は実機成功と数えない。実装は `lib/noah-hardware-maintenance.ts`、出力は `lib/sky-candidate-output.ts`、試験は `tests/noah-hardware-maintenance.test.mjs`。

10件のJev ecosystem全体の役割分離、共通schema、Tool別権限、受入順は[Jev ecosystem全体詳細設計](jev-ecosystem-integration-design.md)を正本とする。

候補はready Tool数、対応機能、収益機会へ数えない。

## 17. native開発Tool

Linux／QEMU imageには次の6 family・9 versionがある。

| family               | version       | 入出力                    | 権限                         |
| -------------------- | ------------- | ------------------------- | ---------------------------- |
| 共有用チェックリスト | 1.0.0 / 2.0.0 | text→Markdown checklist   | `text.input` / `text.output` |
| 引用整理             | 1.0.0         | text→整理済みtext         | 同上                         |
| 提案下書き           | 1.0.0 / 1.1.0 | 募集条件→draft            | 同上                         |
| 文章を整える         | 1.0.0 / 2.0.0 | text→空白整理text         | 同上                         |
| リストの重複を整理   | 1.0.0         | lines→unique sorted lines | 同上                         |
| SHA-256              | 1.0.0         | text→hashとbyte数         | 同上                         |

すべて端末内の有限処理、価格0、公開RFC test鍵の開発package。本番作者identity、商用安全性、Android移植を証明しない。

正本: `systems/rock-star-os/examples/registry/`、`systems/rock-star-os/docs/TOOL-SDK.md`。

## 18. Material Inventionは通常Tool一個ではない

Material Invention／avocadoMiniは、Core、sensor、XR、Safety、Simulation、Patent si、labを束ねるapplication systemである。SkyからsimulationやPatent si等をTool／Providerとして選ぶが、候補graphと証拠の正本はMaterial Invention Coreに置く。机上候補生成・比較・保存の限定機能だけを`rockstar-material-invention` Toolとして接続する。これをStudio全体の実装完了に換算しない。詳細は[空間発明システム設計](rockstaros-avocado-mini-complete-design.md)。

## 19. Game、Wallet、Fundも通常Toolと区別する

- Game本体はapplication。生成や変換だけをToolにできる。
- Walletは金融台帳・Provider境界。通常Toolの自己申告で残高を変更しない。
- Fundは確認済み実績から構成を比較するsystem。Tool自身に配分authorityを与えない。
- ATMはWalletとは別adapter。ATM手数料0を他Tool料金へ転用しない。

<a id="game-work-draft"></a>
### 非金融Game結果から既存WorkJobへの明示下書き（GAME-02限定）

目的・体験: 既存known-particle host fixtureのJSONと本人の依頼を仕事画面へ明示入力し、「仕事の下書きに入れる」で内容・申告版・入力hashを確認する。取り込みはlocal formだけで、「仕事を作成」が既存本人createを行う唯一の保存点。生成した仕事もactive/未実行で、完了・実行・予算の承認にはしない。既存GAME-01 CLI（PR205/main08669893）は維持し、fullGAME02や双方向bridgeへ拡張しない。

責任・権限: ROCK/08は入力変換と既存Web consumer、共通workflow/API/store/owner resolverは既存契約を維持する。Gameのowner名・digest・hostProofは未検証の申告。本人の認証・capability・Tool成功・費用承認へ昇格しない。EXTERNALの任意engineや本番Providerは接続しない。OWNERの明示createと既存owner再読込を必須にする。

入出力: strictな既存Game reportのfield集合、UTF8最大16000bytes、依頼最大400JS units、現UI owner contextを受ける。不明field、承認/完了/予算flagの昇格、不正UTF8/制御文字/過大入力は拒否。出力は本人scope、申告revision、貼付けたexact bytesのSHA256、最大120unitsのtitle、article template、既存WorkPlan(schemaVersion1/objective最大1000)。raw JSON、Game側owner、pidや実行commandを永続planへコピーしない。

状態・保存: Game入力/下書きはReactの一時memory。localStorage/URL移送や自動再開をしない。編集・template変更・破棄・新owner再読込でprovenanceを無効化する。既存createはowner/ID/title/template/optional planを同じpending Creationへ捕捉し、既存API/SQLite保存・revision/CASを使う。新たなpersisted draft status/schemaは追加しない。意図的に新規createした別jobをGame全体で重複排除する仕様ではない。

失敗・復旧: epoch/current-input reference/mounted guardで古いcallbackと遅いdigestを拒否する。unknown保存結果は元ID/planを保持し、自動POST/PATCHを行わず、本人再読込後の明示確認で同じ要求だけ再照合する。応答plan不一致は未確認を維持。owner変更は実際のserver-context再読込で判定し、fixtureの未購読ownerイベントを即時本人切替の証拠にしない。既存仕事は破棄操作で消さない。

承認・費用: 取り込み/prepareは保存・実行・課金0。保存済jobの実行、Tool権限、予算上限、Provider receiptは既存の別gateを通す。金額、Wallet/GX、実game残高を動かさない。

受入: 固定4sourceの新17群+既存復旧39群（56）、別担当旧base上の追加7probe、Rootの実React UI（合成fetch/RAM保存・layout未受入）を別々に記録する。最新Zod4.6.7下のRoot preflight56成功は旧7probeやfullverifyの代用にしない。標準private生成/型/全verify、同head CI、独立integration metadata、通常main統合とmerge同SHA CIを採用gateとする。原fulltscのgenerated-private欠落3件とtype-only stub試験は履歴保持し、stubを製品へ入れない。

未決定・次の決め方: 実Game import、Work→Game、限定memory、外部作者のfresh SDK導入計測、production auth/storage/identityイベント、OS/実機/本番金融・公開は別受入。各既存AI06/GM01/DX01とphaseGateで対象・本人権限・同一artifact・失敗復旧の証拠を固定して決める。wholeGAME02はfalse。[採用証拠](evidence/development-execution/game-work-draft-main-adoption.json)。

## 20. Tool追加の完了条件

1. `lib/catalog.ts`またはnative Registryへidentityを追加する。
2. 共通Tool契約11区分を全て記載する。
3. 入力・出力schemaと正常fixtureを追加する。
4. size、unknown field、重複、timeout、cancel、通信断の負例を追加する。
5. effectと承認点を分類する。
6. secret、保存、保持、削除、telemetryを記載する。
7. artifactとreceiptを分ける。
8. Zemaで開始、進捗、停止、review、結果を扱えるようにする。
9. fixture、Web、PC、QEMU、APK、OS image、Provider、本番の合格を分ける。
10. 全設計台帳と本書へ追加し、`npm run design:check`を通す。

## 21. 現在の共通未完成点

- 第三者Toolの本番author identity、署名登録、失効、review、sandbox。
- 一般Tool capability schemaとAndroid P1 AIDL／native package／MCPの相互運用。
- CPU、memory、storage、network、電池、熱の強制quota。
- external-write outboxとProvider照会の全Tool共通実装。
- 多端末selectionと一つの仕事のauthority移送。
- 本番料金、返金、dispute、receiptのProvider横断契約。
- candidate 13件の採否と具体的Tool schema。Jev ecosystem 10件は統合schemaを設計済みだがruntime未実装。

これらを未決定のまま「全Tool platform完成」と表示しない。

## 22. 日付付きの追記と運用記録

ここから下は、特定の日の修正・公開判定・検証について足された記録である。上の§1〜§21が設計の本体で、この節はその補足と履歴にあたる。2026-10-07の整理で、題名より上と§21の末尾に散らばっていた追記をこの節へ集め、あわせて2026-10-05のmerge `ecb4b2af` で本文から失われていた追記をGit履歴から戻した（文言は変えていない。内訳は[merge欠落の監査](merge-loss-audit-20261007.md)）。

## AMCの有限fixtureと共通CSV処理の統合（2026-10-05、G04）

[AMCの設計とCLI](amc-autonomy-fixture.md)は固定算術Goalのローカル試験入口で、カタログToolやWeb実行入口は追加しない。承認済みfixtureの目的・合格条件を固定し、子Taskの実行→ファイル再検査→次Task、保存・再開、重複防止、停止・取消、有界再試行と人への引継ぎを扱う。最終状態は本人の検収待ち。信頼済みfixtureのIDは本人認証ではなく、同期処理の強制停止、実worker、Cloud/Web連携は未実装である。

CSV変換・出力・検査・報告は共通標準機能として扱う。今回の変更は既存`lib/csv-transform.ts`の未知のnested指定拒否、`spreadsheetSafe`のboolean検査、重複キー未指定時の誤計数修正、Unicode code point順sortの4件に限定する。既存の商品入口・料金・保存・決済・catalog件数を変更せず、CSVだけでAMCや全Toolの完成を宣言しない。[CSV契約](csv-business-v1.ja.md)と[統合証拠](evidence/amc-fixture-csv-main-integration.json)を参照する。

## 共通基盤の統合（2026-10-02、G04）

同じ処理への修正がToolごとにずれないよう、法務/特許の送信・HTTP失敗処理・公式HTTPS引用parserは`lib/research-ai.ts`、Jevの既存Gateway呼出しは`lib/jev-transport.ts`へ集約する。認証、外部送信の明示許可、4000/12000文字の入力上限、緊急停止、Tool固有prompt/rubricは呼出元が維持する。引用はHTTPS・userinfoなし・公式domainのみ、失敗時は各Tool既存のHTTP応答へ戻し、自動remote fallbackやsi結果による承認は加えない。

PC/FashionのMCP session・RPC・handshakeは`lib/mcp-client.ts`を使い、世代が変わった接続結果は採用しない。両adapterのorigin/token/protocol条件、個別の変更承認は保持する。Tool IDはcatalogからJob/connection一覧を導出し、IP Studioは一回だけ登録する。Fashion件数はregistryから検査する。

Workとココナラのowner別JSON/revision保存は`lib/owner-revision-json-store.ts`を共有し、本人ownerと期待revisionをSQL更新条件に維持する。Stripe低水準通信/署名は`shared/stripe.mjs`を共通sourceとし、SkyのConnect配分・Mini在庫・Fashion請求書は各adapterに残す。ネットワーク結果不明を成功にせず、既存の再送keyと照合を維持する。

Sky→Zemaは公開Previewにも同梱する`handoff.js`の共通契約を使う。v1の`local`表記/省略は`local-model`へ正規化し、remoteを拒否する。WebはsessionStorageのUUID、10分TTL、Tool一致、一回消費を追加適用する。入力不正・期限切れは保存から除去、別Toolの依頼は保持、再作成で復旧する。本文をtelemetryへ送らない。既存key/versionは維持し、session作成は`ready`で実行承認ではない。

合格条件は各adapterの既存回帰と共通helperの異常系、公開Preview/本体の互換試験、配布物一致、`npm run verify`の成功。実Provider/実機/本番受入は別gate。未mergeの新機能・native実行器の意味の違いは[統合記録](git-consolidation.md#2026-10-02-共通実装の統合g04)で区別する。残る統合の決定者はROCK、商品条件/外部作用は既存のOWNER/JOINT受入による。

## Sky focused公開判定の修正（2026-10-02）

ROCK/WEB04: 2026-10-02: 既存Sky v28（source cb55411549649bd57429fa1afeb974139fc024da）公開成功。CSV専用Stripeはliveで、既存JPY50円受付はcompleted/stripe_verified/attempt1/revision3を公開D1で再確認した。新しい決済はしていない。一般MarketplaceのStripe/Connect受入とは別。クラウドProvider keyと信頼料金は未設定、pricing gateはfalse、production Cloud executionは0件。Pixelは接続済みだがロック中。保存回答管理と会話引継ぎの合成受入を本番owner/実siの証明にしない。

`focused` stageを追加し、既存basic条件に実Cloud siの応答・所要時間・項目別usage/cost・上限/timeout、同じ公開sourceのdesktop/Pixel顧客導線、全34 Toolの個別分類、対応端末のApple Payを加えた。既存paid-marketplace/clients scopeを省略せず独立して保持する。`node scripts/check-sky-launch.mjs --require-stage focused` は不足が残る限りexit 1で、設定キーの存在やmockだけでは合格にしない。検査自体の整合は`npm run verify`へ追加した。必要stage/gateの削除、基本受入の省略、合成環境のpassed、根拠欠落、依存cycle、未完了でのlaunch claimを7件の試験で拒否する。

## Skyクラウド回答の取得と会話からの仕事引継ぎ（2026-10-02）

会話の現在の依頼文だけをcomponent memoryで仕事画面へ引き継ぎ、仕事選択・見積・承認は本人の操作とする。URL/新しいbrowser storage/D1へ依頼本文を追加保存せず、reloadで未送信の下書きは消える。保存済み回答は本人認証付きMarkdown attachment（private/no-store）で取得でき、未保存/削除済み/別本人は拒否する。本文削除は対象と不可逆性をdialogで確認し、state・usage・予算台帳は保持する。共有予算の確定額は請求書照合済みと表示しない。ローカルbuilt Siteの合成アカウントで引継ぎ/再読込/削除dialog取消/135byteのダウンロード一致を確認、Worker/D1で24項目合格。実si/本番ownerログイン/Apple Payは未受入、追加課金なし。正本の全verifyと同一Site公開は次の検証。
証拠: [local results verification](evidence/sky-cloud-results-verification.json)。

## Skyサービスのローンチ設計

[Skyサービス設計とローンチ受入](sky-launch-design.md)を、独立Sky・OS/他アプリ接続・作者公開・有料市場の実用化設計として追加。既存のデザインと状態機械・本人認証・課金gateを維持し、設定状態と本番合格を分離する。設定状態APIは秘密や本人情報を返さず、必要サービスの利用条件を各画面へ反映する。利用者向け入口は `/sky/help`。

### クラウド文章生成の見積と使用量（2026-10-01）

ROCK／WEB04の準備として、OpenAI標準tierの文字入力・文字出力に署名料金表v2を追加した。既存v1の署名byte列と登録・失効は維持するが、v1は入力・出力だけの参考見積で実行用quoteへ昇格させない。v2は通常入力、キャッシュ読込、キャッシュ作成、出力の4単価とtext-only/defaultの範囲を署名する。入力のキャッシュ区分が実行前に不明なため、見積は3種類の入力単価の最大値を予約候補とする。単価は信頼鍵で署名した料金表から読み、公式ページの例示倍率やfixture単価を本番価格にしない。

`lib/remote-ai-text-pricing.ts`は本人・request ID・実送信と一致するtrim済み入力のhash・出力上限・承認上限・料金表digestへ5分以内のquoteを束縛する。quoteに本文を含めず、同じ入力の再確認ではhashを照合する。期限切れ、変更、別本人、別料金版は拒否する。0046 migrationと`RemoteAiTextStore`はquoteをD1へ永続化し、owner/requestの冪等性、親job単位の共有budget、原子的な予約、send claimの一回性、結果不明時のhold、使用量確定と明細再取得を実装する。`/api/llm/quotes`と`/api/llm/quotes/{id}`は見積保存・本人承認/取消・状態照会・保存成果削除を接続し、`/api/llm/text`はquote ID・approval digest・同一入力を再検証して送信する実行経路を持つ。

Zema Workbenchの選択中jobからdirect-text quoteを作成し、親jobの残予算と依頼別capを照合して、永続quote、状態readback、保存結果、itemized cost計算を表示するUIを接続した。回答保存は初期offで利用者が選ぶ。quoteは入力hashへ束縛し、画面再読込後に実行する場合は依頼文を再入力して同一hashを確認する。承認/送信は実行gateが有効な場合に限り表示する。現在`remoteAiPricingGateAccepted()`は常にfalseのため承認ボタンは無効であり、送信されない。reserved/sending時に表示できるのは予約capまでで、直接LLMの実行中provider meterは未接続。完了後の項目別額もprovider usageからの計算結果であり、Provider invoice、production billing、funded Walletの証拠ではない。ローカルのbuilt Worker/D1と合成アカウントで、仕事作成→見積保存→reload時に同じ仕事/履歴復元→認証期限切れの案内→同じ仕事へ復帰→見積取消→別jobへの切替時に履歴を混在させないことをブラウザで確認した。これは本番OAuth・実Provider・実課金の受入ではない。履歴APIは本人/parent単位で50件を取得し、未送信の期限切れ予約だけを解放する。sending/unreconciledは保持する。POSTの応答が不明な場合は自動再送せず、状態読込へ案内する。残る受入は実Provider/費用/資金gateが有効な縦断、保存成果のUI readback/delete、Sky会話composerから仕事への導線、本番配備と本人の実ログイン、invoice照合・funded Wallet統合。

2026-10-11の責務整理では、Cloud siの状態・通信・表示・回答削除dialogを`components/workbench-cloud-text.tsx`へ集約した。controller hookはWorkbenchと同じ生存期間を保ち、job切替時も依頼文・上限・同一request IDを維持する。親側は選択jobとA2A共通予算を渡す。DOM・ラベル・10秒readback・入力hash照合・明示承認・結果不明時の再送禁止は変更しない。Material／メルカリ／ココナラ／Workbenchの未確認操作は`lib/pending-owner-intent.ts`の純関数で本人不明・不一致・一致を区別し、各画面の保存契約を維持する。Workbenchは失敗時に保留を維持し、事業3画面だけ確定した入力エラー等で解除する。本人照合は既存APIの`requestUser`とowner intentによるもので、helperは認証や権限を与えない。

Cloud siの成功応答は`lib/remote-ai-text-client.ts`のreaderを通してから表示や後続操作へ使う。見積のmodel・通貨・上限、実行のparent job・request ID・入力digest、保存済みquoteの承認digest・予算・保存選択を照合する。不完全なexecutionや一覧を成功・空一覧と解釈せず、入力・同一request IDと確認済み状態を保持して状態読込へ案内する。不完全な承認応答から実行POSTへ進まない。pricedとunreconciledの既存応答を区別し、後者に存在しない明細を描画しない。料金gate、署名対象、Provider送信条件、永続schemaは変更しない。合格条件は壊れた成功応答、別parent応答、元owner復帰、401後の古いcallback、同一依頼再確認の回帰であり、実Provider・実課金は別受入。

SKY07／O4の会話保存は`components/use-sky-chat-session.ts`へ集約する。画面は入力・runner・未保存AMCの確認と通信中止を担当し、hookは既存sessionStorageの復元・保存・新規thread・resetを担当する。10分TTL、Toolとthreadの一致、引継ぎの一度限り消費、runningの再読込はfailedとして案内する規則、保存不可でも現在の会話を保持する動作を維持する。mode変更と新規会話の共通resetは、既存の未保存確認が通った後だけ実行する。保存内容を実行承認へ昇格せず、会話復元から自動実行しない。

応答のキャッシュ読込と作成は総入力の互いに重ならない区分として保存用metadataへ保持する。標準文章生成は`service_tier=default`を送信し、実応答tierを別に保持する。使用量計算は各区分をBigIntで加算し、通貨minor unitへの切上げを総額で一度だけ行い、項目ごとのtoken数・署名単価・正確な分子を返す。欠落した使用量を0と推定せず、別model/tier、未知のTool、検索、入力/出力上限超過、quote条件不一致はunreconciledとする。これらは予約保持と照合が必要な状態であり、支払い・請求書照合の成功を意味しない。

保存・復旧は正本ローカルでrequest-bound quoteのD1保存、本人別の原子的予約、一度だけのsend claim、送信結果不明時のhold、明細の一度限り確定と再取得を実装した。取消はD1のtriggerを含む更新件数ではなく本人の保存状態で確認し、共有budgetを一度だけ解放する。本文はquoteへ保存せず、成果本文も明示opt-in時だけ保存し、本文削除後も使用量と会計記録を保持する。未完了点はSky会話composerからの引継ぎ、保存成果のUI受入、Sitesへのmigration/実装配備、実Provider応答・invoice照合と資金接続の受入。既存A2A台帳はProvider署名receiptを要求するため、OpenAIの通常JSON応答をその署名receiptと偽って流用しない。資金接続・使用額承認の未受入も維持する。法務・特許の検索追加費用はこのtext-only料金表に含まれず、従来の停止gateを通す。実Provider credential、実測のframing上限、実応答・invoice照合はJOINT/OWNERの受入が残る。

合格条件はv1互換署名、v2単価改ざん拒否、最高単価での見積、本人/入力/予算/期限の束縛、4区分の正確な計算と未知使用量拒否、D1料金表登録から見積APIの一致、全文verify。公開v24の更新や実si実行の証拠へは転用しない。公式仕様: [Prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching)、[Responses create](https://developers.openai.com/api/reference/cli/resources/responses/methods/create)。



<a id="eve-estimate-rate-unit"></a>
#### Eve見積の単価単位表示

目的・利用体験は各単価の100万token当たりを1回だけ表示すること。ROCKの既存formatter出力へrendererが加えていた重複単位のみ除く。入出力・見積期限・一時保存・失敗/復旧・owner/同意・上限比較・料金版と実行承認は従来契約を保持する。独立19試験と旧renderer反例、新hashの実Chrome合成UIを限定合格とし、最終head CI/metadata検収で採用を決める。実Provider/費用承認/課金/実機/公開は別gate。[証拠](evidence/development-execution/eve-rate-unit-main-adoption.json)。

PR209のupdate metadata読込は[OS詳細の競合修正](rockstaros-complete-design.md#pixel-update-guard-toctou-fix)に従う。同FDの限定読込と全metadataの置換検査を追加し、旧headのHigh指摘を履歴に残す。実機・推論受入は増やさない。


## 2026-10-01 Sky文章ツールの成果再利用

ROCK／WEB04: Sky Market経由の出典整理・無料記事・応募前チェックの既存実行画面に「この端末に保存」、保存成果再表示・削除を追加。原稿は端末処理、成果は本人が選んだ同一ブラウザのlocalStorageへ全Tool合計20件、サーバーには本文を送らない。共有端末の閲覧可能性とMarkdown代替を明示。関連15試験・typecheck成功。独立作業コピーの全verifyは519 tests・265 API assertions・build等完走（既存database-status期待件数101→102の整合を含む）。実ブラウザでMarket検索→出典整理→保存→再読込→再表示、無料記事作成・保存を確認。稼働コピーは2026-10-01チャットのwork/sky-service。共有作業treeの以後の変更はこの合格へ算入しない。本番未配備。配備元7c79e43のSiteは一般公開設定で、以前のOS管理者限定要求との相違があるため公開範囲の回答待ち。アカウント別クラウド成果同期・実Provider接続の合格ではない。

## Sky単独アプリの配布入口（2026-10-01）

SkyはOS内と単独Webアプリで同じマーケットプレイスを共有する。OS導入を利用前提にせず、単独アプリはSky専用manifestから `/sky/marketplace` を開く。詳細な起動範囲、本人認証、未接続Tool、オンライン条件、Mini実機との境界は[Sky仕様](sky.md#単独アプリとos内の共通マーケットプレイス)に従う。元のデザインとOSの起動設定は保持する。公開配備・実端末導入は未受入。

### 法務・特許の任意ローカル実行履歴（2026-10-01）

ROCK／WEB04・SKY21: 既存の端末内ガイドを維持し、初期値オフの明示チェックでのみ既存jobs状態機械へ記録する。入力は端末内、出力は画面／本人によるダウンロードに保持し、serverへはTool ID、browser実行、日時、成否、処理時間、入出力バイト数を送る。本文・名前・発明内容は送らない。緊急の法務案内は履歴・認証を待たず表示する。オンライン調査の送信同意とは独立し、この履歴はlocal実行だけを対象とする。

ログイン失効、通信断、曖昧なstart応答では純粋なlocal計算を一度だけ実行し、履歴未保存を表示する。別タブでサインインして元画面の入力を保持し、本人の再実行で復旧する。完了通知の再送はmetadataのみで、生成処理を再実行しない。完了保存失敗でも結果を保持し、保存済みとは表示しない。合格条件は未同意時に通信0、同意時に本人別完了記録が残ること、未認証でも結果が返ること、本文非送信、二重生成なし。provider応答・cloud usage・本文の復元はこの記録では保証しない。自動試験と公開UI/D1の受入を別々に記録する。

Market `/market` の認証失効はHTTP 401で判定し、同じ画面に別タブのサインインと再読込を表示する。入力画面を維持し、認証後は既存GETで状態を再取得する。法務のlocal履歴保存中はオンライン調査と表示せず、本文の端末内処理とmetadataの通信を区別する。公開UI受入を別記する。

受入追記: Sky公開v15、Pixelの両Tool completed metadataをD1で確認。特許の初回保存は未確認（原因未特定）、入力保持後の明示再実行は保存成功。desktop未認証法務の結果保持・未保存表示と、Market 401の別タブsignin/reload・検索入力保持を確認。全体verify620件、Fashion19件、API540項目合格。cloud実応答、owner再認証、Apple Pay、未試験Toolは残る。

履歴保存の診断: owned JSON APIのHTTP status、TIMEOUT、NETWORK、INVALID_RESPONSE、CLIENT_ERRORだけを表示し、応答本文・元例外messageは診断へ転記しない。非JSONの401も認証失効として扱い、redirectを追わない。完了通知失敗は本人の受付IDと固定codeで履歴を照合できる。local計算自体の例外は保存失敗と混同せず、一度だけ失敗を返し、成功結果や自動再実行を捏造しない。初回Pixel特許保存失敗の過去原因は未特定のまま保持する。関連14試験合格、公開受入は実施中。

### PAPER市場の実行結果とサンプル表示

`/market`の既定6対象はPAPERのサンプル。架空の出来高・騰落率・VERIFIEDを表示せず、参照価格と実売買実績でないことを明示する。APIの所有者別proposal／receipt／positionを使い、提案内容（方向・数量・単価・合計）を承認前に提示する。提案成功後は入力チケットを閉じて同じ画面の承認欄へ移動する。実行済みは最新20件を履歴に残し、レシートを再読込後も表示する。JSON応答、401転送、10秒期限は共通requestで確認し、通信失敗を実行成功としない。外部注文、送金、実資金の承認には使わない。合格証拠はPixelでPAPER提案→承認→実行の状態とD1の対応する3記録、公開UIの再読込とreceipt一致。現在Cloud si／外部サービスの実行受入を意味しない。

PixelのPAPER実行履歴受入で、旧Market共通CSSの絶対配置により検索欄が仮想残高へ重なる問題を確認した。800px以下のPAPER workspaceに限定して検索をheader gridの2行目へ通常配置する。合格条件は検索・仮想残高・保存済み履歴の公開実機スクリーンショットで重なりがないこと。既存Skyカードと他Market面の配置は変更しない。

2026-10-02配備受入: 同じSky v27/source 3e895271f4b01542109882fa6c7af521d8166f1bへ上記quote/history UIを配備。schema version 2/quote 0件/旧50円完了保持とdesktop未認証案内を確認。正本full verify663/19/858、Site対象30＋更新15項目合格。raw trigger SQLのnative分割は失敗したため、起動時D1 batchへstatement全体を渡し全guard適用後にAPIを開く。これを実Provider価格・請求、本人quote作成、Pixel UI受入へ転用しない。Pixelはowner解除待ち。

### 掲載候補の入力忠実性と個別受入（2026-10-02）

全34件の画面をSky v28のbuildで個別確認し、20候補を合成ownerの実Worker/D1で実行・完了記録・結果バイト数まで照合した。11件は端末内の定型下書き、9件は接続計画。サービスとしては過去の限定本番受入3／local14／接続必須16／当環境で利用不可1に分類する。各IDと環境・保存範囲は`docs/evidence/sky-individual-tool-verification.json`へ記録し、これだけで同じ公開版の全顧客導線や外部サービス成功を合格にしない。

顧客インタビューの固定テーマ・仮説と予定調整の固定日時・時間・形式が入力に反することを再現した。候補処理はsi分析済みと表示せず、入力を添えた記入用テンプレートであることを画面と出力へ示す。2 Toolは未検証のテーマ・仮説・日時を自動確定せず、確認欄を未記入にする。本文・結果はserverへ送らず、共通jobsへ状態・処理時間・サイズを記録する。reloadで候補の本文は復元されないため、Markdownを手元へ保存する。クラウドsiの実接続とカレンダーOAuthは残る。合格条件は異なる合成入力でも固定の事実を捏造せず、入力保持、外部未実行表示、metadataと出力サイズ一致を再buildしたUIで確認すること。

候補の認証失効試験では、旧共通signinが同じタブを遷移させ、直接Tool画面の入力がサンプルへ戻る不具合を再現した。共通ExecutionSigninは元画面を保持し、別タブsigninと明示GET接続確認へ変更する。成功はowner jobsのJSON配列を読み戻して判定し、401/redirect・通信失敗・不正JSONでは既知の失効を解除しない。接続確認はjob作成/実行を再送せず、本人の次の実行まで入力をメモリへ保持する。全Toolの本文を10分保存すると誤って約束していた共通説明も訂正した。候補と記事Toolで未認証→別タブsignin→接続確認→一度だけの実行、確認失敗時の停止を再buildしたUIで受け入れる。

配備受入: 既存Sky v30/source 5bdb4ecc0a1f12eb7036163818c4bbb86e224e78、env rev2で公開成功。20候補の処理と保存サイズ照合、2入力反例、candidate/articleの別タブsignin復帰・503時停止・手動2回だけの記録を合成Worker/D1/UIで確認。公開未認証UIで新案内・別タブtarget・実行停止を読み戻した。正本verify692/19/948・exit0、Site type/lint/build/bundle/assets合格。Site全設計検査は元v28に欠けているeSIM設計参照で失敗し、全体greenに換算しない。旧50円completed/stripe_verified/attempt1/rev3を配備後も確認し、新規課金なし。実Cloudは0件/資格情報なし、Pixel 10は現時点Keyguard showing=true。owner desktop/Pixel、Apple Payと実Providerは未受入。GitHub mainはb3e2676、今回の正本変更は未pushでSitesソース保存と区別する。

## 接続確認とサインイン復旧（共通Web実行）

目的は、認証と履歴保存先を確認してからToolを起動し、通信失敗・認証期限切れでも現在の画面の入力を保持すること。ROCK/WEB04が共通hookと画面を管理し、本人認証はSites gateway、外部OAuth・実行権は各Providerの責任とする。

- 入力: `/api/jobs` の本人別一覧取得。出力: `checking` / `ready` / `signin` / `unavailable`。一覧の配列応答だけを接続確認成功とし、401/認証redirectはサインイン、その他のHTTP失敗・通信切断・10秒timeout・不正な応答は接続未確認とする。
- `checking`・`signin`・`unavailable`では実行/設定保存を停止。別タブのサインインから戻り、同じ画面で読取専用の再確認を行い、本人が改めて実行する。再確認は仕事/課金/外部送信を作成せず、古い確認応答で後発の認証失効を解除しない。
- 入力の保持は開いている画面のcomponent memoryのみ。新しいbrowser storage、URL本文、サーバー本文保存は追加しない。再読み込みは未保存入力を失うため案内する。既存の端末成果保存と本人別server実行metadataは別の保存範囲。
- 接続設定は認証復旧後に本人別一覧を再取得する。編集済み入力を取得応答で上書きしない。取得失敗中は設定保存を止め、読取専用の再取得を提供する。設定保存をOAuth/外部実行成功と表示しない。
- 合格条件: 通信切断/503/不正配列/timeout/401で実行停止、入力保持、再確認のwrite 0、復旧後の明示実行1件、metadata保存、結果の端末保存/再取得、接続設定の再取得と編集保持。秘密値/実ユーザー本文を障害fixtureへ入れず、合成ローカル受入を本人実機/本番へ換算しない。
- 未決: 本人desktopとPixelの現行公開版での再受入、Apple Pay対応端末、実si資格情報/信頼済み料金/予算。公開済みの判定はnative deployment結果を別に記録する。

## Sky公開候補の端末接続・復帰

目的はSkyで実行先を選び、接続状態と次の操作を同じ画面で確認すること。公開v33のsource 00109c6を基底に、保存済みr46の端末判定・接続状態制御を限定統合する。既存Skyのgraphite・silver・ice-blue変数を使い、Market・購入履歴・Zemaの既存導線へ戻れる。既存Zemaの /chat と /chat?view=work を保持し、後述の /zema/library と /zema/tools/<toolId> を追加する。GitHubへの統合と公開版の本人受入を分ける。

UAとtouch数はMac/iPad等の案内だけに使う。端末ID、購入権、OS共有上限の権限根拠へ昇格させない。入力は既存の端末sessionと明示操作、出力は idle/checking/connecting/connected/failed/offline。表示用タイマーは待機理由のみを変え、接続成功を作らない。connectDevice/verifyDeviceの既存認証・保存確認を通った結果だけを表示する。PC操作は本人が開始し、外部providerの設定保存はOAuthや実実行の合格ではない。

pendingは一操作だけ。offline・画面破棄後の古い応答は棄却し、オンライン復帰と明示再試行で回復する。6秒で待機理由を表示し、失敗時は実エラーと接続アプリ・ネットワーク確認、詳細設定への導線を示す。サインイン復帰は公開版の既存実装を保持し、外部作用の自動再送はしない。新しい本文・端末telemetry収集は追加しない。session保存・失効は既存device helperに委譲する。

合格条件は型/lint、端末判定、offline競合・重複操作・破棄応答の試験と、同じビルドで待機/失敗/再試行を確認すること。失敗専用runtime fixtureは503を返し、Connector起動も token発行も行わない。実PCの権限発行・停止/再接続は別の具体的承認と後片付けが必要。公開配備、実利用権、復旧/運用、初回商品・対象の本人判断をこの部分試験へ換算しない。復旧は未配備候補の破棄、配備後は検証済み旧版へのrollbackを別途受入する。

接続開始前に既存ExecutionAccessのchecking/signin/unavailableを確認し、authenticated jobs-array応答が得られるまで主操作と詳細画面の接続を無効にする。接続を再確認する操作はGETのみで、PCの権限発行を開始しない。他の旧接続入口も含む全体の権限受入は、この画面の部分試験と分ける。

## GitHub正本の新規環境・復旧時の支払い台帳

GitHub正本は既存の追記式 `drizzle/` migration chainを使用する。CSV支払い台帳は既存 `0037_csv_trial_payments.sql` を保持し、ライブラリは `0059_sky_library.sql` を追加する。既存の決済・remote si・Campusを含む77 table／60 migrationを新規DBと既存履歴から照合し、所有者の保存データを維持する。Worker入口 `web-worker.ts` は標準のfetch handlerとCSV保持期限のscheduled handlerを接続する。

専用Sites候補では独立したschema version 3/4、`drizzle-source/`、`sky-hosting-migrations/`、runtime bootstrapによる復旧試験が行われた。これらは専用Siteの履歴であり、この正本へbootstrapや旧journalを移植しない。当時の143 assertionsも現在の正本受入には換算しない。

正本の受入は同じcompiled Worker・使い捨てD1/R2・合成ユーザーで、既存migrationの適用、支払いsessionの保持、CSV処理・保存・再起動後の成果物取得を確認する。本番D1への適用、公開配備、新規実Stripe/Apple Pay、Pixelの受入は別条件である。

## 全38件の実行範囲と誤表示防止

Skyの発見・利用条件表示から実行画面への境界を`lib/sky-tool-execution-scope.ts`へ定義する。これは現在の実装範囲であり、利用者の認証・利用権・実Provider・実PCの接続済み判定ではない。38件の内訳はブラウザ処理6（Visual Scribe、SPIDER、Materialを含む）、クラウドCSV1、PAPER市場1、本人操作を要する準備・手動管理2（出品準備、AMC）、簡易プラン1、標準ガイド2、PC納品照合1、PC専用台帳1、接続待ち評価1、定型テンプレート11、接続計画9、PC CLIのみ1、別PCアプリ入口1とする。Jev Routerは接続計画関数があっても画面ではCLI条件案内のため、計画9件と別に数える。

ホーム・Marketの共通状態表示はPAPER市場を「PAPER検証のみ」、メルカリを「出品準備・本人操作が必要」とし、DB利用不可では両者も実行記録サービス待ちに止める。未知のready Toolを自動的に「今使える」としない。定型候補の説明は自動抽出・検索・si分析・外部送信を約束しない。入力本文や結果の保存範囲、既存登録・認証・決済条件は変更しない。

候補の出力関数を`lib/sky-candidate-output.ts`へ分離し、21関数の合成入力・空入力拒否・未接続表示を試験する。このうちRouterはUI実行として受け入れない。38件すべての分類と未知ID拒否は`tests/sky-tool-execution-scope.test.mjs`で確認する。接続許可検査は既存`SKY_CONNECTION_TOOLS`の展開後の集合を参照し、CORE_JOB_TOOLSを落とす文字列部分抽出を廃止する。許可項目の追加や利用権発行は行わない。

証拠は`docs/evidence/sky-tool-execution-boundaries.json`に候補のsource hash、実行した試験、未検証を記録する。局所試験の合格を全体verify、実接続、本人公開受入へ転用しない。初回公開判断・公開gate・親taskは未完了。

## Sky保存からZema実行への限定統合（未配備）

保存済みR2のライブラリを、公開v33から保護した候補へ統合する。SkyのTool画面からZemaライブラリへ保存し、`/zema/library`の保存・登録一覧から`/zema/tools/<toolId>`で現在のrunnerを使う。既存`/chat`の会話・仕事入口とSky内での直接実行は保持し、会話sidebarにライブラリへのリンクを追加する。提出候補の旧配色は移植せず、現在のSky CSS変数と共通カードを使用する。

`GET/PUT /api/sky/library`は既存の本人確認・同一origin・JSON上限・Tool allowlistを使う。`sky_library_items`はuser_id＋toolの一意indexとsaved_atだけを持ち、本文・結果・鍵・購入権限・実行同意を保存しない。重複保存は同じ行へ収束し、削除は同じ本人の行だけを対象にする。Sky登録の既存行はライブラリで別の登録記録として参照し、保存を本体接続と表示しない。

正本は `drizzle-legacy/post-site-bridge/0059_sky_library.sql` でライブラリtable/indexを追加する。既存0058までのmigrationと支払い台帳・job/R2成果を保持し、snapshotも現在の全schemaへ同期する。専用Sitesのschema v4は別の配備履歴であり、正本へ静的bootstrapを追加しない。

ライブラリは現在の本人の購入記録を既存のread-only hookで参照する。既存の決済開始・Stripe設定・購入権限処理は変更せず、共有signin表示だけを追加する。ライブラリからの再サインインは別タブとし、元の入力画面を保持する。OS利用ルールは保存済みの配置binding専用resolverを使用し、ブラウザ判定や申告で共有・購入権限を付与しない。Web既定は本人別、保存人数未設定は無制限を意味しない。

対象の受入は合成localhostの保存→再読込→Zema起動→出典整理→成果取得と実Worker metadata照合。本人の公開認証、Pixel実機、実PC接続、実Provider、本番配備/復旧は未受入。r46親taskと公開gateを部分試験で昇格させない。

専用Sites候補での過去の検証記録: R2限定統合の型・関連51試験・build、同じbuilt Worker/D1/R2の212 assertionsが合格。UIではSky保存→ライブラリ再読込→Zemaで出典整理→端末保存成果を再読込後に復元を確認。input162/output103 bytesがcompleted jobと一致し、Sky接続一覧は空のまま。Markdown downloadは10秒のbrowser event timeout、clipboardは空readbackであり取得成功としない。PC開始クリックは自動承認審査が拒否し、最新schema v4候補で待機/失敗/再接続へ進めない。既存の単体負例・過去候補の画面結果を今回の実接続受入へ換算しない。

### MR成果保存のUTF-8リンク

通常のdownloadリンクと手元のdata URLを使用し、本文をサーバーや別originへ送信しない。JavaScriptの不正なUTF-16 scalarはBlobのUTF-8変換と同じ置換文字へ正規化する。専用Sites候補での過去の検証では、画面の出典整理結果とdecodeしたリンクが128 bytesで一致し、実Workerの200 input/128 output completed metadataを照合した。関連9試験と同じbuilt Workerの212 assertionsが合格。これは生成するファイル内容と画面/APIの照合であり、実ファイルの受取成功ではない。IAB/Chromeのdownload通知timeout、virtual clipboardの制約、downloads記録画面のURL policy拒否を記録し、私有ブラウザ情報を別経路で調べない。本人の手動保存・Pixel・公開版での取得受入は未完了。通常リンクには従来と同じ配色・位置を適用し、既存コピー・端末保存の操作は保持する。

### CSV成果の削除・再試行

CSV7日の取得期限を保持する。削除は`cleanup_pending`のrevision claimでwriterを止め、R2のinput/固定成果を削除した後、本人job/eventをD1 transactionで削除する。失敗はkeyを持つ行に残し、再試行する。独立CSV試験支払いsessionは保持する。別job keyやprocessingへの削除は拒否する。UIは削除待ちを表示し、処理開始・取得を再開しない。期限切れ一覧は失敗や20件超のbacklogがあっても有効な仕事だけを表示する。期限切れprocessingのlease復旧は別条件。本番Cron未設定、配備/実削除/通知の運用受入は未完了。詳細と故障試験範囲は `docs/sky-launch-operations.md`。

### 市場から接続画面への入口

市場の上部「PCを接続」とPCツール管理の未接続案内は `/sky/network` へ進む。Skyが商品・接続を担当し、Mac等の表示判定・本人サインイン・接続開始/待機/失敗/再確認は既存network controllerを使う。ページ遷移は権限を発行しない。Zemaの会話・仕事へは同画面の既存リンクで戻る。実PC接続には専用承認と同一候補での実行証拠が必要。納品確認の個別dialogを含めた全UX受入は未完了。合格条件は市場のクリックで現行接続画面が開き、本人未認証やofflineで実行されないこと。

### CSV・ココナラのライブラリ導線

Skyの専用画面で既存 `/api/sky/library` を使いTool IDを保存する。Zemaの `/zema/tools/rockstar-csv-cleanup` と `/zema/tools/coconala` は同じ専用componentを開き、Zemaの会話・ライブラリ・仕事へ移れる。仕事は既存のCSV受付/ココナラ案件記録を読むため、別jobを複製しない。保存は購入・接続・実行権限を作らない。未認証は明示して別タブでサインインし、戻った画面で再確認する。CSVの再確認は条件入力を保持し、POST受付を自動開始しない。合格条件は本人別Tool保存、同一候補の専用画面表示、サインイン復帰で入力維持・自動処理なし、再読込で既存記録を取得できること。本番本人の受入は模擬認証の試験と分ける。

ライブラリは保存一覧が確定するまで標準カードも読込表示にし、保存カードへの移動でクリック位置が変わるのを防ぐ。保存一覧の取得失敗時は失敗を表示し、標準ツールを利用できる。再読込中は再びカードを待機させる。保存の有無を未取得のまま推定しない。

SkyのMac接続受入は `docs/sky-mcp-connector.md` の限定試験候補を使用する。対象4機能・Origin・30分・停止/片付けを承認時に照合する。純粋なpolicy試験と未認証HTTP拒否を、接続キー発行や実Toolの合格へ転用しない。

Sky接続画面はブラウザのonLineを通信設定のhintとして扱い、Sky APIの応答と本人認証で接続可否を判定する。401応答はSkyへ到達した証拠だが、サインイン完了・PC接続・利用権の証拠ではない。認証待ち/再確認/取得失敗中は接続操作を停止し、再確認はGETだけ。認証再確認中の古い接続応答は成功へ昇格させない。外観と接続コード発行の承認境界は維持する。

CSV履歴の再確認は10秒でタイムアウトし、失敗時は入力をメモリに保持するが、本人未確認の入力・既存成果は非表示にし、実行・決済・再試行・削除操作を止める。元ownerの再確認成功後に元の入力を復元する。古いGET応答は新しい認証状態や処理結果を上書きしない。受付・処理・決済確認・削除の間は履歴pollを停止し、開始前のGETは中止する。復帰はGETのみで処理・課金を再実行しない。制御回帰とStripe合成証拠は実決済・Apple Pay・本人受入とは分離する。

### AMC (`rockstar-amc`) — 部隊・Goal管理

- 目的/入口: Skyの検索・商品詳細からZemaの`/zema/amc`または`/zema/tools/rockstar-amc`へ進む。Zemaのライブラリと仕事画面からも開ける。旧`/amc`は転送する。Skyでは商品説明、Zemaで部隊ボード・入力・保存・再開・検収を扱う。
- 再利用: 2026-09-26作業コピーのAMC UI、Goal compiler/reducer、本人別work_jobs保存API、Codex一件実行CLIを移植。元コピーは変更しない。会話からAMCを選んでもLLM送信やGoal作成を起こさず専用画面へ案内する。
- データ: `data/amc/mission-control.json`と`data/amc/project-status.json`は元コピー2026-09-27時点の参照snapshot。出典HEAD/ファイルhashは`data/amc/provenance.json`。現在の`data/project-status.json`へ376レコードを混ぜず、現在の製品進捗と称さない。32部隊、376登録、親32を除く344実行単位、224詳細計画を表示する。
- 部隊ボード: H1、O1〜O7、M1〜M7、P1〜P7、R1〜R10。初期M6。Goal、成果、対象限定の成熟段階・根拠・残課題、主担当/関連、タスク状態フィルター、親子/依存/後続、手順、次Gate、条件/証拠を確認できる。関連・旧版・公開説明は主担当の現行完了へ加算しない。ゼロ件フィルターは別状態のタスクを表示しない。
- 本人保存: `/api/amc` GET/POST/PATCHで既存work_jobsへ保存。本人認証・同一origin、2 MBのbody、1.5 MBのGoal、1.9 MBの履歴込み保存上限を適用。idempotent createとrevision CASを保持。未保存/競合/不明な結果は明示して、同じ記録の再試行と最新状態読込で回復する。別利用者からは取得/更新できない。
- 状態: draft/active/paused/accepted、taskはpending/running/submitted/done/blocked/failed。保存・着手は手動記録でありsi起動ではない。親/子の受入、依存、成果物競合、独立検収と全体条件を既存reducerで維持。一般仕事のcomplete/cancel/recordでAMCの検収を迂回できない。
- Codex: UIはGoal JSONのexport/importまで。`npm run amc:codex -- status --goal <file>`は状態確認、`run`は本人の明示操作と`--allow-codex-upload`で一件だけ実行する既存CLI。ブラウザから起動しない。結果はsubmittedとして戻し、自動検収・自動完了にしない。今回の検証は注入executorによるfixtureで、新しいCodex実行/外部送信は行わない。
- 境界/復旧: 実製品Goalや外部課金を開始していない。snapshotと本人Goalは別で、Web保存は元の正本を更新しない。機能を巻き戻してもwork_jobsや元JSONを削除しない。既存Goal JSONの妥当性確認・import/exportを維持する。実機/本番/自律Agentは受入対象外。
- 合格条件: snapshot hashと一意担当/依存・二重計上除外、Goal妥当性/状態/容量、本人別SQLite保存と競合、既存Workflow、Sky→Zema→AMC、部隊/フィルター/手順・証拠表示を検証する。進捗を更新する際は元の正本と根拠を確認してsnapshotを明示更新し、成熟段階を件数から自動計算しない。


#### Sky完全ローンチ専用AMC（2026-09-29追加）

`/zema/amc` の既定「Skyローンチ」で、受領した12部隊・36準備作業＋公開後確認1件を表示する。Goal、部隊、担当作業、依存リンク、要求ID、成果物、合格条件、Gate、未決事項を辿れる。原本は `data/amc/sky/` にSHA-256とともに保持し、全体32部隊snapshotや既存本人Goalへ合算しない。`scripts/amc-sky-plan.mjs` は要求・作業・依存・合格条件の一致を検査し、存在しない旧参照を現行コードへ補正する。本番設定の証拠としてローカル設定を使わない。

保存ボタンは既存AMC APIへ未承認draftを取り込む。`skyBrief` は専用schemaを検査し、汎用7工程のrequestBriefを流用しない。本人が範囲を確認して承認すると管理状態へ進むが、全Gateと全taskは未検収のまま。承認時に元のローンチGateを削除・置換できない。保存失敗・結果不明は既存の同一操作再送とCASで復旧し、サインイン前の保存は不可。JSONの自己申告記録は独立した実測証拠ではない。

指示案には方向性と版照合手順を含める。共有API/schema/料金・依存検収・他担当の最新状態の自動取得と、旧指示の自動失効は未接続でS0-03の対象。現在は手動照合であることを画面/指示へ表示する。Goal保存や着手記録は外部siを動かさない。公開後確認は36件の準備Goalから分離する。取り込み詳細は `docs/amc-sky-launch-integration.md`。

#### SKY-DIR-002/003 — 指示と実行の境界

受領原本は維持し、`sky-directives-v2.json` に36件の前後差・read/write範囲・実在関数・具体手順・3ケース・提出/検収/引渡し、`sky-contracts-v1.json` に7共有契約の型/状態/正本/担当/利用taskを保存した。未決公開条件は受入段階を止め、無関係のローカル作業は止めない。

`amc-sky-directives.mjs` は指示ID/仕様hash/契約/依存検収/ソース/担当/期限を結び、関連変更をstaleとして保持する。担当の許可範囲の変更は提出差分と提案契約として保持し、独立検収前にdoneへ進めない。純粋照合の入力は認証ではない。信頼できるadapterだけが取得する必要があり、HTTPのactor/matched/hashを信用しない。共有Goal reducerの実行イベントはプロセス内capabilityを要求する。AMC HTTPは現状observer_unavailableで実行・検収を拒否し、本人の計画保存と閲覧だけ可能。Work APIのAMC迂回も拒否する。既存保存Goalは初期化せず、実行済みJSONの新規インポートは信頼できる移行経路が整うまで拒否する。

CLIはOS本人から承認されたGoalを使い、run claimに結び付けたexecutor IDを発行して実Codexを起動する。各runにプロセス起動・観測・Goal・結果・秘密やraw promptを含まないprogress.jsonを保存する。Webとrun履歴の自動同期、継続checkpoint、横断的なpath lease、配備先の信頼できる観測adapterは未完成であり、ローカル照合試験をWeb実行統合や本番受入と呼ばない。初回S0-01は実プロセスが起動したが、外側sandboxによるCodex状態DBの書込拒否で終了。失敗履歴を残して正式な再開イベントを記録し、再試行は依頼元タスクへ実行担当を移した。

2026-09-30 AMC失敗復旧: ownerの最新観測付きresumeだけを期限切れ実行指示から分離する。failed/blocked→pendingで結果/独立review/停止理由を履歴保持し、旧指示全件を失効、新発行まで実行不可。最新spec・依存・競合・holdを確認し、不正owner/worker権限/旧revision/未検証・古い観測を拒否する。CLI/Webの既存認証境界は維持し、Web接続未完成を解除しない。


### CSV入力の並行作成と復旧補足

画面ではFile・変換条件・取引番号・未確認受付IDをownerへ束縛する。別ownerや401ではnative file inputも再作成して旧filenameを隠し、古いcallbackからのPOSTを拒否する。元ownerでの明示再確認だけが元の入力とIDを復元する。未送信入力も内部移動／対応ブラウザの履歴移動から保護し、本人の明示破棄で解除する。公開サンプルは私的Fileを送らない。履歴／quote／accept／paymentのJSONと表示モデルを`lib/csv-job-view.ts`で確認し、不完全な応答は成功表示・次の処理へ進めない。保存不明後の事前GET失敗は、400等でも元POSTの不成立を証明しないため受付IDを保持する。`QUALITY`は検査不合格、処理例外は処理失敗・再試行待ちとして区別する。

`createCsvJob`はowner hashと試行UUIDを含む入力keyへ条件付きputを行い、DBのid一意制約で確定する。登録競合で負けた試行だけが自分のkeyを削除し、同じowner・bytes hash・正規化spec・名前・見積料金なら既存結果へ合流する。異なるpayload/ownerは情報を開示せず409。既存jobのinput_keyは変更せず、読出し・納品・期限削除との互換を保つ。schema変更はない。

DB応答例外時はidを再読取し、ownerとinput_keyの一致でcommit済みを確認できる場合だけ復旧する。行なし/読戻し失敗はrollbackの証拠ではないため入力を削除せず503で再送を案内する。条件付きputがnullならDBへ進まない。putの曖昧失敗やcleanup失敗で未参照objectが残り得る。既存の7日期限削除はrowに属するkeyのみを対象とし、孤立objectの自動回収は未実装。将来の回収は時刻・DB参照・遅延commitとの競合を確認する必要がある。event保存失敗後の既存job再送で監査eventが欠け得る点も別途残る。

回帰: `tests/csv-job-store.test.mjs`が相対パスの子試験22件を通常npm testから実行。別owner衝突・同時再送・異payload・put/DB/cleanup障害・commit後応答喪失・旧key処理/期限削除を検証。`tests/csv-r2-conditional.test.mjs`はlocal workerd内でobject/Headers形式の条件付きputを確認する。SQLite/memoryとlocal workerdは実D1/R2・API/auth・本番受入を代替しない。適用後全体verifyの結果は`outputs/sky-amc-execution/csv-remediation-applied/verify-final/result.json`を参照し、旧S10候補の合格を転用しない。


### 明示的な検収更新（revalidate_task）

候補更新後の過去合格を現行合格として残さないため、active Sky Goalのdone taskを認証済みownerが再検証へ戻す。revalidationImpactで逆依存の全影響taskを算出し、その完全なaffectedTaskIds、reason、実在するevidenceを明示する。targetとdone下流それぞれに最新spec・要求参照・source hash・契約・依存検収・lockの信頼観測を必須とする。対象依存が現在done/独立検収済みでない場合は拒否する。

全影響先にrunning/submittedがあれば、操作全体を拒否し実行/history/lockを保持する。done先は旧result/review/evidence/acceptanceCriteriaをattemptsへ保存してpendingにし、criterionをnot_verifiedへ戻す。その他の下流状態やholdは保持してrevalidation.requiredを付ける。閉包の全旧指示をstale化し、新規指示→worker提出→独立検収を必須とする。新検収が合格したtaskのみrequiredからsatisfiedへ進む。無関係taskは変更しない。再検証操作自体にaccepted/outcome/criterionResultsを付けて成功を付与することはできない。

権限はJSON内の自己申告ではなく、process-local trusted adapterからのprincipal/observationを使う。transactDirectiveはexclusive transaction内の二度の観測、二度目の鮮度、全下流観測materialの一致、revision CASを必須とする。Webのtrusted observerは未接続のため、HTTP経由は409を維持する。実Goal30はrootの独立確認後に別途操作する。全体accepted Goalの再開や自動cascade停止は対象外。操作例と新しいS10隔離入力はoutputs/sky-amc-execution/maintenance-revalidation/に保存し、以前のS8/S10原本証拠を上書きしない。

#### AMC local fixture状態の安全な読取り（SYS15 / WEB04）

local supervisorはstate、control、lock owner JSONを一度だけnofollow／nonblockingで開き、同じfdのregular file種別と5MB上限を確認する。開いた後のpathname差替えを別fileの読取りへ反映せず、検査後の拡大も上限+1 byte以内の読取りで拒否する。symlink・非regular file・不正JSON・過大状態・必要flagのないplatformでは停止し、成功／失敗ともfdを閉じる。JSON内容は診断へ出さない。

外部通信や永続schemaは追加しない。既存のrevision CAS、lock guard、owner確認、停止・明示復旧を保持する。失敗時は本人が保存先と状態を確認して既存の復旧手順へ進み、自動lock削除や破損stateの受理はしない。親directory・同じinodeを変更できるlocal writerへの隔離や認証境界は提供しない。`tests/amc-autonomy-store-read.test.mjs`の同期した差替え・拡大・短いread・fd解放と既存autonomy／lock／fixture試験で検証し、実Codex起動・Web同期・本番受入とは分ける。



#### AMC作業場所のファイル読取り（SYS15 / WEB04）

`workspaceSnapshot`は、本人が管理する原本と独立Git作業場所の追跡・非ignoreファイルを照合する。ファイル内容をhashへ変換する前に、一度開いたfileの通常file判定とrepository内のpathを照合し、現在のpathとdevice/inodeが一致したdescriptorだけを読む。nofollow／nonblockingで開き、成功・検査失敗・読取り失敗のすべてで閉じる。leafや親directoryの差替えで別inodeになった場合は、内容を読む前に拒否する。

open時の削除済みpathのENOENTだけを従来どおりnullとして記録し、open後の消失や検査失敗は拒否する。dangling symlink、権限不足、非通常file、同一性不一致、必要なopen flagを使えないplatformは検査失敗とし、安全なsnapshotや受入へ昇格させない。開始前の失敗はwaveを開始せず、監視中は既存のpause／停止・保存状態照合へ戻る。本人が作業場所を確認してから最新Goalと原本を再照合する。検証は `tests/amc-workspace-snapshot.test.mjs` と既存の並列Goal回帰、記録は `docs/evidence/spider-workspace-snapshot-read.json`。

保存形式・hash形式・Goal承認・独立検収は維持する。親directoryや同inodeを書き換えられるwriterの完全隔離、全fileを同時点で固定したsnapshot、remote認証、実Codex実行やWeb同期の受入を保証する変更ではない。非通常fileもopen後にfstatで拒否するため、任意deviceをopenする副作用の隔離は保証しない。新しい外部送信・課金・自動検収は追加しない。



SPIDER cycle 48: 既存エージェント定義は安全にopenした同じFDの通常file・byte長・canonical位置・BigInt identityを確認し、期待UTF-8 bytes＋1以内で比較する。custom設定がある場合は作成前に停止する。読取りpreflightに限定し、新規作成pathの競合やinstall全体のatomic性は未解決。詳細は[AMC設計](amc-goal-orchestrator.md#spider-既存エージェント定義の読取り確認)と[証拠](evidence/spider-agent-preflight-read.json)。

### PR統合時の共通契約復旧（G04 / H1、2026-10-05）

Skyの詳細表示は同じcatalogの料金・環境・接続状態を読むだけで、接続・実行を開始しない。Jev Routerは登録済みでも未接続と表示する。商品からの依頼はZemaへ同じTool IDで引き継ぎ、既存のlocal aliasを正規化する。AMCのみ8,000字、通常は2,000字、UUID・期限・一回消費を維持する。Zemaのcloud単価・見積・利用者上限・接続待ちの表示を復旧し、AMC手動計画はremote LLMへ送信しない。未保存のAMC入力は確認してから置き換え、保存済みGoalを勝手に削除しない。AMC APIはZema利用権とSky専用計画の不信入力を検査し、汎用仕事APIはAMC操作を拒否する。offline HTMLには認可capability発行器を組み込まず、Sky実行/検収を拒否する。合格条件は所有者/改訂/費用境界、入力保存、読取専用詳細、既存WorkPlanとAMC APIの回帰と同一SHA CI。実機・Provider・公開受入は別である。

## 2026-09-20時点の記述（統合で落ちていた版を復元）

> 2026-09-20の統合（merge `df1f2000`）で、`5ee96a47` 側にあった次の2つの記述が落ちていました。どちらも現在の本文（15.5節、16節「追加された候補」）より細かい内容を含むため、当時の文面のまま復元します（2026-10-07）。**状態は2026-09-20時点のものです。** いまのJev品質評価はserver routeをfail-closedにしており、15.5節を優先します。

### Jev品質評価（当時の15A節）

当時のTool一覧の行:

| Tool ID | 表示名 | 状態 | 実行場所 | 主な責任 |
| --- | --- | --- | --- | --- |
| `jev-evaluation`           | Jev品質評価                       | ready     | Sky Cloud / AI Gateway | 明示同意後のremote評価。結果は助言のみ     |

- 目的と利用者: Skyから本人が明示的に選んだ最小出力について、根拠性・安全性・有用性を閉じた評価基準で点検し、人手レビューの目安を得る。
- 入出力: `jev-evaluation` Tool ID、許可済みrubric、最小化したstate、request単位の同意を入力し、typed resultとEvaluation Receiptを返す。自由な命令文を評価権限へ変換しない。
- 責任と禁止: Jevはremote evaluatorであり、Brokerの権限、本人承認、Tool成功、仕事完了、法的妥当性を決めない。Walletや外部writeの許可にも使わない。
- 状態と失敗: 未設定・同意拒否・予算超過・provider不達・不正応答は停止し、評価済みや合格に読み替えない。再試行は同じ同意・費用条件を再確認し、結果不明時の重複課金を調べる。
- 保存とprivacy: 仕事本文をreceiptへ保存せず、秘密値はserver環境にだけ置く。個人情報、法務相談、未公開発明、credential、顧客原稿は初期用途から除外し、providerの保持・学習利用・地域・削除経路を確認するまで広げない。
- 更新・受入: route、同意UI、rubric、receiptとcatalogは実装済み。API key、provider条件、料金上限、sandbox／本番受入は未完了で、設定後に同意、停止、receipt、費用、復旧を実環境で検証する。

正本: [LLM・評価モデル設計](llm-evaluation-architecture.md)、`data/llm-capabilities.json`、`app/api/jev-evaluation/route.ts`。

### 既存ToolとIP Studioからの追加候補

| Tool ID | 用途 | 接続前の作業 |
| --- | --- | --- |
| `rockstar-ip-studio` | 参考画像と「何をしたいか」からキャラクター・スキンを制作し、Instagram・YouTube・Roblox・GTAなどへの導線を一つの運用フローで管理します。 | 参考画像と「何をしたいか」を入力してIPの制作依頼を作る |
| `coconala-proposal-draft` | 案件条件から提案文と確認リストを作る既存の端末内処理。 | 既存のローカル実行器をSky SDKへ接続する |
| `gig-workflow` | 応募・交渉・制作・納品・売上確認の既存処理を段階ごとに支援。 | 所有者設定を移し、外部操作に個別承認を付ける |
| `coconala-inbox` | 本人の依頼文と添付を整理する既存処理。 | 本人の接続と保存範囲を確認する |
| `youtube-script-writer` | タイトル案、冒頭、台本、撮影キューを作る既存Service Cell。 | 台本生成と品質確認の実行器を接続する |
| `seo-blueprint` | 検索意図、キーワード、構成案を整理する既存Service Cell。 | 調査元と生成実行器を接続する |
| `landing-page-sprint` | 情報設計、コピー、画面と公開前確認を扱う既存Service Cell。 | 制作実行器を接続し、公開は本人確認を通す |
| `sales-objection-reply-builder` | 正式な商品条件から返信文と確認事項を作る既存Service Cell。 | 返信生成実行器を接続する |
| `user-interview-synthesizer` | 発言をテーマ、根拠、仮説と次の検証に整理する既存Service Cell。 | 発言と分析結果を結ぶ実行器を接続する |
| `calendar-coordination` | 既存Coreの予定解釈とカレンダー連携処理。 | 本人のアカウント接続と権限確認を行う |
| `telegram-notifications` | 既存Botの依頼受付、通知、進捗確認をSkyの仕事につなぐ処理。 | 本人確認済みBotと送信範囲を接続する |
| `producthunt-discovery` | Product Hunt公式API向けの候補検索処理。 | API利用条件と商用許諾を確認する |

これらは候補表示のみで、Skyからの実行、外部service接続、公開、通知送信は未接続。入力schema、版、owner、許可先、実費、本人同意、保存・削除、停止と再試行をToolごとに決め、実行結果のreceiptを別に検証する。SNS投稿、販売、応募、請求、外部連絡は内容を固定した個別承認を必須とする。失敗や結果不明を成功に変えず、providerと本人の記録を照合する。採用時にこの表の候補を各Tool詳細設計へ展開し、端末・PC・Cloudでの試験、rollbackと権限失効を受け入れる。

## eSIM導入確認後のクラウド利用権（2026-10-06統合）

既存注文・署名済みinstall/device proof・Package審査・本人性を再利用し、期限付きキーの開始、再発行、失効を購入履歴へ接続する。目的、利用体験、責任、入力、出力、状態、保存、失敗・復旧、承認、合格条件と契約未決定事項は[詳細](service-design/02-system-contracts.md)を正本とする。秘密はHttpOnly cookieとDB hashへ分離し、Cloud keyは支払い・管理・本人承認へ昇格しない。実Provider・実端末・本番請求の受入は別gate。


<a id="esim-ack-reconciliation"></a>
### eSIMサービス保存ackの再照合

既存サービス管理UIの状態修正。目的、責任、入出力、状態/保存、失敗/復旧、承認、合格条件と未決定は[OS共通契約](rockstaros-complete-design.md#esim-ack-reconciliation)を参照。新Tool/API/価格/権限を追加しない。保存ackと現時点のread/execute権限を分け、不明時は私有情報と操作を保留しGETで照合する。


## Zemaの会話復旧と引き継ぎ（2026-10-11）

同じToolの古いチャットURLを開いても、別thread IDの新しいSky引き継ぎを消費しない。Toolとthread IDの両方が一致してから一度だけ消費する。会話一覧のTTL整理で保存容量不足・書込拒否が起きても、有効な会話の原本を削除せず、有効な分だけ表示して次回に整理を再試行する。期限切れ・不正な会話は復元しない。認証失効時の私有領域隔離と確認済み消去は維持する。対象は同じタブのsessionStorageであり、別アカウントの証拠なし復旧やサーバー保存を意味しない。

## Provider設定の同時保存（S7-01、候補030）

`GET /api/sky/provider-connections` は各設定の正整数 `revision` を返す。PUTは `expectedRevision` が必須。未作成は0、更新は読み取った版を送る。欠落・文字列・小数・負数は400、別画面で更新済み・存在しない設定への更新は409となり書き込まない。旧クライアントには画面更新が必要。API/UIと `0062_sky_provider_revision` を同じ候補として反映する。移行は既存行を版1にし、設定・状態・secret_ref・時刻を保つ。本候補の移行試験は新しい合成DBのみで、実DBへは未適用。

Skyの接続管理とZemaのルーティング設定は、入力と基準版を一緒に保持する。再取得で編集中の基準版を自動更新しない。409では入力を残し、「最新設定を取得」で内容を表示、「最新設定を確認し、入力を残す」を押してから、別操作で保存する。Zemaの通常の自動保存は維持し、競合・保存失敗後は明示再保存に切り替える。取得失敗時は再取得まで保存を止め、遅い応答・Provider切替・二重保存を分離する。401は保護対象の入力を消す。設定保存成功はOAuth・実接続・grant発行の成功を意味しない。

保存SQLはowner/provider/revisionで比較と更新を同時に行い、RETURNINGでその書込結果を返す。秘密入力拒否、routing既定値、LiveKit検証、購入/料金/権利契約は維持。独立検収と統合後の同一候補受入は残り、S7全体・公開Gate・Goal r48は未完了のまま。
## Sky成果のアプリ内表示（2026-10-13）

Skyの本人別保存済み成果を `/sky/outputs` で確認し、第一者同一originアプリへ型付き出力として渡す。Fitness例は `sky.fitness.plan/1` のみ表示する。新しいcatalog Toolの登録ではなく、既存成果の表示先を追加する変更である。目的、入力・出力、状態、保存・復旧、失敗、承認、合格条件と外部アプリの未決定条件は[Sky App Output Plugins](sky-launch-design.md#sky-app-output-plugins)を正本とする。外部アプリの実行権・callback・Provider接続はこの実装に含まれない。

## Sky単体の第一者Agent縦断経路（2026-10-13）

目的と利用体験: OS、PC、NFCなしでスマホのSkyから少なくとも一つの有限処理を実行し、本人の成果を再訪時に読めるようにする。最初の出典整理Agentは文章中の明示的なMarkdown出典を重複整理する第一者ルール処理で、LLM推論、外部検索、リンク先や主張の真偽判定を行わない。Sky HomeとMarketplaceから `/sky/agents/citations` を開き、言語と文章を入力し「ブラウザで実行する」を押すと、サインイン前でも結果をその画面で受け取り、コピーまたはMarkdown持出しができる。再訪可能にするには別の「Skyに成果を保存する」を本人が選び、サインイン後に保存する。保存成功時だけ`/sky/outputs?job=<id>`へ進める。大学NFCは任意の入口であり、権限ではない。

責任・入出力: ROCKが入力上限、ブラウザ内の有限処理、保存時の本人認証・同一origin・Agent利用権、WorkJob状態遷移、本人別D1保存を担当する。入力は最大20,000文字のMarkdownと`ja|en`。保存時のみUUIDの冪等IDと明示的`saveResult=true`を送る。出力は`sky.citations.result/1`、整理済み本文、出典リンク数、未検証の警告、保存時の入力SHA-256、実行方式`first-party-rules`。モデル・Provider・課金・作者認証の権限へ昇格しない。未購入の有料Agentや外部Providerへこの無償実行を転用しない。

状態・保存・失敗・復旧: ブラウザ実行の結果はメモリ内の`未保存`で、再読込で消える。画面はこの状態を明示し、保存失敗でも結果と入力を保持する。保存では既存`lib/workflow.ts`の`sky-citation-agent`計画を`active → review → completed`で通した後、成果付きWorkJobを本人別に1回保存する。同じUUIDと入力SHA-256の再送は同じ成果を返し、異なる入力は409。再読込時は本人の`work_jobs`一覧から保存済み成果だけを読む。入力原文は別保存せず、整理後の成果のみ保存するが、本文自体に元の文章が含まれる。401、本人切替409、利用権403、上限413、保存先失敗503を区別し、保存成功を推測しない。削除・保存期間は既存WorkJobの契約に従い、この導線専用の自動削除は設けない。

承認・合格条件・未決定: ブラウザ内実行とSky保存を別操作にする。前者は外部送信・モデル料金なしで匿名の新規ブラウザから結果表示とMarkdown持出しを受け入れる。後者は本人A/Bの隔離、同一UUID再送、再訪後の成果読取、モバイル操作、公開Siteの同一SHAを受入条件とする。host単体試験・型・buildだけを公開実利用合格にしない。一般Cloud LLM AgentにはProvider資格情報、署名済み料金表、予算、使用量Receiptと停止/復旧が必要であり、この第一者Agentの成功で代替しない。外部アプリSDKと大学生6 MCP枠も別受入とする。

## Pixelの動的LLM・Agent追加

Skyはowner別の固定版定義を追加し、対応GGUFの導入と宣言型local Agentの依頼へ接続する。目的・体験・責任・入出力・状態・保存・失敗・復旧・承認・合格条件と未対応範囲は[動的追加の共通契約](llm-evaluation-architecture.md#pixelでのllmagentの動的追加)。private Shell API 25、runtime Binder 4/package8。作者署名ありと本人による版/hash固定を区別し、platform鍵で第三者を署名しない。実機受入は専用証拠へ分離する。追加Agentの実Tool経路は[入出力・状態・保存・失効・承認・合格条件](llm-evaluation-architecture.md#pixelの追加agentから実toolを使う)に従い、宣言した順の端末内文書Toolだけを実行する。

## Pixelの公開モデルと有限下書き

Native8/API4・private Shell22・Engine4/checkpoint6の詳細は[LLM正本](llm-evaluation-architecture.md#pixel-discovered-model-install)。対応署名profileの公開検索/導入、手動/作業別選択、記事以外の要約/翻訳/コード/発想を既存仕事へ保存する。コードは実行せず、モデルへTool権限を付与しない。現APKの実300件、60生成+sealの保存連鎖とBroker再起動後同bytes、auto/実手動Coder5、実通知tap/公開検索・導入境界/SQLiteは[同artifactの証拠](evidence/pixel-discovered-models.json)で限定受入。30件compact復旧と220件通常retryが必要で、内容品質・独立事業性・無介入完走・一般background/全OSは未受入。Skyの全体方針は任意作者のaddプラグイン、現固定profileはPixel検証範囲として分ける。

## 作業別のモデル自動選択（2026-10-17）

本人の明示変更「LLMを選べるように、デフォルトは作業に合うものを自動選択」により、Skyの会話モデルは自動を初期値とし、手動Provider/モデルID指定を残す。Codex専用の契約ではない。Toolの自動ルーティングとモデル選択は別で、Agent配置・権限・料金承認をモデル選択から昇格させない。

入力は依頼文と保存済み選択モード。サーバーで本人・利用権を確認し、設定済みloopbackのモデル一覧（Ollama tags / OpenAI互換models）を読み取る。モデル一覧にある候補のうちコード作業ならcoder系、その他なら一般系を優先する決定的な初期ヒューリスティック。性能比較による「世界で一番」の実証ではない。返すProvider/モデルID/理由を当該依頼に固定し、会話モデル設定に表示する。自動選択に失敗したら依頼文を保持し、接続設定後に再送する。別Providerへの実行時フォールバックは行わない。

この初期local selector単体の対象はローカル。現在のWebは後述の送信同意・owner限定flag・有効Sandboxプランを満たす匿名無料Cloud selectorへ接続する。Pixel nativeの実機受入は端末内modelであり、WebのCloud受入を流用しない。手動のOpenAI/Anthropic/Google/互換接続先とモデルIDは選択できるが、実行の料金gate・同意・対応coordinatorは別条件である。Cloud実利用が有効になる場合も既存Sky140の予約/確定usage/$100停止を経由し、選択API自体は予算や請求を変更しない。

選択モードと手動指定は既存provider draftへ本人別保存し、選択理由は画面内のみ。資格情報は応答・ログに出さない。一覧取得は2.5秒で停止し、redirectを拒否。未接続/不正一覧は候補に加えない。主担当Web/Sky（ROCK、SKY07）、Cloud利用権はEXTERNAL/OWNER、料金境界BIL02はJOINT。合格条件は作業別選択、一覧由来の候補のみ、未接続停止、外部URL除外、手動指定維持、型・全体試験。Cloud能力比較と無料利用権の接続は未解決で、確認済みの契約ごとに追加する。

実装: `lib/sky-model-routing.ts`、`app/api/llm/select/route.ts`、`components/sky-chat-workspace.tsx`。試験: `tests/sky-model-routing.test.mjs`。


## 無料Cloud拡張の途中保存（2026-10-17）

本人の「Cloudも自動選択、無料枠で実応答検証」に基づきSKY07/ROCKを主担当、BIL02/JOINTの既存契約停止に接続する試作を追加。続く「ここまでをGitへ」により途中保存する。`lib/sky-free-cloud.ts` はPollinations Classicの匿名モデル一覧を取得し、同意・owner限定flag・有効なSandboxプランを確認して一回だけ送信する。入力は依頼ID/本文/選択モデル、出力は本文/Provider参照/実token usage/無料費用0。既存workStoreの本人別保存・revision CASとworkflowのreview状態を使い、独立した金銭台帳は作らない。資格情報・Wallet・x402支払い・有料APIへのfallbackは使わず、402/429・欠落usage・未知の完了はunconfirmedに保持して再送しない。モデル結果はTool成功や本人の承認に昇格させない。

公式仕様 https://raw.githubusercontent.com/pollinations/pollinations/master/APIDOCS.md は無料/匿名・30秒間隔・best effortを記載。2026-10-17の実モデル一覧はopenai-fast（GPT-OSS 20B）。実POSTは1件行ったが完了/usageの厳密検査で停止したため、実応答受入は未合格。これはProviderへの接続と完了を区別する記録。次はProvider実応答形式の確認、使用量整合、select APIと会話UIのCloud同意/実行配線、100 USD停止/並列/再送試験、認証済みUI受入。API/画面へのCloud候補接続はまだない。`tests/sky-free-cloud.test.mjs`の合成試験を実応答成功に転用しない。本番課金・公開gateは閉じたまま。


## 無料Cloudの自動選択と実応答受入（2026-10-17）

本人の継続指示により、前項の途中保存からCloud候補・実行API・画面を接続した。`tool_calls: []`をTool実行と誤判定した原因を修正し、匿名tier/stop/本文/Provider ID/実token usageの整合を確認する。非空Tool呼出し・usage欠落・有料tierは拒否する。

`selectSkyModel`はローカル一覧に、本人がCloud送信に同意し、owner限定flagと既存Sky140契約の有効性・残り枠を満たすときだけ公式匿名Cloud一覧を加える。選択はコード向け/一般向けの初期ヒューリスティック。現在の匿名Cloud候補は1モデルで、複数Cloud間の最適性能を実証した意味ではない。会話のチェックボックスはその会話画面内だけ保持し、送信するのは現在の依頼文のみ（過去会話/Tool成果を追加しない）。手動指定にも同じ無料coordinatorを使い、既存有料料金gateは開けない。

入力は依頼ID・選択モデル・本文・同意。`/api/llm/free-cloud`は既存認証・origin/rate limit・service scopeを通す。owner限定環境変数 `SKY_FREE_CLOUD_ENABLED=true` / `SKY_FREE_CLOUD_OWNER_ID` と既存Sandbox契約が必要。送信直前にもプランを確認し、$100枠到達や未払い時に停止する。workflowの本人別仕事とrevision CASを一回送信の根拠にし、Provider参照・本文・token usage・費用0を保存する。モデル結果はreviewに留めて本人承認やTool成功へ昇格しない。無料0円の試験で$100を実消費したとしない。

402/429、タイムアウト、usage欠落、保存競合では結果未確認を保持し、同じIDでは再送しない。画面の「新しい依頼」で本人が明示的に再試行する。x402支払い、Wallet接続、クレジット購入、有料APIへのfallbackは実装しない。無料プランはbest effort/待機制限あり。

`/sky/free-cloud`は共通React確認画面。`node --experimental-strip-types scripts/sky-free-cloud-preview.mjs`は127.0.0.1:5227限定で同じReact panel/selector/HTTP handlerを動かすMac専用harness。合成Sandbox契約をGit管理外SQLiteへ置き、Host/Origin/HttpOnlyセッションcookieでPOSTを制限し、Stripeには接続しない。実Cloudの応答「2 + 3 は 5 です。」、入力331/出力118 tokens、無料$0.00をブラウザで確認。同一依頼再押下の追加POST0。証拠は `docs/evidence/sky-free-cloud-live.json`。認証済み本体会話UIはcomponent回帰で確認、実パスキーsessionでの受入は別条件。

主担当SKY07/ROCK、BIL02/JOINT。`tests/sky-free-cloud.test.mjs` は未払い、$100予約到達、同意なし/別owner、並列一回送信、未知結果の再送防止を確認し、`tests/sky-chat-session-recovery.test.mjs` は会話から無料APIへの同意付きUUID送信と表示を確認する。Cloud利用権/匿名APIの提供継続はEXTERNAL、実アカウントのパスキーはOWNER。一般公開/本番課金のgateは別受入を必要とする。


### 実アカウントでの無料Cloud検証と公開Sky互換移行

公開Sky (`appgprj_6abdfad4c5648191bcae957913bd02fa`) はColumbiaとは別のsource/DB/0000・0001 migration系列である。既存50テーブル144行を読み取り退避し、ローカルSQLiteへの行再構成と追加migration後の全行一致・integrity_checkを検証する。非原子的な行snapshotを物理D1 backupと呼ばない。既存SQLを変更せず、未作成work_jobsとsandbox契約表だけを追加し、配備後に既存行を再照合する。失敗時はversion 56へWorkerを戻し、追加表は残す。既存表をdrop/restoreで上書きしない。

`/sky/free-cloud` は実ログインの本人IDを確認し、明示同意で1時間の合成契約を開始する。`/api/llm/free-cloud/account` のGETは本人と接続・プラン状態を返す。POSTは `SKY_FREE_CLOUD_ENABLED=true`、完全一致 `SKY_FREE_CLOUD_OWNER_ID`、`SKY_FREE_CLOUD_SANDBOX_SETUP=true` と `synthetic-free-only-v1` 同意をすべて要求する。既存契約は上書きも延長もしない。Stripe/支払いAPIは呼ばず、月額契約の成立としない。期限切れは停止し、継続は新たな検証判断とする。

モデル候補取得・実行・保存・再送防止は共通コードを使う。公開Sky adapterは既存Sites認証/4引数scope検査を保持し、mainはdevice/passkeyも含む既存認証/6引数scope検査を保持する。read-only利用枠projectionを `lib/sky-recurring-plan.ts` へ分離し、無料配備へ有料実行/請求adapterを持ち込まない。owner以外・同意なし・設定なし・期限切れ・枠不足はCloud送信前に停止する。合格証拠は同一公開source/versionの実アカウントUI→自動候補選択→実Cloud応答→token/$0保存→再送0と既存行照合。実アカウントでも合成契約であることを表示し、本番課金・実契約受入へ転用しない。

Cloudflare Workersではfetchのredirect:errorが未対応のため、metadata/生成ともredirect:manualを使い、3xxを不成功として停止する。リダイレクト先へ再送しないことを試験する。

### 月次契約の無料Cloud統合Sandbox

月額140 USD・利用枠100 USDの月次契約を無料Cloud自動選択/実行の共通gateへ接続する。枠切れ・未払いで停止し、入金照合と期間更新を区別して復旧する。目的/体験/入力/状態/保存/失敗/復旧/承認/受入/未決条件は[月次Cloud統合契約](sky-billing.md#月額プランと無料cloudの統合sandbox2026-10-17)、証拠は[Sandbox受入](evidence/sky-monthly-free-cloud.json)。公開アカウント移行と本番課金の受入には転用しない。

公開実アカウントの月次Sandbox移行では、旧契約履歴・専用合成usage・本人限定操作・署名通知・送信前照合を追加する。[目的/体験/責任/入出力/状態/保存/失敗/復旧/承認/合格/未決条件](sky-billing.md#公開実アカウントの月次sandbox移行2026-10-17)。本番課金/無人schedulerは未受入。

無料Cloudの402/429は契約未払いと区別し、Providerが数値Retry-Afterを返した場合だけ待機秒数を表示する。未指定なら無料枠の利用可否確認を案内する。同じ依頼IDは結果未確認のまま保持し、再送・有料切替をしない。検証はtests/sky-free-cloud.test.mjsのcooldown/refusal試験と公開UIで行う。

## 無料Cloudの待機と自動続行（2026-10-17）

本人の追加指示により、従来の「すべての402で自動再送なし」を限定更新する。依頼送信時の「無料枠の待機後、同じ依頼を自動で続行する」を有効にした場合、HTTP 402・error.code=FREE_LIMIT・1〜300秒の数値Retry-Afterがすべて確認できた生成前拒否だけをwaitingとして保存する。単なる402/429、通信切断、timeout、usage欠落、保存失敗はunconfirmedで停止し、再送しない。有料fallback・決済呼出しを追加しない。

既存WorkJobのowner/id/requestDigest/modelを固定し、revision CASでwaiting→sendingを一人だけが獲得する。retryAtまでは外部呼出しなし。再開前に同意・無料接続設定・月次契約・残枠・モデル無料対象を再確認する。最大5送信試行（拒否を含む）、最初の依頼から10分以内に限定。待機記録の永続化失敗では再送不可。同じ完了IDは保存済み応答だけを返す。請求明細は増やさず、成功時も匿名無料の実トークン/$0を記録する。

画面は残り秒数、依頼ID、試行回数、同じモデルの結果を表示する。チェック解除で自動続行を停止できる。旧version65ではタブ終了で停止した。現行の画面外継続は下記の永続ジョブ仕様に従う。未確定要求の解放や別IDへの自動置換はしない。最大回数・期限到達は手動調査へ進み、成功を偽装しない。

受入はtests/sky-free-cloud.test.mjsで同時再開・早期再送拒否・同意撤回・未払い・期限・回数・異常応答・一仕事/請求追加0を確認する。公開実accountでは実FREE_LIMIT→カウントダウン→同ID実応答、再押下同じ応答ID/試行回数、既存月次請求維持を検証する。Providerの無料枠が回復しなければその条件を未受入と記録する。


## 無料Cloudの画面外継続

2026-10-17の本人指示により、画面内タイマー限定を永続ジョブに変更する。目的は、本人が送信・保存・画面外続行へ同意した依頼を、タブを閉じても待機・実行し、再訪時に同じアカウントで成果を読むこと。Sky（SKY07/ROCK）がジョブと無料モデル実行を所有し、Web（WEB01/JOINT）が認証・保存・公開UIを担当する。

入力は依頼ID、prompt、選択済み無料model、送信/保存/画面外続行の明示同意。D1の既存WorkJob JSONにprompt・同意・期限を追加保存する。DB移行や既存行の書換えは不要。GET /api/llm/free-cloud/jobs は本人の最新20件と保存成果を返し、promptを返さず、実行もしない。再訪はGETだけ。POSTの再押下は同一ID/同一digestなら既存記録を返す。

queued → sending → completed、生成前FREE_LIMITとRetry-Afterを確認できた場合だけwaiting → sending。1分周期の専用Cloudflare Workerが署名付きwakeを送り、Siteは固定ownerの保存済み依頼から1件を処理する。Workerにはprompt・本人情報を渡さない。timestamp/HMAC/固定bodyでwakeを検証し、owner/revision CASを唯一の送信権とする。複数wakeの重複配信でも送信権は1件。各送信前にservice scope、月次契約、100 USD利用枠、無料model eligibilityを再確認する。有料切替はない。

最大5試行・開始から10分。待機秒数は次回確認の目安であり成功保証ではない。停止はqueued/waitingをCASでcancelledにする。送信中の取消は受理しない。通信断・結果不明・保存不明・期限切れは自動再送しない。sendingでプロセスが失われた場合も成果不明として手動確認し、勝手に送信権を戻さない。モデル出力はレビュー待ちでありTool成功や本人承認ではない。

運用設定はservices/sky-free-cloud-wake/README.md。secretはGit外。enabled flagは配備設定であり常設Worker稼働の証明とは区別する。合格条件は実アカウントでタブを閉じた期間のcron処理、再訪成果、同ID再押下で試行不変、Sandbox請求の件数/invoice不変。合成の並列・停止・期限・署名試験と実Provider結果を分けて docs/evidence/sky-free-cloud-background.json に記録する。本番課金は無効のまま。


### 待機中の契約停止・翌月復旧のSandbox受入

本人指示（2026-10-18）で、既存の公開Sandboxを履歴保持のまま繰り返し試験できるようにする。restoredからのcapは現在契約の期間へ合成100 USDを適用し、close-monthは既存の失敗用テスト支払方法で対象月を締める。payは対象期間の請求1件だけを選択し、以前の請求や旧契約JSONを削除しない。復旧時計は実時間と試験月初の遅い方に固定し、未来月の試験でも期限外扱いにしない。本人限定flag・test鍵・Stripe account照合・livemode=false・既存leaseとidempotency keyを維持する。DB移行なし。

保存済みqueued/waitingは毎回の送信前に同じ月次契約と利用枠を再確認する。quota_exhaustedまたはpayment_or_contract_blockedの間はProvider送信を行わず、試行回数を消費しない。10分の同意期限内に入金照合と翌月更新が完了すれば同じIDを続行する。期限を越えた古い依頼は復旧後も自動再送せず、新しい明示依頼が必要。入金だけで同月の使用額を消さない。送信済み・結果不明を自動的にqueuedへ戻さない。画面終了中の公開実account受入と合成並列試験を分けてdocs/evidence/sky-background-plan-gates.jsonへ記録する。本番課金なし。


## 未統合Tool/runtimeの接続境界

Homeから追加した担当はowner別の保存版をEveへ渡す。Agentのinstructionsは非信頼の役割設定であり、Tool権限・外部送信・支払同意は既存Broker/workflowが強制する。成果持出しは読み取り専用で、有料実行利用権を復旧の前提にしない。本人用Planner/Zoom/Linux Labはloopback・開発環境・明示設定の境界を維持し、公開環境で有効化しない。契約・入出力・状態・保存・失敗復旧・承認・合格条件は[統合runtime](rockstaros-complete-design.md#unmerged-runtime-integration)に従う。実Zoom、任意API/MCP、実Linux provider、本番請求は個別受入が必要。


<a id="pro-original-archive-entry"></a>
## Pro原本archiveへの手動入口

既存Pro原本archiveの利用導線。目的・入力/出力・状態・保存・失敗/復旧・別同意・責任・合格条件・未決定の決め方は[OS詳細](rockstaros-complete-design.md#pro-original-archive-entry)を共通契約とする。通常の固定linkだけであり、新Tool/API/権限は追加しない。元browser→local file exportと、sign in後の手動再選択→本人account確認→別同意→既存暗号化archive全bytes/SHA読戻しを分ける。local表示/fixtureは実account保存・配備・native移行を意味しない。[証拠](evidence/development-execution/pro-archive-entry-main-adoption.json)。


<a id="pixel-cache-only-main-port"></a>
## Pixel cache-only準備/更新fence

既存ローカルruntimeの保守処理で、新catalog Tool・Broker権限を追加しない。目的、責任、入出力、状態/保存、失敗/復旧、明示承認、合格条件と未決定gateは[OS詳細](rockstaros-complete-design.md#pixel-cache-only-main-port)を共通契約とする。原tupleのdurable台帳、同ID読戻し、unknown無再送と固定payload更新fenceを保持し、cache準備を推論や取得へ昇格させない。host/CI/package/physicalを別々に受け入れる。[証拠](evidence/development-execution/pixel-cache-main-adoption.json)。

### Wallet process強制終了のhost fixture

既存legacy accountingの試験だけを拡張。目的/入力出力/責任/状態/保存/失敗復旧/承認/合格条件/未決定は[共通契約](sky-billing.md#wallet-process-recovery-fixture)を参照。新Tool/API/権限/料金はなく、default ToC holdを維持する。actual POSIX child SIGKILLをlocal SQLiteで検証してもCloudflare/停電/実資金/wholeWalletの受入にはしない。

<a id="billing-recurring-quote-binding"></a>

## 新規見積の既存recurring契約への固定（2026-10-27・限定候補）

- 目的・利用体験: 承認した見積が別契約へ移らないよう、serverが返すowner-scoped見積データに、現在の契約ID・account・同意版、または契約なしを固定する。差替後は元見積の再利用を拒否し、別requestの新規見積・承認へ戻る。
- 責任: ROCKの既存RemoteAiTextStoreがowner別の現在契約を読む。OWNERが既存の見積承認を行う。Stripe/Providerへの新APIや外部契約は追加しない。
- 入出力: 既存quote/親job/上限/保存同意を入力し、既存quote_jsonにserver由来のsky.recurring-quote-binding/1（none/recurring）を保存する。approval/2 digestへ同じbindingを含め、価格quoteDigest・単価・最大額を変えない。callerのbindingは捨てる。
- 状態: createのINSERT SELECT、reserve pool作成と状態更新、dispatch、最終send-claimの各commitで同じ保存条件と現在DBを照合する。存在・不在の読取後競合は新規rowなしで拒否する。
- 保存: 既存の見積不変trigger、owner/request一意、保存済approvalを再利用する。同request再送で契約を付け替えたり再価格計算しない。schema/migration/Walletは不変。
- 失敗: reserve前の不一致はpool/holdなし。予約後・送信直前の差替/削除/同意版変更は新送信を拒否し、既存reserved/unknown holdを保守的に維持する。
- 復旧: 新requestの別承認は元の共有親予算の残額内だけで可能。送信済の真正な遅延利用量は既存claimに対し一度だけ精算し、停止した親を再開しない。自動解放・再送はしない。
- 承認: 同じID/account/consentの契約更新・payment_revision変更は既存契約として扱う。別契約への承認転用を防ぎ、現在のaccess/status/rate/owner/parent/cap/DB clock/required権限検査も維持する。
- 合格条件: 固定3sourceの独立74試験と追加3群、旧main5反例を確認。SQLite別接続と実local Miniflare D1の合成範囲。統合候補の全verifyと同SHA CIは別gate。
- 未決定の決め方: 真に旧形式でfieldがない見積は従来のunbound互換を保持し、null/不正objectを旧扱いしない。旧見積移行・再同意はOWNER/中央設計で別決定する。単調epoch/ABA履歴は追加せず、同じ保存3fieldへの復元は同じ表現上の文脈とする。
- 受入範囲: BILL-02全体、共通16USD契約・account-month/issuer epoch、production D1・実請求・公開は未受入。既存10000/14000 sandbox額、888c、外部実費を混同しない。

統合・検収段階は[billing-eve-os-game-main-adoption.json](evidence/development-execution/billing-eve-os-game-main-adoption.json)を参照。

<a id="eve-text-handoff"></a>

## 見積条件から予算0の準備仕事へ（2026-10-27・限定候補）

- 目的・利用体験: 保存した2/3/4資料の見積結果で別の準備同意と明示上限を確認し、「この条件で準備仕事を作成」へ進む。新仕事は予算0のcompose-checkだけで、原文は元の仕事へ保持する。
- 責任: ROCKはclientの準備意図とfresh同owner GETを検査し、既存認証API/workflow/storeを再利用する。ownerScopeは意図tokenで、本人認証は既存serverだけが行う。EXTERNALへの有料実行は追加しない。
- 入出力: eve.text-handoff/1へownerScope、元job/revision、順序付き資料hash/promptDigest、model/currency/rate/card/期限/最大額、明示比較上限と2同意を正規化しSHA256で固定する。原稿本文をdescriptorへ複写しない。
- 状態: 既存createはplan/source=null、別saveMaterial同意後の既存runが参照descriptorを保存しreviewへ進む。実行許可・予約・生成の完了は表さない。
- 保存: 新jobの既存owner別保存・revision/fingerprint CAS・GET復元を使う。未保存descriptorは当該page memoryのみで、tabを閉じる前の永続復旧は保証しない。元仕事は更新しない。
- 失敗: 新規write前の本人/元job/版/資料/条件/期限不一致を拒否する。失効見積は表示と準備操作から除く。変更後の古いcallback、連打、同意撤回を無効化する。
- 復旧: write試行済で結果不明なら同job/commandとpayloadを保持する。子GET404と元GET404は書込拒否の証拠にせず、次の同ID GETで照合する。期限後も既存保存の照合はGETだけで可能、新しい失効writeは拒否する。
- 承認: 準備同意と既存保存同意を分ける。比較capは予算grantではなく、preparationOnly=true/executionAuthorized=false/Provider未送信を固定する。
- 合格条件: final6の独立最終9検査、R1 unknown404反例、同意切替後の自然失効3反例、既存UI/client回帰を通す。Rootのlocal画面照合と、認証済実HTTP保存を別に記録する。
- 未決定の決め方: fresh GETからwriteまでの間隔はcross-job atomic authorityではない。将来の有料処理は新たなserver source/service/rate検証、見積承認、原子的予約/最終claim、usage照合の設計と別受入を必要とする。
- 受入範囲: client/合成UI/既存予算0 workflowだけ。EVE-02全体、意味的生成、実Provider、料金予約、本番本人保存、実機、公開の合格へ転用しない。

統合・検収段階は[billing-eve-os-game-main-adoption.json](evidence/development-execution/billing-eve-os-game-main-adoption.json)を参照。

<a id="pixel-input-binding-recovery"></a>

## Linux managerの最初の保存と入力の結び付け（2026-10-27・限定候補）

- 目的・利用体験: worker呼出境界でmanager processが終了しても、同ID/同じ元入力の照合に必要なhashを最初の保存から保持する。再開は停止・保存結果の照合で、推論を再送しない。
- 責任: ROCKのhost managerが既存stateと停止検査を管理する。EXTERNAL kernel/Pixel lifecycle、OWNER導入/端末操作、JOINT実機受入は別の既存責任を保つ。
- 入出力: 既存requestId/agentId/元入力bytes/model識別を入力し、既存run.inputSha256をrunAgentの最初のpersist前に設定する。dispatch後の同じ代入だけを除く。
- 状態: active rowの永続化後にguest-home/workerへ進む。途中終了後のreopenは既存の中断仕事cancelとstop確認を使い、同IDは同じ保存rowへ照合する。
- 保存: state.jsonの既存書込経路を使い、schema/API/export/agent/model/cacheを変えない。空白・改行を含む元入力bytesをhash化する。
- 失敗: 同IDの異なる入力、失効した実行許可、停止未確認での新依頼は既存拒否を維持する。
- 復旧: 旧rowにhashがなければ欠落を保持し、正規化済inputから推測・補完しない。既存保存成果とexport bytesを維持する。
- 承認: 既存admission/権限guardはそのまま適用し、新権限・自動実行・新推論の許可を作らない。
- 合格条件: 合成adapterの初回worker境界で自分のNode子processだけをSIGKILLし終了を待ち、同storeをreopenする7試験。既存lifecycle/cache回帰も確認し、同候補Linux CIへつなぐ。
- 未決定の決め方: これはhost process死の窓の修正。停電耐久性、Pixel背景実行、P02、品質、全OSは各同一artifactの既存gateで判断する。
- 受入範囲: worker/model/実機を起動しないhost fixture。既存実機証拠や単体APKを今回の物理受入として合算しない。

統合・検収段階は[billing-eve-os-game-main-adoption.json](evidence/development-execution/billing-eve-os-game-main-adoption.json)を参照。

<a id="game-intake-path-tree"></a>

## Game file-setのファイル／親ディレクトリ衝突拒否（2026-10-27・限定候補）

- 目的・利用体験: digestと権利条件が一致する持込manifestでも、同じpathがファイルと他ファイルの親を兼ねる不正なtreeを静的診断で拒否する。
- 責任: ROCKの既存純粋intakeが構造検査を行う。callerの本人・registry権利・実bytesの供給責任と、実engine/OS isolationの受入は既存境界を保つ。
- 入出力: 既存128asset/240文字上限のfile-set pathを小文字化した集合へ取り、slashごとの祖先が完全なfile pathとして存在すれば既存invalid_manifest/file_directory_collisionを返す。
- 状態: duplicate検査の直後に判定し、不正treeをlaunch_candidateやadapter候補へ昇格させない。順序・大文字小文字・深い祖先で同じ結果にする。
- 保存: 副作用のない診断だけ。manifest・source bytes・save形式・入力objectを変更せず、解凍・実行・保存はしない。
- 失敗: 直接/深い/大小文字違い/辞書順に別名が挟まる衝突を拒否し、checksはunverified、measurementsはnull、adapterCandidateはnullのままにする。
- 復旧: 作者が衝突するpathを修正し、既存package index/digest/権利bindingで再診断する。入力を自動改名しない。
- 承認: 診断のlaunch_candidateは実行権限・資金・ポイント記帳権限を付与しない。既存owner、capability、resource契約は不変。
- 合格条件: 衝突7配列、共有directory/単なる文字prefix等の正常6配列と入力非変更を検査。旧mainのlaunch_candidate反例を独立再現し、既存作者fixture/sandbox/WorkJob/Workbench回帰を通す。
- 未決定の決め方: Unicode/任意archive/外部engine拡張はこのportable namespace以外の新設計として決める。実作者の導入時間/成功率/復旧時間は対象を確定して別計測する。
- 受入範囲: RQ14/GM01/AI06の静的構造検査だけ。GAME-01全体/full SDK、実game isolation、認証済保存、Wallet/実交換、実機、公開は未受入。

統合・検収段階は[billing-eve-os-game-main-adoption.json](evidence/development-execution/billing-eve-os-game-main-adoption.json)を参照。

<a id="pro-archive-unknown-recovery"></a>

## Pro原本archiveの結果不明と同ID復旧（2026-10-27・限定候補）

- 目的・利用体験: 原本の保存結果が不明な間、新しいfile選択で読戻し先を失わない。先に「Read back same archive」で同じ保存IDを照合し、その後の明示選択・同意へ進む。
- 責任: ROCK/09とWeb05が既存clientの意図と私有表示を保護し、既存serverだけが本人・owner・Origin・暗号保存・revision CASを決める。統合は10/G04。OWNERが原本と保存先を確認し、別の保存同意を行う。
- 入出力: 既存Pro export、ownerScope/binding、operationIdからのtarget、receipt/revisionを再利用する。新しい認証情報・保存schema・upload経路は作らない。
- 状態: written+busyまたはneedsReadback中はfile inputと同期live guardの双方で置換を止め、queue済callbackも拒否する。確定GETでunknownを解決した後は既存のfile選択へ戻る。
- 保存: 既存Eve暗号履歴とowner別archive ID、最大256KiB/既存分割CASを使う。元file/ブラウザnotesは保持する。今回のunknown情報はcurrent-page memoryだけで、新しい永続outboxは追加しない。
- 失敗: 認証確認中のcancelでも書込試行済/未照合ならowner/context/targetを維持する。同時にfile/verifiedと選択inputを消し、既存identity gateで私有内容を隠す。
- 復旧: focus/visibilityで同じownerを再確認し、元のtargetだけをGETする。GET失敗は置換lockを維持し、別ownerへ切り替わった時は既存のprivate state消去を維持する。cancel反復・遅れた旧応答でも二つ目のarchiveを作らない。
- 承認: 読戻しは自動POSTや保存同意ではない。部分保存からの継続には既存の現在revisionと新しい明示同意が必要。file選択・account確認・保管・仕事化・native導入を別状態に保つ。
- 合格条件: 固定Pro2の独立component/実合成handler31、既存local取込7、独自のFile未読込・cancel反復/offline2検査、旧base4反例を照合。Root別source/31試験を保持し、これらの件数は重複加算しない。
- 未決定の決め方: tab/process終了を越えるunknown保存、実本人auth/production D1/browserとnative Pro移行は別設計・同artifact受入で決める。原本の自動転送や新ownerへの再結合は推測しない。
- 受入範囲: 合成eventと既存codec/暗号化file-backed SQLiteだけ。wholePRO01、実アカウント保存・本番公開・実機・実収益・Providerを受入へ昇格させない。

統合・検収は[evidence](evidence/development-execution/pro-recovery-eve-drain-main-adoption.json)を参照。


## Noahの本人用リセール実行とCLI

目的は3分野の候補選定・採算・予算・在庫・原稿・収支を同じWorkの状態として管理すること。Webは本人用localhost、CLIは本人専用SQLiteで既存serviceを呼ぶ。ROCKは状態遷移/CAS予約/照合、EXTERNALは注文/出品の正本、OWNERはAPI利用権/予算/具体条件の確定、JOINTは実provider受入を担当する。

入力は検索条件・商品・採算・action・review済み条件hash。出力は候補、予約、在庫、明細と実行結果。保存先間の自動同期はなく、同じ予算の重複利用を許可しない。未送信/送信中/結果不明/確定を分け、結果不明では予約を保持して照合し、再発注しない。停止は保存し、再開には同じ本人と版を確認する。

CLIの確認書はowner/provider/資格情報fingerprint/条件/Work revision/5分の期限へ固定し、改ざん・再送・別本人・条件変更を拒否する。terminal監査は信頼された内部経路だけで記録し、一般Work APIからは宣言できない。合格条件は予算/本人/CAS/確認書/中断復元のfixtureと同版テスト。API未接続・初期予算0・実売買未受入を保持し、予算/市場/接続/実条件が決まってから別途受入する。

[全契約と保存・復旧](services/noah-select-resale.md)、[CLI](../toolkits/noah-resale-agent/README.md)、[試験](../tests/noah-resale-cli.test.mjs)。
