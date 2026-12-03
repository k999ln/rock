# Eve・NoahのER図

2026年11月28日。概念ER図は開発・受注・還元が参照する業務データ、後半の図はmain `1bf5d961bf` の既存表に基づく。個人拠出、期限付き給付の名簿・準備金、複数月の箱への充当はPR #124の追加設計。二本線は1件、丸と縦線は0〜1件、丸と三つまたの組み合わせは0件以上、縦線と三つまたの組み合わせは1件以上。SQLの図で `PK` は主キー、`FK` は外部キー、`UK` は一意キーを表す。[フロントエンド仕様](business-frontend-spec.md)・[バックエンド仕様](business-backend-spec.md)

## 事業全体の概念ER図

![事業全体のエンティティと関係。各線の両端に多重度を表示](../assets/noah-business-er.png)

<details>
<summary>概念ER図の関係とMermaidソース</summary>

実線は業務上の関係を表す。参加型計算・収益を生む仕事・定期便の既存記録に、追加設計の作業料予約と紙上の出資候補を重ねた。図の「仕事」は、Agentを指定した各サービスの依頼をまとめて読むための概念。一つの依頼が参照する構成版は一つで、内部に複数の工程とその処理版を含められる。サービスをまたぐ照合にはIDの対応記録を使う。

```mermaid
erDiagram
    direction TB
    PERSON["利用者・事業者"]
    RELEASE["Agentの版"]
    WORK["仕事の依頼"]
    UNIT["参加端末の検収単位"]
    ACCEPT["採用した成果の検収記録"]
    PAYMENT["外部入金・返金の記録"]
    BUDGET["計算用の支払予算"]
    FEE["端末提供者の作業料"]
    AUTHOR["作者報酬"]
    CLOSE["定期便の月締め"]
    BENEFIT["利用者別の等分額"]
    PAPER["Agent別の出資試算（PAPER）"]

    PERSON ||--o{ RELEASE : "作者として登録"
    RELEASE ||--o{ WORK : "対象版を固定"
    PERSON ||--o{ WORK : "仕事を依頼"
    WORK ||--o{ UNIT : "許可した計算を割当"
    UNIT ||--o| ACCEPT : "独立検収"
    PERSON ||--o{ ACCEPT : "端末を提供"
    ACCEPT ||--o| FEE : "採用分"
    BUDGET ||--o{ FEE : "原資を予約"

    WORK }o--o{ PAYMENT : "案件別に突合"
    PAYMENT }o--o{ BUDGET : "月額入金を充当"
    RELEASE ||--o{ AUTHOR : "版と作者契約で帰属"
    PAYMENT }o--o{ AUTHOR : "対象売上・返金を突合"
    PAYMENT }o--o| CLOSE : "月ごとに集計"
    FEE }o--o| CLOSE : "作業料を控除"
    AUTHOR }o--o| CLOSE : "作者分を控除"
    CLOSE ||--o{ BENEFIT : "余剰を等分"
    PERSON ||--o{ BENEFIT : "受取対象者"

    PERSON ||--o{ PAPER : "仮の配分を試算"
    RELEASE ||--o{ PAPER : "対象の版を固定"
```

</details>

計算の採用は作業料の根拠、顧客からの入金は売上の根拠になる。計算用予算には、照合済み月額の割当分のほか、運営があらかじめ用意した資金を使える。定期便は対象事業の実入金から費用・作業料・作者分・予備を控除して月締めし、配分対象の余剰から算定する。出資試算は仮の配分を比較する記録で、入金・作業料・基礎配給を発生させない。

## 公開原稿を頼んだ1件を追う

Eveで「公開原稿から出典を整理し、無料記事の下書きを作る」仕事を定義する。Noahで依頼者が原稿と実行先を確認し、別の利用者の参加端末が固定された工程を実行する。依頼者が受け取る成果は、出典一覧と下書きを合わせた一式。現行の一括実行では、工程が二つあっても検収単位は1件になる。[参加型計算の対応工程](../services/noah-shared-compute.md)

