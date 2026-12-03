## 現在の役割：Eveでビルド、NoahでAdd（2026-11-04本人指示）

Eveは作者の目的・知識・Tool・対応機器を組み合わせてAgentをビルドし、各Agentの共通知能を提供する。Noahはビルド済みの版を作者または受取人が自分の端末に追加するストア。利用者はNoahでAgentを探し、内部のTool・MCP接続はSkyが担当する。現在の役割は[設計正本](structure/04-eve-noa-amc-sky.md)を参照する。[11月4日の役割案](../data/eve-noah-design.json)は当時の検討記録。旧path・API・保存schema・過去の受入は互換と履歴の参照として保持する。今回の変更は設計であり、runtimeの削除/移行・新料金・学習・公開の完了を意味しない。

# RockstarOS 全設計ポータル

## 2026-10-21 最新のOS設計入口

本人は[指定チャット](codex://threads/01a14d54-daee-7c30-87a8-faea84641a40)の設計をRockstarOS本体の大元と明示した。[全体設計](rockstaros-complete-design.md#redesign-thread-home-sky-eve)から、共通runtime→投稿型Home/Sky→Eve→利用者/コミュニティーのOS版→端末profileの順に読む。eSIMは本人用Cloud Sky/Eve/Linuxサービスへの入口で、OS binaryの格納先ではない。旧GrapheneOS/Buildroot/QEMU設計は適合する部分を再利用し、Pixel full OSとQEMU Developer Previewの受入は分離する。以前の通信＋利用権bundleや料金の記述は、今回のOS設計と照合するまで歴史的経緯として扱う。実eSIM、全OS、公開の達成は主張しない。

通信・OS・LLM cloudの土台から読む場合は[GrapheneOS・eSIM・クラウド基盤設計](native-os-integration.md)を先に開く。2026-10-15の本人選択による通信＋si利用権商品、32改変項目、source/実機/本番の境界、独自署名/OTA/復旧の順を扱う。

版: 2.0 / 2026-10-13


## Skyの本人専用si社員と実依頼

本人の「avokadoのsi社員を増やして」を、端末のSkyの名前・役割からの作成と既存Zema仕事へ接続する。[作成・本人性・入出力・保存・停止・承認・復旧・受入](sky-tools-complete-design.md#sky-owned-si-employees)を共通契約とする。端末内の本人専用Agentで、一般公開と全OSの受入は保留。

## Skyと端末の表示ルール

本人の2026-10-18明示指示により、画面・進捗・成果・エラーは「できたこと・残ること・次の操作」を普通の言葉で先に示す。元の文章と権限・費用・保存を保持し、技術情報は任意の詳細へ置く。[状態・入出力・保存・失敗復旧・実機受入の共通契約](sky-tools-complete-design.md#sky-plain-language)に従う。一般公開は保留。 追加の[依頼を中心にする構造](sky-tools-complete-design.md#sky-user-first-flow)に従い、設定と以前の全文を必要時に開く。Pixelの入口/依頼画面から適用し、全画面移行と実行受入は別に記録する。

## サービスを理解するために最初に読む設計

[avokado サービス統合設計](service-design/README.md)を、新しい基本設計の読み始めにする。Sky・Zema・Jenniffer・OS・Mini・Pro・rocketstarを、利用体験→共通契約→各製品→実現順→要求引継ぎの順で読む。現行baselineの通信＋si利用権商品、無料account・単体client経路とRQ01〜RQ50を維持する。Jenniferの役割とsourceはmain統合済み（PR #113、`01d2e418`）、真正検収/Provider/contextは別受入、Mini/Pro/rocketstarの製造・実機・飛行と本番課金は個別受入。

Skyは機能・作者・公式区分へ固定しない[addプラグイン基盤](sky-mcp-architecture.md#使いたいものを追加するaddプラグイン基盤)。現在の検証済みcatalogと、将来追加できる能力の範囲を分けて読む。

原本R5/R1.0/PDFのbyte列と各Tool/OSの詳細正本は保持する。入口＋6章の7冊と[横断整合契約](service-design/06-consistency-contracts.md)で全体を照合し、製品表示は[si表記契約](../data/product-terminology.json)に統一する。実行ロジック・公開・実機の合格は更新しない。[証拠と次の作業](evidence/service-design-rebuild.json)。

avocadoMiniの現行製品要求は[R5統合基本設計](avocado-mini-r5/README.md)。使用時200mm以内・1本自律・別Hub不要を目指す基本設計で、全空間裸眼表示・最終ハードウェアは未成立/未確定。以下のE1/E2/E3、四方向発明台の資料は履歴または別研究profileとして読み、既存OS実装の受入と混同しない。

> **この文書の役割** — **設計書の入口** です。`docs/` 全体の地図は [docs/README.md](README.md)、仕様がいつどう変わったかは [現行製品方針](product-baseline.md)、全Toolとエージェントの機能は [エージェント・Tool総覧](agents-and-tools.md) にあります。

このページは、RockstarOS本体、画面、si、Tool、Wallet、運用、avocadoMini、avokadoPro、rocketstarまで、全設計へ入る唯一の入口である。部隊別のGoal、進捗、rule、依存、証拠、次の作業は[avokado Mission Control](mission-control.md)を正本とする。設計書が多いことを完成とは呼ばない。各systemについて、目的、利用者の操作、責任、入力、出力、状態、権限、保存、失敗、復旧、受入、現在地を説明できることを設計記載の最低条件とする。

## rocketstar 設計書完全版 R1.0と全履歴の保存

[rocketstar設計アーカイブ](rocketstar-design/README.md)を、ロケット、衛星搭載、帰還・回収、地上設備、整備・再使用の設計入口とする。[原本PDF](rocketstar-design/outputs/rocketstar_Complete_Design_R1_0/rocketstar_Complete_Design_R1_0.pdf)は44ページ・35章、60要求、18システムinterfaceを収録する。継承するC3の40設計項目・13衛星interface、旧版、A-LINK受信試作、コロニー運用、端末ボタン、生成元、計算、QA画像も[全ファイル台帳](rocketstar-design/inventory.json)から追跡できる。

利用者の「漏れなく更新保存」という明示依頼に基づく設計アーカイブであり、現行runtime、Tool catalog、サイトへ自動適用しない。ロケットの製造図面・実機性能・飛行認定は未完了。端末のE3／別Hub前提と電源ボタンモデルは当時の設計として保持し、R5の1本自律・別Hub不要という現行要求を変更しない。

## 2026-09-24 完全版 v1.0

[RockstarOS 設計書完全版 v1.0（原本PDF）](rockstaros-complete-design-v1.0.pdf)を、rocketstar、A-LINK、avokado、colonyをまたぐ最新の統合設計基準として保存した。GitHub上で全文検索できる[抽出テキスト](rockstaros-complete-design-v1.0.txt)と、原本SHA-256・ページ数・被覆件数を固定する[完全性記録](../data/rockstaros-complete-design-v1.0.json)を同じ変更で管理する。

完全版は32章、5配備profile、13論理service、OSR-001〜060、43/43の構造・DDL検査を収録する。ただし「完全」は設計の記載範囲を意味し、runtime実装、実機受入、飛行認定、量産承認を意味しない。PDFに記載された旧repo SHAの読取監査も、今回のGitHub最新状態確認へ読み替えない。

今回、[付録を含むOS package](rocketstar-design/outputs/RockstarOS_Complete_Design_v1_0/README.md)も受領した。既存PDFとpackage内PDFのSHA-256は一致し、原本を変更していない。7 schema、SQLite DDL、例、要求台帳、構造検査・再現記録、C0.1参照モデルを保存した。当初PDF単独では未受領だった付属原本の不足は、この受領記録で更新する。付録の検査証拠は運用/実機の完成証拠ではない。

原本PDF p4・17・30のavokado E3は4本＋別Hubを前提とする。OS共通運用・他profileの設計として原本を保持し、このE3配置をR5へ適用しない。R5単独mini用Device Profile・adapterとの統合は未完了。

## 既存詳細と保存原本

1. [RockstarOS 設計書完全版 v1.0](rockstaros-complete-design-v1.0.pdf) — rocketstar、A-LINK、avokado、colonyを含む2026-09-24統合基準。
2. [製品・サービス・システム関係図](rockstaros-product-system-map.md) — 製品、サービス、内部システム、`Mr.`、MR、収益の関係を一枚で確認する。
3. [RockstarOS全体詳細設計](rockstaros-complete-design.md) — repository実装と既存詳細資料への入口。
4. [Sky／Zema／全Tool詳細設計](sky-tools-complete-design.md) — 使いたい能力をどう追加・交換し、仕事として使い、どこで止めるか。
5. [avocadoMini R5 ハードウェア・OS統合基本設計](avocado-mini-r5/README.md) — 現行製品要求、51ページ、図面、計算、受入計画。既存[Material Invention研究仕様](rockstaros-avocado-mini-complete-design.md)は別profileとして保持する。
6. [製品ベース](product-baseline.md) — 利用者が確定したRQ01〜RQ50と、その後の明示判断。
7. [Decision Fabric完成設計](jev-local-qwen-decision-fabric-design.md) — code、Jev、Local Qwen、Cloud LLM、Codex、RAG、Market、Walletを一つの安全境界へ統合する設計。

8. [rocketstar 設計書完全版 R1.0と全付録](rocketstar-design/README.md) — 両段再使用ロケット、A-LINK、OS、コロニー、ボタンの設計原本と計算・検証履歴。

機械可読の被覆台帳は[`data/design-document-index.json`](../data/design-document-index.json)。`npm run design:check`は、利用可能・候補の全Toolが台帳と詳細設計に存在すること、正本へのlinkが存在すること、未決定を完成表示していないことを検査する。

2026-09-21追加: avocadoMini Mini200 E1（削除済み）は、使用時20cm・本体内ゲーム処理・日本語音声の新しい基本設計profile。本文、SVG図7枚、算術と入力許可モデルを保存した。従来の四方向研究契約、Pixel/QEMU、Web公開とは別で、実機・実ASR・OS統合は未受入。

同日の最新製品方針はゲームを入口に生活全体を豊かにするOS（削除済み）。ローカル自律動作、生活機器の同意、衛星を含む通信経路と切断復旧を分離し、既存Coreへ接続する設計案として保存する。衛星網の所有や直接受信、生活機器接続は未実装・未受入。

[Jev／TypeSafe + Local Qwen引き継ぎ原文](prompts/jev-typesafe-local-qwen-handoff-20260918.md)を要求の正本として保存し、その内容を[Decision Fabric完成設計](jev-local-qwen-decision-fabric-design.md)へ落とした。DecisionProvider契約と安全policyも機械可読化したが、Router／Harness、TypeSafe接続、Cloud接続、RAG runtimeが実装済みになったわけではない。

製品・サービス・システムの関係、`Mr.` 由来Toolの取り込み境界、MR（Mixed Reality）とMaterial Invention Coreの接続は、[製品・サービス・システム関係図](rockstaros-product-system-map.md)を正本補助設計として参照する。ここでいう`Mr.` は外部repository由来Tool、MRはavocadoMiniのMixed Reality操作を指し、同じものではない。

## 設計の全体地図

詳細な関係図は[製品・サービス・システム関係図](rockstaros-product-system-map.md)に分離している。以下は全体の責任方向だけを示す要約である。

```text
利用者
  ├─ Home ─ SkyでToolを探す ─ Zemaで仕事を進める
  ├─ Wallet / Market / Settings / Operations
  └─ avocadoMini / Material Invention
            │
            ▼
RockstarOS Platform Core
  ├─ ownerとcomponentのidentity
  ├─ capability・権限・本人承認
  ├─ work・step・event・artifact・receipt
  ├─ Local si・Agent runtime
  ├─ Tool / MCP / Provider実行境界
  ├─ 保存・backup・復旧
  └─ update・rollback・監査・緊急保護
            │
            ▼
実行先
  ├─ 端末内
  ├─ 接続した本人PC
  ├─ Sky Cloud
  └─ 外部Provider
```

## 実装環境を混ぜない

| 環境              | 役割                                                          | 現在の到達点                               | 完成と呼ばないもの                         |
| ----------------- | ------------------------------------------------------------- | ------------------------------------------ | ------------------------------------------ |
| Web / PC          | 現在の製品画面、D1 API、PC Tool、MCP接続                      | AMCを含む13 ready Toolと主要画面がある     | スマホOS、native sandbox、本番Provider     |
| Linux / QEMU      | native OS契約、署名Tool、更新・復旧、Wallet／Game fixture     | Developer Preview候補の限定受入            | Pixel対応、一般配布、本番鍵                |
| Android APK       | Broker、Shell、固定Tool、Local si、backup、Operatorの事前検証 | emulatorと所有Pixelの試験署名APKで限定合格 | RockstarOS image、SELinux最終形、正式署名  |
| Pixel 10 OS image | 最初の物理RockstarOS対象                                      | sourceとbuild gateを設計・準備             | full build、flash、CTS/VTS、OTA、純正復旧  |
| avocadoMini       | Material Inventionの標準操作端末                              | 統合設計とsandbox Core                     | XR runtime、四方向実機、新材料、特許、量産 |

## 詳細設計の正本

| 領域                       | 説明の入口                                                                                                                                                         | 契約・機械可読正本                                                                                                                                 |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| 製品目的・要求             | [製品ベース](product-baseline.md)                                                                                                                                  | [`data/product-baseline.json`](../data/product-baseline.json)                                                                                      |
| 全体構成                   | [全体詳細設計](rockstaros-complete-design.md)                                                                                                                      | [`data/system-composition-audit.json`](../data/system-composition-audit.json)                                                                      |
| siネイティブCore           | [siネイティブOS共通設計](ai-native-os-architecture.md)・[Decision Fabric完成設計](jev-local-qwen-decision-fabric-design.md)                                        | [`contracts/local-ai-runtime.json`](../contracts/local-ai-runtime.json)・[`contracts/decision-provider.json`](../contracts/decision-provider.json) |
| Android / Pixel            | [Android production architecture](android-production-architecture.md)                                                                                              | [`data/android-release-architecture-policy.json`](../data/android-release-architecture-policy.json)                                                |
| Linux / QEMU               | [native OS統合](native-os-integration.md)                                                                                                                          | [`data/qemu-release-audit.json`](../data/qemu-release-audit.json)                                                                                  |
| Platform API               | [Platform Core](platform-core.md)                                                                                                                                  | [`contracts/platform-api.json`](../contracts/platform-api.json)                                                                                    |
| Sky / Zema / Tool          | [全Tool詳細設計](sky-tools-complete-design.md)・[Jev ecosystem設計](jev-ecosystem-integration-design.md)・[Jev Ultrafast設計](jev-ultrafast-integration-design.md) | `lib/catalog.ts`とTool Package契約                                                                                                                 |
| MCP                        | [MCP Connector](sky-mcp-connector.md)                                                                                                                              | `toolkits/sky-mcp-connector/registry.schema.json`                                                                                                  |
| 保存・DB                   | [保存境界](data-storage-boundaries.md)                                                                                                                             | `db/schema.ts`と各migration                                                                                                                        |
| Wallet / Provider          | [外部Provider境界](external-wallet-fund-provider-boundary-20260913.md)                                                                                             | Earning Receipt、Financial Provider実装                                                                                                            |
| Security / Operator        | [インシデント対応](security-incident-response.md)                                                                                                                  | [`data/device-emergency-access-policy.json`](../data/device-emergency-access-policy.json)                                                          |
| Update / Backup / Recovery | [backup・復旧](android-backup-recovery.md)                                                                                                                         | 各Android release policy JSON                                                                                                                      |
| Game / IP                  | [Game API](game-api-contract-draft.md)                                                                                                                             | GX00／GX01契約とSDK                                                                                                                                |
| Material Invention         | [見て分かる完成設計](rockstaros-avocado-mini-complete-design.md)・[Full-scaleハードウェア詳細設計](avocado-mini-hardware-design.md)                                  | 3つのMaterial JSON SchemaとXR policy                                                                                                               |
| 検証・release              | [release minimum gates](release-minimum-gates.md)                                                                                                                  | [`data/release-readiness.json`](../data/release-readiness.json)                                                                                    |

## 「詳細設計済み」の意味

次の11項目が書かれて初めて、その領域を詳細設計済みとする。

1. 誰の何の問題を解くか。
2. 利用者が最初から最後まで何をするか。
3. componentごとの責任と、持ってはいけない権限。
4. 入力・出力・識別子・版・上限。
5. 正常状態と異常状態の遷移。
6. 保存場所、保存しないもの、削除・保持・backup。
7. offline、通信断、再送、重複、結果不明の扱い。
8. 更新、互換、rollback、復旧。
9. 安全、privacy、security、外部作用の承認。
10. 合格条件と証拠環境。
11. 未決定事項、決定者、決定に必要な試験。

未決定があること自体は設計漏れではない。未決定を隠すこと、または決定方法がないことを設計漏れとする。

## 変更規則

- 新しいOS componentまたはToolを追加するときは、機械可読台帳と対応詳細設計を同じ変更で追加する。
- Web、QEMU、APK、OS image、実機、sandbox、本番を別の状態で記録する。
- 「動く」「対応」「安全」「完成」は、環境と証拠を併記しない限り使用しない。
- 日付付き調査資料を新しい入口にせず、このポータルの正本表から辿れるようにする。
- 実装と文書が違う場合は、実装を完成扱いせず差分を進捗taskへ登録する。
