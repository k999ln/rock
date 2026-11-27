# Eve・NoahのER図

2026年11月28日。概念ER図は開発・受注・還元が参照する業務データ、後半の図はmain `7337b0031b` のデータ構造を示す。二本線は1件、丸と縦線は0〜1件、丸と三つまたの組み合わせは0件以上、縦線と三つまたの組み合わせは1件以上。SQLの図で `PK` は主キー、`FK` は外部キー、`UK` は一意キーを表す。[フロントエンド仕様](business-frontend-spec.md)・[バックエンド仕様](business-backend-spec.md)

## 事業全体の概念ER図

![事業全体のエンティティと関係。各線の両端に多重度を表示](../assets/noah-business-er.png)

<details>
<summary>概念ER図の関係とMermaidソース</summary>

実線は業務上の関係を表す。参加型計算・収益を生む仕事・定期便の既存記録に、追加設計の作業料予約と紙上の出資候補を重ねた。図の「仕事」は各サービスの依頼をまとめて読むための概念で、各表を同じIDで結合できるという意味ではない。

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
    RELEASE }|--o{ WORK : "対象版を固定"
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