```mermaid
erDiagram
    direction TB
    SPEC["固定したAgent構成"]
    SPACE["依頼者の専用作業領域"]
    JOB["仕事の依頼"]
    UNIT["検収単位"]
    CONSENT["端末提供の同意"]
    ATTEMPT["実行の試行"]
    ACCEPT["独立検収で採用した成果"]
    DELIVERY["依頼者へ引き渡す成果一式"]
    FEE["提供者の作業料"]
    SPEC ||--o{ JOB : "受付時に版を固定"
    SPACE ||--o{ JOB : "依頼と成果を管理"
    JOB ||--o{ UNIT : "受付で検収範囲を決める"
    UNIT ||--o{ ATTEMPT : "同じ単位で試行"
    CONSENT |o--o{ ATTEMPT : "別の利用者の端末で必須"
    ATTEMPT ||--o| ACCEPT : "結果を独立に照合"
    UNIT ||--o| ACCEPT : "同じ単位で最大1件"
    JOB ||--o| DELIVERY : "依頼単位で引渡し"
    ACCEPT }|--o| DELIVERY : "必要な成果がそろう"
    ACCEPT ||--o| FEE : "還元対象の採用分"
```

| 業務データ | 記録と照合 |
| --- | --- |
| 固定したAgent構成 | 仕事の目的、入力の条件、順序付きの手順と各Agent・道具の版、必要な権限、期待成果、合格条件をひとまとまりにする。公開原稿の例では、許可された本文の加工と依頼者への返却が権限の範囲。モデルを使う場合は一つの処理として版を固定する。新しい版は次の依頼に適用する。 |
| 専用作業領域と依頼 | 運営がアカウントごとに隔離・管理する本人専用クラウドの論理領域。専用eSIMを使うパッケージは回線と利用権を照合してこの領域を開く。依頼IDに、固定した構成・入力、許可した実行先、期限・上限、成果の閲覧者を結ぶ。Agentの主計算は本人の対応端末または双方が同意した第三者の対応端末へ割り当てる。専用クラウドは受付・配分・停止・独立検収・記録を担当する。[計算配置](../compute-placement.md)・[専用回線の条件](../structure/03-esim.md) |
| 提供同意と試行 | 別の利用者の端末に割り当てる試行には、所有者がその端末・処理に与えた有効な同意が1件必要。対応端末に空きがなければ、依頼は待機し、期限を過ぎれば失効する。受付済みのデータ送信許可、端末・実行可能な処理と版、提供の有効期間、電源・通信・温度などの条件を実行前に照合する。試行には有効期限付きの割当、実際の実行先、入力・処理版を対応付ける。停止・中断後は、依頼者が同じ依頼IDで状態を照会し、再割当可能な単位だけを新しい試行に渡す。 |
| 採用、引渡し、作業料 | 固定例ではクラウドが同じ入力・版・工程順で結果を再計算し、一致した有効な割当に検収番号を付けて、依頼者が成果を開ける状態にする。成果の再表示では実行・計上を増やさない。追加設計の還元は、提供条件に合意した端末の採用分を、Job内の検収単位の識別子を再割当後も引き継ぎ、採用した試行の提供者と約定単価を一度だけ記録する。月額利用枠は成果一式がそろった依頼単位で1回。Grid接続案で同一依頼に複数の採用単位があれば、各単位に受け取り手と作業料が付く。[作業料の条件](../structure/05-business.md#端末提供者への還元) |

この図は**業務上の対応**を示す。現行の参加型計算は、依頼者・端末の同意版、固定処理、試行回数・現在の割当、完了時の検収番号を後述の既存表に保持する。画面を閉じた利用者は同じ仕事の成果を開き直せる。固定例の途中工程ごとの復帰点、全試行の永続履歴、検収単位ごとの作業料転記は追加のデータ設計になる。同じ論理単位に複数の試行があっても、期限切れの割当・取消後の応答は採用せず、採用済み検収番号での精算再開は一度だけ計上する。[現在の割当・検収処理](../../lib/noah-shared-compute-store.ts)

## 追加と接続と仕事を結ぶ記録

「追加」は利用者が保存したAgent定義、「接続」は宛先の利用可否と権限、「依頼」は実際に送る入力と実行状態を表す。図は異なる実行経路を横断して読むための概念ER図。下表に各経路が現在使う保存先を示す。

```mermaid
erDiagram
    direction TB
    USER["依頼者"]
    AGENT["Agentの版"]
    SAVED["本人が保存した定義"]
    LINK["本人の接続記録"]
    WORK["仕事の依頼"]
    PLACE["許可した実行先"]
    RESULT["仕事の結果"]

    USER ||--o{ SAVED : "用途ごとに版を選ぶ"
    AGENT ||--o{ SAVED : "選んだ版と宛先を本人別に保存"
    USER ||--o{ LINK : "自分の接続を管理・解除"
    AGENT ||--o{ LINK : "版と疎通を確認"
    USER ||--o{ WORK : "入力を確認して依頼"
    AGENT ||--o{ WORK : "版を指定"
    LINK o|--o{ WORK : "接続を経る依頼"
    WORK }o--|| PLACE : "宛先または実行先種別を固定"
    WORK ||--o| RESULT : "結果を本人に返す"
```

「一人ひとりのAgent」は、本人が選んだ版と、その人が許可した仕事の関係で表す。一人が用途ごとに複数の版を使え、同じ掲載版を複数の人が使える。たとえばAとBが同じ版を選んでも、依頼はそれぞれの本人に属し、結果はその依頼をたどって受け取る。接続を使う経路では、Aによる解除はAの接続記録に適用する。

| 経路 | 現在の保存先と照合 |
| --- | --- |
| 法人研修の追加と提供元への依頼 | `noah_agent_uploads` に本人の固定定義を保存する。本人用詳細から研修projectの提供元APIに依頼し、`work_jobs` に仕事と結果を記録する。定義を保存しただけでは仕事は始まらない。[定義の表](../../drizzle/0033_noah_agent_uploads.sql)・[本人用詳細](../../components/noah-agent-detail.tsx) |
| 公開MCPの接続と依頼 | `noah_connections` に本人・版・送信先・道具定義のハッシュ・解除状態を保存。`noah_asks.connection_id` が接続を指し、`work_id` でWorkと照合する。同じ接続に複数の依頼があり得る。[接続の表](../../drizzle/0047_noah_connections.sql)・[依頼の表](../../drizzle/0048_noah_asks.sql) |
| 本人MacとNoah管理クラウド | Macは `noah_runner_devices` と `noah_runner_commands` で端末・命令・結果を照合。管理クラウドの対応Agentは専用実行器の接続状態と依頼状態を分け、検証した成果を本人の `work_jobs` に返す。[本人端末](../services/noah-standalone-launch.md)・[管理クラウド](../services/noah-cloud-agents.md) |
| 参加端末 | `noah_compute_jobs` が依頼・割当・検収番号を持ち、端末の提供登録・依頼者の利用契約は別の表に置く。割当先は期限内に変わり得る。検収時は有効な試行だけを当該依頼に結ぶ。[参加端末の表](../../drizzle/0062_noah_shared_compute.sql)・[月額契約](../../drizzle/0063_noah_compute_subscriptions.sql) |

一件の結果に複数ファイルを含められる。接続解除後も既存の仕事と費用の根拠は保持条件に従って参照できる。研修定義の保存と参加端末の提供登録は、それぞれ専用の記録を使う。[送信と解除の処理](business-backend-spec.md)

## 原本から用途別成果までの関係（追加設計）

ここでの「資料の原本版」は、Agentそのものの原本と区別する。1つの原本から複数の項目を抽出し、許可された項目を複数の用途に使える。たとえば同じ「集合時刻」から準備表と予定メモを作る場合、原文との対応は共有できるが、各成果の用途・送付先と検収はそれぞれ照合する。

```mermaid
erDiagram
    direction TB
    SOURCE["資料の原本版"]
    FIELD["根拠付きの抽出項目"]
    STEP["Agentの工程版"]
    RUN["工程の試行"]
    MODEL["実行したモデル版"]
    RESULT["用途別成果の版"]
    CHECK["成果の検収記録"]

    SOURCE ||--o{ FIELD : "原文箇所が値を裏付ける"
    STEP ||--o{ RUN : "処理・合格条件を固定"
    MODEL o|--o{ RUN : "自動または本人指定"
    RUN ||--o{ FIELD : "抽出した場合"
    FIELD }o--o{ RESULT : "許可した用途に変換"
    RUN ||--o{ RESULT : "生成した場合"
    RESULT ||--o{ CHECK : "独立判定と理由"
```

試行には選択方法・希望モデル・実行先を記録する。固定の定型処理や候補待ちでは、実行モデル版は空となる。成果と抽出項目の多対多の関係は、その成果に採用した根拠を表す。検収の再試行は記録に残し、既存のJobの採用単位は一度だけ計上する。図は追加設計の概念上の関係であり、物理SQL表・新しい台帳名の指定ではない。[詳細設計](agent-models-and-data.md)

## 個人の利益から月次の給付と定期便まで（追加設計）

この概念ER図は、追加を検討する同意、個人拠出、準備金と受取の対応を示す。既存D1の物理表は後段に示す。

```mermaid
erDiagram
    direction TB
    CONSENT["本人の同意版"]
    ORDER["対象案件"]
    OWNERMONTH["本人別の月次損益"]
    PERSONAL["個人拠出の受領"]
    COMPANY["会社余剰からの配分"]
    CLOSE["共同還元の月締め"]
    RESERVE["給付準備金の増減"]
    TERM["最低給付の期間"]
    ROSTER["期間の名簿"]
    LINE["本人別の月次配分"]
    USE["支払・割当への充当"]
    DEST["振込または箱の割当"]
    CONSENT ||--o{ ORDER : "受注時の条件"
    ORDER }o--o{ OWNERMONTH : "入金と訂正を月に帰属"
    OWNERMONTH ||--o{ PERSONAL : "受領額を照合"
    PERSONAL }o--o| CLOSE : "一度だけ集計"
    COMPANY o|--o| CLOSE : "会社分を照合"
    CLOSE ||--o{ RESERVE : "積立と補填"
    TERM o|--o{ RESERVE : "確約中の取崩"
    TERM ||--|{ ROSTER : "期首に固定"
    CLOSE ||--o{ LINE : "本人と月で一意"
    ROSTER o|--o{ LINE : "期間内の上乗せ"
    LINE ||--o{ USE : "利用可能額から充当"
    DEST ||--|{ USE : "複数月分をまとめる"
```

| 記録 | 一意性と金額のつながり |
| --- | --- |
| 同意と月次損益 | 元の本人・案件・条件版・適用時刻を保持する。対象案件の入金や返金訂正を本人・月に集め、繰越損失、作者分、端末作業料、10％の拠出、本人に残る額をたどれる。個人拠出の受領には現金の参照番号を付ける。 |
| 月締めと準備金 | 会社余剰の75％と実受領した個人拠出を別々に記録。積立・取崩に一意な明細を持ち、準備金の開始残高と終了残高を照合する。給付期には資金予約番号、対象期間、1人あたりの最低額と名簿を保存する。 |
| 本人別の配分と充当 | 本人ID・月で通常等分と補填を照合し、期限内の補填時だけ期首名簿を参照する。個人が拠出した月と等分を受ける月は独立する。振込、箱の割当にはそれぞれ操作番号と結果を持ち、各月の使った額、控除額、繰越残を本人別に保存する。 |

300人の通常月では共同原資660,000円から72,000円を準備し、本人別の月次配分300行に計588,000円が載る。定期便を選ぶ本人の2行から1,960円と1,040円を1箱3,000円（商品1,900円・送料800円・梱包等300円）の割当に充てると、2行目に920円が残る。300人を3か月支える最低給付の準備金900,000円は、こうした本人別の繰越とは別に追跡する。[300人の配分を追う一枚図](../assets/noah-personal-agent-pool-300.pdf)・[計算と受入条件](business-backend-spec.md)・[事業設計](shared-compute-business.md)

料金・受取方法は本人の該当月に適用する条件版と支払元を保存する。旧版の有料600円と、[PR #125](https://github.com/iceiceice999/rock/pull/125)のeSIM月800円は別の案で、同じ月の同じ利用を二重控除しない。最低給付用の準備金と、売主の返金予備にはそれぞれ元の拠出・案件の参照を持たせる。

## eSIMの支払いと生活必需品の箱（追加設計）

回線料を払う方法と、箱に使える本人の残高を照合するための概念図。

```mermaid
erDiagram
    AGREEMENT["本人の回線条件版"]
    FEE["本人・回線の月額債務"]
    PAYMENT["支払いの照合"]
    ALLOC["本人別の月次配分"]
    USE["確定配分の充当"]
    BOX["生活必需品の箱割当"]
    SHIP["発送・配達の記録"]
    AGREEMENT ||--o{ FEE : "適用月・支払元"
    FEE ||--o| PAYMENT : "有効な消込は一度"
    ALLOC ||--o{ USE : "使った額を記録"
    PAYMENT o|--o{ USE : "還元控除で充当"
    BOX o|--|{ USE : "箱割当に複数月を充当"
    BOX ||--o{ SHIP : "追跡番号と状態"
```

回線の支払いは本人・契約・利用月で一意。カード別払いなら照合行に決済参照を残す。還元から払うときだけ配分の充当行も持つ。充当の宛先は回線か箱のいずれか一つ。同じ原資を両方に充てない。本図の範囲外の従量料・現金払出は個別の使途として同じ台帳で照合する。

開始残高0円、月1,960円の配分では還元控除時に3か月分から3,000円を箱へ振り替えて480円が残る。別払い時は2か月分から振り替えて920円。箱の予算到達、割当、実際の発送、配達完了を別々に記録する。[支払方法の比較図](../assets/noah-esim-agent-income-300.pdf)

## Agentの平均利益に使う母数と仕事の帰属（追加設計）

対象者300人、黒字所有者120人、対象Agentの延べ体数を独立して数える。所有者は受注した売主を指す。

```mermaid
erDiagram
    COHORT["本人と対象月"]
    UNIT["運用Agentと対象月"]
    JOB["仕事"]
    ENTRY["入金・費用・返金の照合"]
    SLICE["金額の帰属内訳"]
    COHORT ||--o{ UNIT : "所有者・有効期間"
    JOB o|--o{ ENTRY : "取引または共通費"
    ENTRY ||--|{ SLICE : "帰属額を保存"
    UNIT ||--o{ SLICE : "同じ月の損益に集計"
```

運用Agent ID・月の組を一意とし、受注可能だった期間を保存する。仕事を複数体で処理した場合も、照合明細ごとの帰属額合計は元の金額と一致する。共通費は仕事番号なしでも配賦できる。稼働できたが無受注だった体、費用だけ生じた体、証憑待ちの体を識別する。月次の本人利益とAgentの純損益、10％拠出後の本人分には、それぞれ計算根拠と対象期間を付ける。[集計の仕様](business-backend-spec.md#agentの利益を実績で測る)

## Agentの原本・掲載版・作者収益

掲載版と審査結果の間はアプリケーションが `package_key` で照合する論理参照。作者の原本はD1とR2に保存される。収益型の仕事の証憑配列は既存行のJSONに埋め込まれている。

```mermaid
erDiagram
    noah_agent_uploads {
        TEXT id PK
        TEXT owner_id
        TEXT manifest_sha256
        TEXT source_key "R2のソース参照"
    }
    sky_tool_packages ||..o{ sky_tool_package_reviews : "package_key で照合・SQL外部キーなし"
    sky_tool_packages {
        TEXT package_key PK
        TEXT tool_id
        TEXT version
        TEXT user_id
    }
    sky_tool_package_reviews {
        TEXT id PK
        TEXT package_key
        TEXT reviewer_id
        TEXT decision
    }
    work_jobs {
        TEXT id PK
        TEXT user_id
        TEXT payload "noahRevenue 内の作者・版・証憑"
    }
```

`sky_tool_packages` の `(tool_id, version)` は複合一意。原本、掲載版、参加型計算のJob、収益を記録するWorkの間に共通の外部キーがあるとは仮定しない。会社運用分を月締めする場合の作者分は `noah_teikibin_entries.kind=creator_share` で扱い、Workの収益明細とは契約と根拠を照合する。[原本DDL](../../drizzle/0033_noah_agent_uploads.sql)・[掲載・審査・WorkのDDL](../../drizzle/0021_sites_schema_convergence.sql)・[収益の証憑](../../lib/noah-work-revenue-api.ts)

## 参加型計算と月締め台帳

以下はD1に外部キーがある関係を中心に示した図。依頼者と端末提供者は別アカウントになり得る。計算の受領番号と月締め台帳の寄与記録の間には、現在は外部キーも自動転記もない。

```mermaid
erDiagram
    noah_compute_subscriptions {
        TEXT attempt PK
        TEXT owner_scope
        TEXT status
        INTEGER monthly_jobs
    }
    noah_teikibin_entries {
        TEXT id PK
        TEXT month
        TEXT kind
        INTEGER amount_minor
        TEXT reference
    }
    noah_compute_devices |o--o{ noah_compute_jobs : "引き受ける"
    noah_compute_jobs ||--o| noah_compute_chain_payloads : "組み合わせ実行の入力と成果"
    noah_teikibin_people ||--o{ noah_teikibin_contributions : "検収済みの寄与を記録"
    noah_teikibin_people ||--o{ noah_teikibin_lines : "本人別の月次明細"
    noah_teikibin_months ||--o{ noah_teikibin_lines : "月締めの内訳"
    noah_compute_jobs {
        TEXT id PK
        TEXT owner_scope
        TEXT request_id
        TEXT device_id FK
        TEXT status
        TEXT receipt_id UK
    }
    noah_teikibin_contributions {
        TEXT id PK
        TEXT person_id FK
        TEXT kind
        INTEGER accepted_units
        INTEGER unit_rate_minor
        TEXT reference
    }
```

月額契約は `noah_compute_subscriptions` に保存する。有料の依頼では契約試行IDと依頼者・期間を照合し、限定試験枠には別の判定を使う。案件売上・費用は `noah_teikibin_entries`。締め処理が対象月の入金・費用と寄与を集計して明細を作る。将来の作業料連携では、Jobとその検収単位に安定した番号を付けて `reference` と照合し、再送・再割当でも同じ仕事を二重計上しない。[参加端末と依頼](../../drizzle/0062_noah_shared_compute.sql)・[月額契約](../../drizzle/0063_noah_compute_subscriptions.sql)・[Eveの工程](../../drizzle/0064_noah_eve_participant.sql)・[月締め台帳](../../drizzle/0055_noah_teikibin.sql)

## 出資候補の計画と参加記録

```mermaid
erDiagram
    automation_funds ||..o{ automation_fund_memberships : "fund_id を論理照合・SQL外部キーなし"
    automation_funds {
        TEXT id PK
        TEXT user_id "計画の作成者"
        TEXT payload
    }
    automation_fund_memberships {
        TEXT user_id PK
        TEXT fund_id
    }
```

参加記録は利用者ごとに最大1行。ここに現金残高、実際の持分、配当の支払を示す記録は置かない。概念図の「出資試算」は現金配分への導線を持たない計画である。[計画と参加のDDL](../../drizzle/0021_sites_schema_convergence.sql)・[保存・所有者照合](../../lib/automation-fund-store.ts)・[PAPERの条件](../services/eve-noah-agent-fund.md)

## 依頼者の見本帳と次の検収

依頼者が採否を決め、Jevが独立に検収した証拠を残す関係を示す。試行用に保存する内容と、今後の見本共有に必要な関係を含む概念図。

```mermaid
erDiagram
    PERSON["依頼者"]
    KIND["仕事の種類と見本帳"]
    VERSION["Agentの版"]
    JOB["依頼した仕事"]
    RESULT["引渡した成果の版"]
    DECISION["本人の採否と訂正"]
    RULE["本人が認めた決まり"]
    CHECK["独立検収の記録"]
    QUOTA["同じ契約の件数調整"]
    PERSON ||--o{ KIND : "所有する"
    KIND ||--o{ JOB : "同種の仕事"
    VERSION ||--o{ JOB : "版を固定"
    JOB ||--o{ RESULT : "引渡し"
    RESULT ||--o{ DECISION : "本人が版を確認して記録"
    KIND ||--o{ RULE : "明示的に承認"
    JOB ||--o{ CHECK : "次の検収でも記録"
    RULE }o--o{ CHECK : "適用した決まり"
    DECISION ||--o| QUOTA : "締め後の訂正"
```

見本帳は本人と仕事の種類で共有し、次の確認の強さは本人・仕事の種類・Agent版の組で採否を読み直して決める。成果の採否と端末の合格には別の識別子があり、それぞれ利用枠と端末作業料の根拠をたどれる。件数調整は元の仕事・操作と元契約を記録し、同じ契約の次の有効期間で相殺する。個人情報や原稿の保存・削除・書出しは本人の範囲で行う。[検収の仕様](business-backend-spec.md#本人の採否と次の仕事の検収)
