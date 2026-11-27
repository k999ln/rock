# EveとNoahの事業バックエンド仕様

2026年11月28日。実装の基点は `main` の `7337b0031b`、端末提供者の還元設計はPR #124。サーバーが管理するのは、①作者が用意したAgentの版、②依頼者が許可した仕事と成果、③その仕事を根拠に誰がいくら受け取るか、の三つである。それぞれの確定に必要な証拠が異なる。[事業設計](shared-compute-business.md)・[参加型計算の仕様](../services/noah-shared-compute.md)

関連資料　[事業ER図](business-er.md)・[フロントエンド仕様](business-frontend-spec.md)

## 1. Eveで仕事を作り、使える版を決める

| 操作 | 現在の処理と記録 |
| --- | --- |
| 組み合わせを検討する | `GET /api/eve/combinations` は既知の組み合わせを返す。`POST` の `check` と `score` は定義の検査と採点を行う。結果はその場で返り、保存、掲載、実際の売上計上は個別の手続きとなる。[組み合わせAPI](../../app/api/eve/combinations/route.ts) |
| 作者の原本を保存する | `GET / POST /api/noah/agents` で本人の登録を一覧・作成する。D1の `noah_agent_uploads` に先に登録を予約し、ソースがあればR2に保存し、版とハッシュで照合する。途中で止まった場合、所有者と同じ登録IDを確認して再開できる。[登録処理](../../lib/noah-agent-api.ts) |
| 掲載版を扱う | `/api/noah/review` が審査、`GET /api/noah/releases` が掲載版の照会を担当する。作者による保存と審査者による掲載決定を分ける。既存の掲載版を保持し、新規Agent・重要な改版にEveでの作成経緯・権限・試験の照合を求める全面移行は追加設計である。[審査API](../../app/api/noah/review/route.ts)・[掲載版API](../../app/api/noah/releases/route.ts)・[移行条件](../services/eve-noah-agent-fund.md) |

計算端末へ送れるのは、配布済みの固定処理に対応し、依頼者と提供者の双方が許可した入力だけである。登録した任意のAgentを参加端末で動かす機能とは区別する。

## 2. Noahで受け付け、参加端末へ配り、成果を返す

1. **契約と利用枠。** `/api/noah/shared-compute/plan` で本人が条件を確認し、`checkout` で月額契約を申し込む。署名を検証する `POST /api/noah/shared-compute/plan/webhook` と決済側の記録を照合する。D1の `noah_compute_subscriptions` には申込、契約者、契約版、税込金額・通貨、月の件数、支払参照と期間を保存する。状態は `pending / active / ending / inactive`。支払済み期間中の利用と次回更新停止を区別し、重複通知・順序逆転は決済側の現在状態で照合する。指定アカウント・期限・上限を持つ試行にも対応する。[契約API](../../lib/noah-shared-compute-plan-api.ts)・[契約表](../../drizzle/0063_noah_compute_subscriptions.sql)
2. **提供者の登録と依頼者の受付。** `POST /api/noah/shared-compute` の `enroll / revoke` は提供端末の登録・停止、`submit / submitChain / cancel` は本人の固定分類・Eve工程の依頼・取消を扱う。ブラウザーからの変更では同一Origin、本人のアカウント、owner scopeを照合する。実行・接続には対応する委任と同意版が必要で、委任の停止は `noah_compute_delegation_fences` で旧版に効かせる。提供者の月額契約は不要。端末資格情報は発行時に一度渡し、`noah_compute_devices` にはハッシュを保存する。[受付API](../../lib/noah-shared-compute-api.ts)・[依頼・端末の表](../../drizzle/0062_noah_shared_compute.sql)
3. **配分と期限管理。** 参加プログラムは同じAPIの `claim / heartbeat / release / complete` を端末ID・資格情報で呼ぶ。サーバーは有効な端末・同意・実行権の範囲を確認する。依頼の正本は `noah_compute_jobs` の1行で、状態は `queued → leased → completed`、終了には `cancelled / expired` もある。固定された無副作用の仕事は返却・失効後、期限と試行上限内で再配分できる。期限切れの古い割当から成果を採用しない。[配分・再試行処理](../../lib/noah-shared-compute-store.ts)
4. **検収・受取。** 固定分類で参加端末へ渡すのは例文IDまたは辞書に沿った4個の数値。Eveの工程では本人が送信に同意した公開原稿を `noah_compute_chain_payloads` に期限付きで保存する。サーバーは固定版で結果を再計算し、一致した結果に一意の `receipt_id` を付ける。本人は `GET /api/noah/shared-compute?requestId=…` で照会できる。Eveの原稿は完了・取消・失効時に消去し、検収済みの成果は本人に返す。[工程データの表](../../drizzle/0064_noah_eve_participant.sql)・[成果の検収](../../lib/noah-shared-compute-store.ts)

参加型計算APIは、認証のないアカウント操作に401、別Originからの操作に403、ブラウザーが指定した所有者と現在のアカウントの不一致に409を返す。不正なJSONは400、JSON以外の投稿は415、状態取得に失敗した場合は503。通信が途切れた依頼は保存済みの依頼番号で状態を照会する。

共通設計のWork／Job／Receiptは事業全体で「依頼・実行・受領」を指す。現在の参加型計算は専用の依頼行と `receipt_id` を使う。共通WorkのID、参加型計算の完了番号、顧客からの入金番号にはそれぞれ別の意味がある。将来これらを横断表示するときは、所有者・出所・版を含む対応記録が必要となる。

## 3. 検収した成果を提供者の作業料にする（追加設計）

支払者は運営、受取人は採用された計算を提供した本人。割当前に運営が支払原資を確保し、Brokerが同意、Walletが予算を確認する。条件に同意した新規割当ごとに単価・通貨・検収単位・期限を固定する。Noahの固定分類は1件、現在のEveの一連の工程もまとめて1件を検収単位とする。月の利用件数、受取人の作業料、運営の計算原価を別々に記録する。[還元条件](../structure/05-business.md#端末提供者への還元)

- **予約から確定まで。** 検収番号と提供者を照合し、同じ論理工程へ一度だけ、採用単位数×引受時の単価を確定する。既存の `noah_teikibin_contributions` の `kind=compute` に一意の参照を渡す接続を追加する。支払義務は採用時に成立し、余剰不足でも運営が負う。実単価・支払原資・締日を確定してから稼働する。
- **中断からの回復。** 検収済みで寄与記録前に止まった場合は、元の検収番号で照会して未記録分だけを反映する。同じ番号で受取人・金額が異なるときは保留する。取消・期限切れ・不合格の未使用予約は解放し、締めた月の訂正は元記録を参照して以後の月に記録する。
- **Gridとの接続。** 将来、適合する工程だけをSky Compute Gridのorder／lease／lotへ対応付ける。一括leaseなら全lotの独立検証後、各lotを元の仕事に照合する。現行の `sky_test_credits` は模擬予約で、現金台帳の入金・作業料への転記は行わない。[Grid仕様](../sky-compute-grid.md)

## 4. 作者の売上、投資の試算、定期便

**作者の収入。** 新しいAgentや工程を作った時点では制作物と試験結果が残る。作者報酬を計上するには、契約で定めた作者・対象版・販売案件と外部入金、返金、作者分を照合する。会社運営Agentに定めた作者分と、参加端末への作業料は異なる取引で、同一人が双方を担う場合も根拠をそれぞれ持つ。[作者・利用者への分配](eve-distribution-and-rewards.md)

収益型の「マイAgent」では `POST /api/noah/revenue/work` と `POST /api/noah/revenue/receipts` が仕事と提供元の証憑を扱い、`work_jobs.payload.noahRevenue` 内で対象版・運用者・作者を結び付ける。異なる作者の取り分は署名済み入金と最終費用の正の差額の20%を円未満切り捨てで算定する。会社運用Agentの定期便開始後に定めた作者分は返金後売上の20%で、各仕事に適用する契約を固定して一度だけ計上する。[収益明細と既存契約](../services/eve-si.md#マイagentで開く仕事の収益明細)

**Agentへの投資は `PAPER / NO_DEPOSITS`。** 現行の `GET / POST /api/automation-funds` はログインした本人の候補を組み、`form / join` により `automation_funds` と `automation_fund_memberships` を扱う。この参加記録に金銭・持分の移転は伴わない。無料試算では需要・検収率・処理能力・費用に版と期間を持たせる。売上・費用・入金Receiptが未接続なら未観測と表示し、予測を確定利益に移さない。実資金を扱う将来案では、事業者・契約・資金保管・損失負担を確定し、個々のAgentに帰属する外部入金と費用を通貨別に突合する必要がある。[候補API](../../app/api/automation-funds/route.ts)・[実績集計の現状](../../lib/automation-fund-store.ts)・[投資の段階別条件](../services/eve-noah-agent-fund.md)

**定期便は会社が運営するAgentの月次余剰から出す。** `/api/noah/teikibin` は本人の受取状態と運営審査者の操作を分ける。`noah_teikibin_entries` に照合済み入金・返金・費用・作者分を記録し、`people` に相当する受取人表と寄与表を使って月次計算する。端末の作業料を寄与として控除した場合は直接費に重ねない。締めは `noah_teikibin_months` の `closing → closed` と入力のダイジェストで再開でき、本人別の `noah_teikibin_lines` に現金作業料と等分額を記録する。現金は運営による外部振込の控え、物はDockの割当番号で状態を更新する。投資額は基礎配給の割当条件に含めない。既定の `NOAH_TEIKIBIN` は閉じており、実配送・実払いには別の記録を要する。[月締め・払出しAPI](../../lib/noah-teikibin-api.ts)・[定期便の5表](../../drizzle/0055_noah_teikibin.sql)・[月次仕様](spec-124-teikibin-ledger.md)

## 5. 通し試験の合格条件

| 試験 | 期待する記録 |
| --- | --- |
| 依頼者AのEve工程を提供者Bに配り、結果受信後に応答が途切れる | 同じ依頼IDを照会して完了と同じ検収番号を返す。Aの月次利用枠1件。追加する還元経路ではBの採用1単位、寄与1件。 |
| 参加端末が停止し別の端末へ割当し直した後で、両方から結果が届く | 有効な割当で検収した成果のみ採用。採用先以外の作業料0件。第三者の成果取得0件。 |
| 実行は合格したが外部売上が未確認の月 | 対象の作業料は事前の運営予算で扱う。実行完了に由来する外部売上の自動計上0件。投資の実入金・確定配当0件。 |
| 締めが中断し、同じ入金番号・寄与番号・振込番号で再開する | 同一入金・寄与・払出記録の二重計上0件。締めの入力と受取人別合計が元の確定額と一致する。 |

API・台帳のローカル試験、Androidエミュレーターでの成果受取、実機の隔離・負荷・停止、一般向けの有料稼働、作業料の原資から振込までの突合は、それぞれの試験結果を記録する。現段階の実装には、参加型計算の検収から現金寄与を自動記帳する接続と、投資の実資金を扱う運用は含まれない。
