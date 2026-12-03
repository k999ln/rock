# avokado / mii

miiは、声でEveに頼み、部屋に映った成果を手で操作するために開発している空間コンピューターです。

空間SIの現行研究: [mii・部屋全体を裸眼／工事なしで表示する新規開発設計](docs/mii/design/28-room-scale-si-rd.md)。共通OSを維持し、出射面の反例計算、研究部品、段階予算を整理。卓上は製品目標にせず、全室の物理成立は未実証。


**[NoahでAgentを試す](https://avoado.si/noah)**　·　[18秒で操作を見る](#catalog)

「すべての人に、一人ひとりのAgentを」が事業の目標です。Eveにいつもの困りごとを伝えて作るか、NoahにあるAgentを選び、自分の用事を頼んで成果を受け取り、次も使えることを目指します。[事業設計書](docs/noah/shared-compute-business.md#すべての人に一人ひとりのagentを)

公開サイト `avoado.si` はNoahのストア・検索・実行・保存・Agent制作を入口に、必要なEve・接続・設定へ進む構成です。別企画・課金テストの画面は公開終了し、旧URLは対応する現行画面へ転送します。審査画面は審査担当だけが開けます。対象は[task139](codex/tasks/139-main-public-pages.md)、公開URLの正本は[ページ定義](services/sky-web/main-page-policy.mjs)です。

<a href="https://avocadomini.si/#technology">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/assets/readme/mii-tower-on-dock.webp">
    <img src="docs/assets/readme/mii-body-motion.webp" alt="円形ドックに載ったmiiの全景から、筐体の内部に寄っていく公式デザイン映像" width="100%">
  </picture>
</a>

*miiの外観と内部構造を描いたコンセプト映像。* [公式サイトで構造を見る](https://avocadomini.si/#technology)

<a name="contents"></a>

[暮らしの短編](#films) · [miiの構造](#mii) · [Eveに頼む](#eve) · [Noahで探す](#catalog) · [Macで試す](#noah-mac) · [全体構成](#architecture) · [開発状況](#status) · [コードと検証](#development)

<a name="films"></a>

## 暮らしの中のmii

料理で両手がふさがっているとき、手を止めずに残り時間を確かめる。公式サイトの短編「料理」は、その使い心地を描いています。

[![キッチンで調理を続けながら、手元の横にあるタイマーを確認する5秒間のコンセプト映像](docs/assets/readme/mii-kitchen.webp)](https://avocadomini.si/#quick-scenes)

*公式サイトの5本の短編。朝の光、集中するときの日よけ、外での制作、料理中のタイマー、夜の足元の灯りを描いたコンセプト映像です。*

[朝](https://d8j0ntlcm91z4.cloudfront.net/user_3ImsN7zDg5XAxCTCNf16qVkxzVQ/hf_20261028_201649_fe60d9fe-0cb2-4101-b833-4afbc7cfe769.mp4)　·　[集中](https://d8j0ntlcm91z4.cloudfront.net/user_3ImsN7zDg5XAxCTCNf16qVkxzVQ/hf_20261028_201649_1efcbbf2-15f6-4650-8089-16a7679b7ce3.mp4)　·　[創作](https://d8j0ntlcm91z4.cloudfront.net/user_3ImsN7zDg5XAxCTCNf16qVkxzVQ/hf_20261028_202029_48890df7-1fdf-49bf-b749-eae800aacdd5.mp4)　·　[料理](https://d8j0ntlcm91z4.cloudfront.net/user_3ImsN7zDg5XAxCTCNf16qVkxzVQ/hf_20261028_201647_7fafb347-3f1d-47e2-97fd-67e407a11d1c.mp4)　·　[夜](https://d8j0ntlcm91z4.cloudfront.net/user_3ImsN7zDg5XAxCTCNf16qVkxzVQ/hf_20261028_201650_242a20a0-0837-4b0a-827b-c90c76088834.mp4)

<a name="mii"></a>

## 声と手を受け取る、4本のTowerとHub

部屋の中で表示を指すと、四方向のTowerが手の位置を捉えます。別体のHub上でRockstarOSが入力をまとめ、表示層に渡す設計です。表示層は使う空間に合わせて差し替えられます。Towerが1本のときは、Eveの機能を限定して使う想定です。

[![miiのセンサー部の接写。黒い帯の中にレンズが並び、上下を銀色の筐体が挟んでいる](docs/assets/readme/mii-sensor-detail.webp)](https://avocadomini.si/#product-details)

*Tower上部のセンサー帯のデザイン案。* [miiの構造](docs/structure/01-mii.md) · [R5設計](docs/avocado-mini-r5/README.md) · [V2の比較研究](docs/mii/design/v2-study/README.md)

<details>
<summary>空間入力とMaterial Inventionの実装を見る</summary>

空間入力の実装と機種設定から、手の入力がどこで処理されるかを追えます。Material Inventionには再計算用sandboxと設計資料があり、シミュレーション・実験室接続は未実装です。[空間入力のコード](lib/mii-spatial-input.ts) · [機種設定](systems/rock-star-os/targets/avocado-mini/) · [Material Inventionの設計](docs/rockstaros-avocado-mini-complete-design.md) · [製品サイトのコード](sites/avocado-mini/)

</details>

<a name="eve"></a>

## Eveに、やりたいことを伝える

開発資金を集めてAgentを改善する設計では、各人が対象Agentを選び、作者はeve.siでその予算を使う仕事を提案します。確定した開発費と出資者ごとの分配額を手元で試算できます。[開発予算と配当の試作](docs/noah/agent-fund-trial.md)

「今週の学習メモを、次に調べたいことと一緒に整理したい」。Eveでは、まず依頼を自分の言葉で書きます。入力欄の下で実行先・担当・基盤モデルを確認し、その仕事をどこに任せるか選びます。

![Eveに学習メモの整理を入力し、実行先・担当・基盤モデルの確認欄を開いた画面](docs/assets/readme/eve-request.png)

*Web版の実画面。依頼を書いたところで、実行先はまだ接続していません。* 会話は履歴から、依頼した仕事と成果は「仕事と成果」から開けます。実行には本人確認とToolへの接続・権限が必要です。[Eveを開く](https://avoado.si/os/eve)

<details>
<summary>Eveが依頼を工程に分け、成果を検収する仕組み</summary>

### 仕事の工程と検収

<img src="docs/assets/readme/eve-workflow.svg" alt="Eveの仕事環境のコンセプト" width="100%" />

Eveが目的を聞き、必要な道具とAgentを組み合わせます。AMCが工程・担当・合格条件を決め、Jevが結果を独立して検収します。下のデモでAMCの実行、別プロセスでの検収、差し戻しと再計画を試せます。成果の編集・持ち出しは、その仕事の保存方式に従います。

```sh
npm run amc:cycle -- demo
```

工程の組み合わせ、見積り、会社受注の分配を計算するライブラリと、募集文面を判定するCLIがあります。外部への応募・契約・納品・送金までの接続は開発中です。[仕事の計画](docs/sky-work-loop.md) · [実行・停止・復旧](docs/amc-goal-orchestrator.md#goalから逆算するローカル実行と再計画)

</details>

<details>
<summary>Eveのコードと担当設定</summary>

| コード | 内容 |
| --- | --- |
| [app/os/eve/](app/os/eve/) / [components/sky-chat-workspace.tsx](components/sky-chat-workspace.tsx) | 会話・仕事・Toolの画面 |
| [lib/workflow.ts](lib/workflow.ts) / [lib/work-store.ts](lib/work-store.ts) | 状態遷移・本人別保存・revision競合判定 |
| [docs/structure/04-eve-noa-amc-sky.md](docs/structure/04-eve-noa-amc-sky.md) | Eveと担当構成・実行・評価の責任 |
| mii本体の組立設計（OS共通・4 Tower＋専用Hub） | [本体HW1: 型番・端子・配線](docs/mii/design/19-body-hardware.md) / [共通OS](docs/mii/design/14-common-os.md) / [開発用検証装置](docs/mii/design/18-parts-wiring.md) |

担当設定は[全社役割台帳](data/company-role-map.json)、[営業担当台帳](data/revenue-role-map.json)、[担当別の設定](.cursor/agents/)にあります。

</details>

<a name="catalog"></a>

## Noahで、仕事に合うAgentを探す

Princeton 向けの英語ガイドから、Noah の出典整理と研究用 Agent の検索、Eve のクラブ運営の相談例を開けます。[Princeton 向けガイド](https://avoado.si/princeton)

開発中の[仕事の資料・条件・検品](codex/tasks/143-noah-work-materials.md)では、本人用に資料と条件を保存し、受け取った原文を残して修正し、次の依頼へ渡せます。保存した成果と既存クラウドAgentの画面へ接続しています。[継続利用の4機能](codex/tasks/144-noah-continuous-work.md)として、無料クラウドの回数・期限付き予定、画面外通知、OAuth接続の更新、環境別の候補選定を追加しています。予定はAgentの画面と「実行中」、通知・外部接続・環境は「操作の設定」から使います。本番での予定実行・通知にはwake/VAPID設定、OAuthには登録済み接続先の設定が必要です。PDF/画像の本文抽出、任意の外部Toolの予定実行、本番公開は未受入です。

eSIM案内と「登録情報」では、保存した氏名・メールなどを次のAgent登録にも使う目的と、送信先・項目の確認、再利用の停止を説明します。共通プロフィールは暗号化して保存します。Apple／Googleからの自動取込みと事業者への実申込は準備中です。[登録情報の再利用設計](docs/structure/03-esim.md#登録情報を次のagentでも使う2026-11-26)

本人用の[収益業務パック](docs/services/noah-revenue-pack.md)は、携帯とPCで共通のNoah画面から商品設計・納品サンプル・提案書の3担当を実行します。本人用クラウドに成果を保存し、Macの起動は不要です。無料枠を超えると待機・停止します。出力は確認用の下書きで、販売・応募・入金の完了を表しません。

<a href="https://avoado.si/noah"><img src="docs/assets/readme/noah-store-home-390.webp" alt="Nöahの公開ホーム。上に検索とメニュー、その下の「Agentを見つける」にdotsyなどのカードが2列に並ぶ" width="272"></a>

*11月26日にスマホ幅390pxで開いた公開ホーム。* [旧Todayの画面](docs/assets/readme/noah-store-today.webp)

[登録フォームで生成した「法人のsi導入準備」の表紙を見る（4秒）](docs/assets/readme/noah-agent-motion.mp4)

[Noahのストア](https://avoado.si/noah)を開くと、「Agentを見つける」に接続できるAgentが並びます。上部で検索し、カテゴリや「すべて」「新しく見つかった」で絞り込めます。「成人向け」「顔の差し替え」「収益化」で、創作・画像編集・営業や店舗運営のAgentやツールを探せます。「案件応募」では提案や入札を送れるもの、「商品出品」では自分の店の商品を登録・公開できるものを探せます。顔の差し替えにはdeepfakeも含みます。下へスクロールすると続きが表示されます。検索結果、保存したボード、自分のAgent、マーケットでもAgentごとの作品や仕事内容を表すカードから選べます。

タイムラインのカードからココナラ・出典整理・記事の無料版メーカー・収益業務パックを使えます。Agent・Tool・モデル・配布Packageはカードから共通の詳細ページで開き、用途や利用条件を確かめてから操作できます。スマホではAgentを1枚ずつ表示し、左へスワイプすると次のカードに進みます。右へスワイプするとその場で接続でき、確認が必要な場合はカードに案内が表示されます。「利用状況」では直近7日の記録数を種類別に見られます。Agentの利用状況とクラウドの成果・明細は同じ画面で確認でき、EveのAgent Engineeringでは公開工程で無料・有料を選べます。[利用状況とクラウド明細](https://avoado.si/noah/usage)・[Agentの公開工程](https://avoado.si/noah/engineering?step=publish)


作者は右上メニューの[Agent Engineering](https://avoado.si/noah/engineering)でEveに目的を相談できます。実行先を確認して送ると、EveがNoahの無料クラウドで「どのAgentが何を受け取り、次に何を渡すか」を提案します。目的型なら本人の目的、収益型なら案件の成果地点と確認方法を示します。提案を読んでから試運転を選べます。紹介案件の組み合わせ例では、申込承認時と入金後の作者の取り分を見比べられます。同じ画面から自作・外部接続・動作確認・掲載申請へ進めます。「自分のAgentを作る」では[設計ルールの雛形](examples/eve-agent-engineering/meeting-actions.json)を編集し、用途に合わせた既存LLMと実行コードを生成できます。本人のMacでは導入済みモデルに同じ例題を渡し、全例を通過した候補から選べます。審査済みのAgentはNoahのタイムラインに共通カードで掲載されます。作者は公開工程から、その版の詳細を開けます。

Noahのホームでは相棒を迎え、プロフィールで呼び名を保存できます。登録画面では、対応する登録先に使える保存済み項目を相棒が案内します。[登録Agentの仕様](docs/services/noah-registration-agent.md)

Agentエンジニアリングの相談欄では、既存AgentのURLやコード、手元のファイルを登録フォームへ渡せます。原本を保存してSpiderで検査し、変更点を確認してから動作確認・掲載申請に進みます。[Agentビルド](docs/services/eve-agent-build.md)

個人用のSpider巡回では、公開Torフィード、PaperQAのリリース、Check Point Researchの報告を読み、AgentのTor提供や地下での利用について新しい根拠が出たときに本人へ知らせます。[巡回の設定と通知](toolkits/spider-guard/README.md#公開torのaiエージェントを追う)

Agent登録と掲載申請では、自分の画像・動画を表紙に指定できます。迷ったときは「おまかせ生成」で、名前と説明から4秒の動画を作り、プレビューを見て選べます。CallMCPの詳細では、予約確認の依頼例と通話メモ、KaiCallsの利用条件を読んでから接続できます。購入・作者の掲載管理はストアから開けます。「法人のsi導入準備」の詳細では、業務の整理票ができるまでを15秒の短編で見られます。

専用eSIMの案内画面では利用条件と準備状況を確認できます。外部Agentに依頼するときは、提供元と送信先を確認します。[保存した成果](https://avoado.si/noah/my?view=saved&tab=results)・[eSIMの導入](https://avoado.si/connect)

保存した成果を開くと、仕事ごとの利用明細で使用量と料金の確定状況を確認できます。専用クラウドの利用権がある場合に、同じ成果一覧から仕事ごとのCPU使用量・計算料・Agent料・予約額を表示する機能も実装しています。本番での実請求は受入前です。

**[Eve・Noah 図解設計書](docs/noah/illustrated-specifications.md)**　利用者の操作、画面とバックエンド、eSIM、作者収益・作業料・定期便までを8枚の図で読めます。[共有用PDF](docs/assets/noah-illustrated-specifications.pdf)

受付中の仕事は、一覧の該当するAgentカードから開けます。「お店・会社のサイト運営」では保守・制作会社との打ち合わせに使う診断結果と確認事項を、「自分のメモ整理」では誰が何を担当するか、あとから見返せるメモを受け取れます。その時に受付可能な仕事を選べます。選ぶ前に受け取れる成果が分かり、詳細で入力・送信先を確かめて本人が依頼します。完了後は「保存した成果を見る」から開き直せます。画面とバックエンドの接続、データの取得元、初めて使う人に試してもらう手順は[初回利用の構造図](docs/noah/first-use-architecture.md)にまとめています。

基盤の仕様は[専用eSIMの発行・端末への導入・利用時の回線照合](docs/structure/03-esim.md)、[Noahクラウドの受付・実行・成果保存](docs/services/noah-cloud-agents.md)、[自社設備を含むクラウドの配置と運用](docs/compute-placement.md)にあります。公開NoahはWi-Fiや今のSIMで使えます。専用eSIMを必要とするRockstarOSの入口は模擬回線まで検証しています。Eveで担当を作る作者、Noahで依頼する利用者、外部から実入金を照合する運営のつながりは[報酬と定期便の構造図・計算例](docs/noah/eve-distribution-and-rewards.md)で確認できます。

公開Gradio APIと公開MCPに対応するAgentは、詳細の「使う」から入力して実行でき、進捗と成果をNoahの同じ仕事画面に保存します。実行中は仕事詳細を開いたままにし、保存された成果は後から再表示できます。結果通信が途切れた場合は自動再実行しません。APIのないコード紹介や提供元のGPU制限は、準備・失敗理由を表示します。

掲載リポジトリやパッケージは「使う」で提供元の公開接続定義を確認します。GitHub・npm・Dockerの公式配布記録を照合し、接続できるものはNoah内で入力・実行・成果保存へ進みます。本人認証や未対応のCLIが必要な場合は理由を表示します。掲載・定義取得・実行成功は区別します。

掲載Agentをどこまで使えるかは[実行経路別の判定表](docs/services/noah-cloud-agents.md#掲載agentの実行判定)で確認できます。11月25日に再調査した「実行準備が必要」の2,428件では、手元で8件、提供元で2件の成果を受け取りました。この対象からNoah本番で新たに成果を受け取った件数は0件です。

CLIの管理クラウドは、Memory・Filesystem・Sequential ThinkingにTime・bossの面接準備・Hermesの計画/依頼内メモを加え、公式6種類の対応機能を追加契約なしの無料枠で公開しています。対応範囲は [task125](codex/tasks/125-noah-cloud-agents.md) に記録しています。Hermes・boss-agent-cli・Time・Sequential Thinking・Memory・Filesystemの公式固定版を依頼ごとの隔離環境で動かします。標準入出力MCPの4配布物は外部通信なしのLinuxで起動・実ツール応答を確認し、Memoryの依頼間分離、Filesystemの作成/読込/作業領域外の拒否、生成物のhashも確認しました。固定応答の検査に加え、実モデル `gpt-oss-20b` で6配布物の道具実行・成果生成の成功例を手元の隔離Linuxで確認しました。空本文による継続通信の失敗を修正し、道具を実行しない完了報告は受け付けません。モデルの形式エラーによる失敗例もあり、本番クラウドでの受入とは区別します。無料のWorkers実行器は公式JavaScript本体を組み込み、3種類とも本番Noahから実モデルと公式Toolで処理し、Chrome全終了後の成果保存・再表示・ファイルの内容/hash一致を確認しました。本番の上限はUTC日ごとに本人3件・全体10件、1件240秒です（2026年11月26日確認）。Memoryの作業中の記憶は依頼ごとに分離し、出力ファイルは成果として保存します。公式TimeのMCP・bossの面接準備コマンド・Hermes本体の計画/依頼内メモは、種類ごとの非公開Python Workerで動かします。3種とも本番Noahから実モデルと公式処理を実行し、スマホ幅390pxのChromeを全終了した後のD1保存、保存一覧からの再表示・再読込・ファイルの内容/hash一致を確認しました。128MB制限での失敗はWorker分離で対処し、bossの出力上限とHermesの道具未実行も上限を増やさず補正しました。文章だけの完了を成功にはしません。Hermesのshell/一般ファイル操作、bossの求人検索/応募はこの無料版では扱いません。提供元の公開server.json、npmと公式MCP台帳、Docker公式配布記録から接続先を照合し、利用者にコード取込を求めずNoahの入力とWork保存へ進む処理も追加しています。全掲載の対応状況は `scripts/noah-agent-coverage.mjs` で点検し、定義確認を実行成功とは数えません。

11月26日に実行用Workerの配備履歴を確認し、全トラフィックを受けている版を[配備記録と受付コード](https://github.com/iceiceice999/rock/pull/58)に照合しました。Gitの `main` には、モデル使用量をUTC日ごとに本人2,400・全体8,000 neuronまでとし、件数にも本人12件・全体60件の安全上限を設ける変更があります。この変更は実行用Workerへの配備待ちです。[無料枠と配備条件](codex/tasks/125-noah-cloud-agents.md#2026-11-24-無料のクラウドを使ったモデルの量で数える)

管理クラウドの依頼は画面を閉じても実行が続き、右上の三点メニューから「Agent管理」を開くと、自分のAgent、Agent Engineering、実行中の仕事、保存済みの成果・ファイル、ストアの掲載や購入履歴を切り替えられます。成果の閲覧ではAgentを再実行しません。スマホ幅390pxのChromeで全終了後の保存と再表示、実行中の停止・再読込保持を確認しています。実機Pixelの新クラウド受入とは区別します。保存済みファイルには未保存の注記を出さず、添付データが届いていない従来の結果には注記を維持します。

Agent詳細の「共有」「URLをコピー」「Xで紹介」から、個別AgentへのURLを渡せます。公開掲載中のAgentの名前・説明を共有カードへ反映し、接続情報や本人の成果は共有しません。

`https://avoado.si/` と `https://avoado.si/noah` の共有情報は、Noahのタイトル・説明・1200×630 PNGを返します。X用の大型画像カードとOpen Graphを初期HTMLに含め、画像添付なしでURL共有に使えます。

カードには元サイトの実際の評価数だけを表示します。件数のないMCP Registry等は詳細の出典で確認でき、評価として表示しません。

ホームには接続できるAgentが先に並びます。設定済みの管理クラウドで使える公式CLIも、詳細画面と同じ対応判定でこの一覧と検索へ含めます。未設定・無料版で未対応のCLIは含めません。指定した条件を保持して検索し、共通カードの一つの結果一覧に表示します。法人向け導入準備・組合せガイドの告知枠はホームから外しています。

検索は [Agentを探す](https://avoado.si/noah)、保存は [保存したもの](https://avoado.si/noah/saved) にまとめています。保存はボード・Agent・担当・成果・ファイルを切り替えます。旧URLは対応するカテゴリへ移り、Noah配下のMac専用・投稿・コミュニティー・大学別ページは撤去済みです。本人Mac Runnerの接続承認URL `/noah/mac/connect` は、接続時に発行されるコードを確認するために保持します。保存データは保持しています。

Agent詳細の最初に料金・送信先と接続ボタンを表示します。接続後は用途名で操作を選び、その行の下から依頼できます。スマホの操作一覧も、用途名・説明・確認事項を縦に並べて読めます。長い紹介は「Agentの詳細」で開けます。任せる範囲・提供者の説明は開いて確認でき、必要入力と実行を選んだ行の近くに表示します。

説明の段では、必要な準備から接続と依頼までの順番を確認できます。素材の札は、根拠を確認して公開する段階で表示します。

一覧の読み込み中はカードの形を表示し、通常の待機は花形ロゴを使います。全画面の読み込み中は、Noahのマスコット「点のトラ」がスケボーでコーンやハトをよけるゲームで遊べます（中くらいの難しさ。スペースキー・↑・タップで跳び、長く押すと高く跳ぶ）。障害物が出るたびに1/404で魔法の星が現れ、拾うと魔法使いになって8秒間無敵になります。Noahをオンラインで開き、オフライン画面の準備が済んだブラウザでは、通信が切れたときや圏外で開き直したときにも、同じトラで遊べます。接続中は透過花形ロゴの待機画面を表示し、接続成功が確定した時だけ短いポコ音と振動を返します。通常のボタン・メニュー・選択にも短いポコ音と振動を返します。音は低遅延の共通再生器を使い回し、連打を重ねず、操作のない間や非表示時には停止します。メニューの「操作の設定」で音と振動を個別に切り替え、「反応を試す」で確認できます。以前のミュート設定も保持します。動きを減らす端末設定では読み込み・押下のアニメーションを停止します。振動は対応する端末とブラウザで利用できます。 Pixel 10の公開Webで、操作音の実再生と振動の完了、Agentboardへの新規登録から認証付き実行・成果の保存・再表示まで確認済みです。受入条件と対象は[実機検証記録](codex/tasks/100-noah-standalone-ui.md#pixel-203-acceptance)と[最新mainの公開・登録から成果までの再検証](codex/tasks/125-noah-cloud-agents.md#pixel-209-and-real-model)を参照してください。

配布先は **https://avoado.si/noah**。OSの運用開始を待たずに、Noah単体で使うサービスです。閲覧・検索は登録不要です。Agentの接続などで認証が必要なときはChatGPTでサインインし、元の画面に戻ります。Noah配下ではOSランタイムを起動せず、OSやMacの導入・端末接続を利用条件にしません。共通の本人認証と成果の保存・所有者分離を再利用します。2026-11-21に独立版154を公開し、承認された10本のDB追加と一覧・依頼受付の有効化を反映しました。公開ドメインの6画面200・一覧API200・未認証の接続/依頼401を確認済みです。2026-11-22に公開版156へ更新し、応答確認済みの172件を掲載しました。本人承認の掲載担当を設定し、公開環境の390px画面で読み取り専用Agent 1件の接続→依頼→成果受領→切断後の成果保持を確認済みです。172件すべての実行成功を保証する数ではありません。`npm run noah:check:domain` で公開側を確認できます。2026-11-22の公開版163では、本人承認のAgentboardアカウント1件の外部登録→暗号化キー保存→認証付き実行→成果保持まで確認しました。本人から実スマホでAgentの実行と成果を開けたとの回答も得ています。100人分の合成試験は通過していますが、本番100人の同時利用を保証するものではありません。

以下の動画は、従来のMac向けカタログで「CowAgent」を選ぶ操作記録です。従来のカタログは公開を終了しました。Runnerの接続承認には現在も [Macを接続する](https://avoado.si/noah/mac/connect) を使います。記録動画は開発履歴として保持しています。スマホ向けの主導線はAgentの接続・依頼・成果受領で、Macを選ぶ操作は不要です。

<a href="https://avoado.si/noah/agents">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/assets/readme/noah-first-agent-poster.jpg">
    <img src="docs/assets/readme/noah-first-agent-preview.webp" alt="旧カタログでCowAgentを検索し、詳細の接続ボタンからサインイン画面へ進む18秒の操作動画" width="440">
  </picture>
</a>

**[NoahのAgent一覧](https://avoado.si/noah)**。スマホ向けは提供者のサーバーへ接続します。下の動画は従来のMac向け経路です。[Macの接続手順](#noah-mac)

現行の入口は [Agentを探す](https://avoado.si/noah) です。Mac向けガイドの公開ページは撤去済みです。

[CowAgentの操作動画（18秒）](https://raw.githubusercontent.com/iceiceice999/rock/main/docs/assets/readme/noah-first-agent.mp4) · [スマホで配布元を確かめるCM（20秒）](https://raw.githubusercontent.com/iceiceice999/rock/main/docs/assets/readme/noah-cm-phone-source.mp4) · [Macをつなぐ準備のCM（20秒）](https://raw.githubusercontent.com/iceiceice999/rock/main/docs/assets/readme/noah-cm-mac-runner.mp4) · [サロン用の投稿文](docs/noah/online-salon-trial.md)

<a name="noah-tools"></a>

<details>
<summary>Agent一覧、本人のライブラリ、セレクト・リセール</summary>

### Agent一覧と本人のライブラリ

登録済みのサービスは保存済み接続から「使う」へ進みます。画像操作で画像が届いていない仕事は「画像が未受取」と表示します。操作名は用途で表示し、元の技術名と説明は詳細へまとめます。Agent検索と絞り込みはホームの一覧で行います。登録情報と任せる範囲は人型アイコンから開き、盾・スライダー・ココナラの専用メニューは置きません。ココナラの旧入口はホームへ転送し、個別Agentは検索から開けます。`/noah/explore` は条件を保持してホームへ転送し、以前の `#timeline` からも同じ一覧を開けます。 登録情報の本文は見出しから表示し、一覧へはヘッダーのロゴで戻ります。

一覧上部は全件を標準にした一行の下線タブで、並び順と提供元は「＋」から選びます。動画付きカードは名前と短い説明を映像上に重ね、背後の明暗で文字色が反転します。本人提供予定の動画は受領後に割り当てます。

ホームでは、作者の表紙・動画・図解を使ったカードからAgentを選び、「保存」で自分のボードにまとめられます。おすすめ順には保存・フォロー・実行実績を使います。掲載元のスターや「いいね」は出典と一緒に表示します。[ピンとボードの設計](docs/noah/spec-115-pin-grid.md) · [一覧・検索・推薦の仕様](codex/tasks/140-noah-home-search.md)

「実行中」では確認待ちの仕事から開けます。仕事の詳細は受付・実行・受取の実際の状態を表示し、成果はアカウント情報・一覧カード・文章・画像に分けて表示し、元のJSONは詳細へ折りたたみます。対応する画像は実体を保持し、画像保存ボタンから対応端末の写真保存メニュー、または画像ファイルのダウンロードへ進めます。Webは写真アプリ内の保存完了までは確認しません。成果の詳細から保存・共有できます。旧 `/noah/launch` は選択Agentを保持して移動します。スマホの主導線はAgent選択→接続→依頼→成果です。従来のMac接続は専用経路に残しています。フロントと登録Agent導線は [PR #337](https://github.com/k999ln/rock/pull/337)、独立版の公開は [PR #358](https://github.com/k999ln/rock/pull/358)に記録しています。 登録画面は不足項目だけを入力し、送信情報・規約と保存再利用の説明に対する「同意して登録」で進みます。言語設定は日本語・英語・簡体字中国語・韓国語・スペイン語・アラビア語に対応し、端末言語の自動判定、手動切替、アラビア語の右から左の表示を備えます。利用者の入力や提供者の原文は翻訳しません。 最新の主要12画面と多言語UIは [PR #376](https://github.com/k999ln/rock/pull/376)に記録しています。 投稿やフォローにはサインインが必要です。[Agent一覧](https://avoado.si/noah)

<img src="docs/assets/cover-sky.gif" alt="Noahの発見と接続を表すコンセプト" width="340" />

*Noahの発見と接続を表すコンセプト。* 公開カタログは公開資料を使います。個人が登録したAgentは固定版を保存し、別の権限を持つ担当が審査してから公開版に追加します。公開審査には担当の設定、決済にはサービス接続と個別の確認が必要です。

Agent詳細では、接続と保存を間隔を空けて表示します。接続は紫の主ボタン、ボードへの保存は白地の補助ボタンです。

AgentごとにNoahで実行完了を確認した利用人数、1アカウント1票の王冠、公開コメントと返信を表示します。口コミはAgent詳細から確認できます。閲覧は登録不要、保存はブラウザ専用の権限で分離します。コメントには公開名を使います。外部単独利用や未同期の実行は人数に含めません。[評価とフィードバック](docs/services/noah-agent-feedback.md)。

Agentのコード登録時は、Spiderの静的検査→自動整理→再検査を行い、変更内容・残る確認箇所・検査できない範囲を本人の登録版に表示します。原本は保持し、新しい検知や検査不足がある変更は採用しません。Web単独はJS/TSの限定的な構文整理、固定テスト付きの修正は既存のローカル実行器を使います。秘密・個人情報候補は整理Agentへ渡さず、掲載用コピーも再検査します。自動公開・実行合格にはしません。[Agentビルドの範囲](docs/services/eve-agent-build.md#登録時のspider検査2026-11-28)。

モデル由来の攻撃への対策として、Pickle系ファイル、実行ファイルへの偽装、危険なモデル読み込み・外部コード実行設定を検知し、整理と掲載用コピーを停止する処理を追加しています。Hugging Faceから取得するGGUFは、固定版・SHA・容量に加え、取得後・キャッシュ再利用・推論直前に構造検査します。検査不能な形式は使用を止めます。未知のマルウェアやモデル内部のバックドアをすべて検出するものではありません。実装はPR #174でmainへ統合済みです。本番での有効化は未確認です。[検知範囲と限界](docs/services/eve-agent-build.md#モデル由来の攻撃の検知2026-11-29)。

開発者向けの `/noah/developers` では、ユーザーの声の整理・改善提案・承認後のリファクタリング・回帰試験・PR納品を運用パッケージとして案内します。相談・見積もりは **smash@avoado.si** へのメールで受け付け、ページから対象Agentを添えたメールを作成できます。Webの申込フォーム・受付履歴・運営一覧は廃止。価格・SLA・課金・作業自動実行は未設定です。[継続改善パッケージ](docs/services/noah-developer-maintenance.md)。

開発版では、Noahのホームで初回のガチャを引くと、自分の相棒Agentに出会えます。相棒に呼び名を教えるか、あとで決めてそのまま使えます。対応サービスへの登録画面でも同じ相棒が保存済みの項目を案内します。 相棒は自分の口調で、用意できた項目と残りを教えます。仕事を頼んだ後は、そのAgentの担当キャラクターが仕事の状態に合わせて仕草を変えます。

閲覧・検索は会員登録なし。外部Agentで登録が必要な場合は `/noah/registration` で必要項目と送信先・規約を確認し、登録Agentへ依頼できます。Agentを使う途中で必要な情報だけ追加でき、保存済みの項目は再入力せず確認・編集できます。登録シートで保存の選択・外部送信先・料金条件を確認して続けます。 Safari・Chromeに保存した情報は入力欄の自動入力候補から使えます。保存情報の取得中や読込失敗時には、同じ情報を入力し直すフォームを出しません。フォーム実行前にも入力と成果の保存、Noah中継料と提供元の未確認料金を区別して表示します。

Agentの接続にアカウントが必要な時は、`/noah/account` で「パスキーで新しく始める」と「ログイン」を最初に表示します。新規登録は最初の操作でパスキー登録を開始し、既存アカウントはパスキー・ユーザーID/パスワード・ChatGPTログインを名前で区別します。完了後は選択中のAgentと道具へ戻り、接続を続けます。入力内容はログインURLに含めません。

登録情報は `/noah/profile` から基本情報・活動プロフィール・受取口座・本人確認書類を本人専用の暗号化領域へ保存できます（受取口座と本人確認書類は、サインインした本人だけ。ブラウザだけの保存先では新しく置けず、前に置いた物の確認と削除だけできます。2026-11-23）。公開版159で提供しています。保存時に同意の版・時刻・対象を記録し、再利用の停止もできます。設定済みの登録先では、必要項目だけを選んで使い回します。Agent詳細の登録シートから元の画面を離れずに準備でき、道具ごとの「任せる／確認して実行／任せない」と全体停止をサーバーでも照合します。Agentboardの公式API登録と発行キーの暗号化保管・実行時注入を実装しています。運営が有効にした登録先だけを表示し、ブラウザ型には自作の分離ブラウザ実行基盤とスマホでの本人確認画面を実装しています。公開版163でWorkersの登録通信を修正し、Agentboardの実アカウント1件を作成して本人情報取得・成果保存まで確認しました。公開版164では確定した失敗からの再入力と以前の受付記録への復帰にも対応。応答不明の登録を再送しません。実在サービスのブラウザ登録の通し受入は未実施です。Browser Use Cloudのアカウントは不要です。実在サービスのブラウザ登録手順は未設定で、受入用の少数実行に制限しています。登録先の受付制限に対する再開時刻の表示と期限前の再送防止を追加検証中です。[登録Agentの設定・契約](docs/services/noah-registration-agent.md)。DockからのNoah起動は公開Webを直接開く[軽量アプリ](scripts/noah-web-app/README.md)に修正し、OS端末認証を通常利用の条件にしません。ブラウザ専用の保存権限は閲覧と保存済み成果の再表示に使い、Agentへ接続する時は本人アカウントを新規登録またはログインします。同じブラウザの再訪では保存先を再利用し、既存アカウントのデータを別の利用者へ移しません。外部Agent固有の登録と送信同意は、そのAgentを使う時だけ確認します。依頼受付後は同じページの進捗・成果へ進めます。登録Agentは表示中と本人確認から戻った時に同じ登録の状態だけを読み直します。外部登録の本番受入はAgentboardの公式API方式を、旧本人アカウントとPixelのブラウザ保存で個別に確認しています。実行中停止・別利用者・別Macの本番受入、任意サービスへの登録は未完了です。現在の受入範囲と残件は[Noah単体ローンチ](codex/tasks/71-noah-standalone-launch.md)を参照してください。

公開170から、ブラウザタブには背景透過の正式花形ロゴを使います。

公開173では登録済みAgentの再登録を避け、画像が届いていない依頼を未受取と表示します。用途が分かる操作名とホーム/タイムラインの切替も修正。171の収集機能を保持しています。全体verify（4,844成功・4skip）と公開ブラウザの一周を確認し、Pixelの操作接続はADBで復旧しました。本人の最新指示により、会員登録・ログインを不要にするブラウザ専用の保存権限と自動開始を実装しました。公開179で会員登録なしの利用開始と公開APIの接続→依頼→成果再表示を確認しました。Pixel 10の実機でも、Noahへの会員登録なしにTiplineの接続→検索依頼→成果5件の受取→保存から再表示まで確認しました。同じPixelのブラウザからAgentboardへ新規登録し、発行キーを入力せずに接続・本人情報取得・成果の保存と再表示まで確認しました。本番の独立ブラウザ権限100個・400要求（同時5人）の受付と所有者分離も成功。任意サービスの登録、実機ギャラリー保存、100人同時の外部実行は未受入です。eSIMは未発行で、[導入先・費用と確認事項](docs/esim/noah-pilot-rfq.md)を確認してから進めます（[PR #377](https://github.com/k999ln/rock/pull/377)）。

Agentの成果データは[保存した成果を見る](https://avoado.si/noah/saved?tab=results)から仕事を選んで開きます。旧入口の `/noah/data` と `/noah/data/saved` もこの一覧へ転送されます。Webに保存済みのNoah実行成果を本人のWorkから読み、本人が選択・同意した成果だけを運営の品質確認・不具合調査へ提供します。撤回は運営向けの写しを削除し、元の仕事を削除した後でも本人の提供履歴から取り消せます。実装は [PR #334](https://github.com/k999ln/rock/pull/334)、配備状況は [PR #358](https://github.com/k999ln/rock/pull/358)。本人が成果を取得・提供する本番通し受入は未完了です。[範囲と提供条件](docs/services/noah-result-data.md)。

### 本人用セレクト・リセール

[本人用の収益業務パック](toolkits/noah-revenue-pack/README.md)は、公開MIT定義を使った商品設計・納品サンプル・提案書の3担当を順番に実行します。Mac版の順序管理とWork保存は本人の端末で行い、推論にはeSIM不要の無料クラウドを使います。無料枠を待機し、応答不明時は停止、有料切替はありません。接続済みAndroidからWi-Fi ADB経由で依頼・進捗・成果・停止を操作できます。[Macを使わないクラウド版](services/noah-revenue-runtime/README.md)では、本人用保存先への下書きの保存まで実測しました。品質と実受注は今後の確認対象です。[範囲と検証条件](docs/services/noah-revenue-pack.md)。

ストリート、アーカイブ、オブジェの3担当が、候補・採算・共有予算・在庫・出品原稿・収支を扱います。Webの公開受付は終了しています。手元では、次のCLIデモを外部通信なしで試せます。

```sh
npm --prefix toolkits/noah-resale-agent run demo
```

初期予算は0です。実購入・実出品にはAPI利用権、接続設定、予算、具体的条件を確認した記録が必要です。WebはD1、CLIはSQLiteに保存します。入金同期と無人運用は未検証です。[CLIの使い方](toolkits/noah-resale-agent/README.md) · [実行・停止・照合の仕様](docs/services/noah-select-resale.md)

</details>

収益系Agentを運用した人は、[マイAgentの保存した成果](https://avoado.si/noah/my?view=saved&tab=results)から仕事を選んで「この仕事の収益明細」を開けます。成果承認、入金、費用、作者の20%の確定状況を、その仕事について確認できます。[根拠と計算方法](docs/services/eve-si.md#マイagentで開く仕事の収益明細)。

相談と紹介案件の運営を組み合わせるAgentは、[Noahアフィリエイトキット](toolkits/noah-affiliate-agents/README.md)で作成できます。相談用・本人用のソースZIPと、提供者サーバー用MCPを用意しています。法人向けの①は、会員登録不要の[si導入準備票](https://noah-business-si.mr-kirin999.workers.dev/)と、集客計画・ASP承認・支払・銀行明細照合・費用の運営台帳を提供します。[運営手順](toolkits/noah-affiliate-agents/BUSINESS.md)。提携済み法人研修の正式広告を登録済みブログに掲載し、対象相談からその記事へ案内します。広告タグは原文のまま保持し、Noah自体の媒体承認や個別相談への成果帰属を推測しません。自社Webの記事公開・相談処理・記録済み実績の点検は継続実行器で動かします。認証済みChromeからASP注文・承認・支払の単発取得と件数記録に対応し、取得期限切れを表示します。ASPの継続取得・銀行の読取接続・実入金の通し確認は未受入で、一連の自動化は未完了です。 収集Agent一覧と提携済み案件の用途照合、完全取得世代の保存、公開条件の定期再確認は[組み合わせ運営](toolkits/noah-affiliate-agents/COMBINATIONS.md)へ統合しています。外部候補は動作・媒体証拠が揃うまで公開せず、自社の稼働先とも区別します。Sites206で共通の「使う」から相談票の作成・保存・再読込を確認済みです。15分の自動再判定を実測し、ASPの6時間取得と提携索引の毎日更新を設定しています。Chromeの利用可能性に依存する継続取得の次回成功と、実承認・入金は未受入です。詳しい記録はtask101を参照してください。

[サービスとAgentの組み合わせ](https://avoado.si/noah/combinations)では、公式の対応関係を確認した3件の準備ガイドを公開しています。組み合わせ候補の作成・条件判定・準備票・許可済み紹介・実成果の承認追跡を同じ処理で扱います。[追加と運営の手順](toolkits/noah-affiliate-agents/COMBINATIONS.md)。金融案件の提携・媒体・正式リンクは未受入のため紹介停止中。15分の条件点検は稼働、6時間のChrome読取は設定済みですが、初回は認証切れで未取得です。

公開サイト診断と紹介の組み合わせとして、WordPress保守相談とEC制作準備をNoahで公開しています。管理許可とURL公開送信への同意を確認して無料の外部診断を実行し、希望に合う場合だけ正式広告リンクのある登録済みブログへ案内します。スマホ幅で診断本文・準備事項の表示、成果保存、再読み込みと保存一覧からの再表示を確認しました。掲載条件は15分ごと、実成果・承認はMac/Chromeによる6時間ごとの取得対象です。媒体の実成果集計とNoah個別利用への帰属を分け、現在の実注文・承認は0件、銀行入金の照合は未受入です。[仕様と条件](docs/services/noah-site-diagnostics.md)。 既存の集客記事2本は相談前チェックリストと対象Agentへの直接入口を備え、自社Xでも紹介しています。入口は経路別の遷移要求を匿名集計し、6時間の運用で流入・診断・媒体の申込/承認を別々に確認して改善します。実顧客の獲得や承認の発生は未確認です。

<details>
<summary>Noahの画面・接続・Toolのコード</summary>

| コード | 内容 |
| --- | --- |
| [app/noah/](app/noah/) / [components/noah-pin-home.tsx](components/noah-pin-home.tsx) | 公開Agent一覧と機能画面 |
| [限定共有](app/noah/invites/)、[送信履歴](app/noah/outbox/)、[利用状況](app/noah/usage/) | 登録Agentの招待を受け取る、送信内容を確認する、提供したAgentの利用記録を読む。外部Agentからの[利用報告の手順](toolkits/noah-agent-client/README.md) |
| [lib/noah-surface.ts](lib/noah-surface.ts) | 公開側とMac側の遷移 |
| [services/sky-web/noah-page-routes.mjs](services/sky-web/noah-page-routes.mjs) | 現行URLと互換URLの対応 |
| [Mac API接続](scripts/noah-local-api.mjs) / [コード取得](scripts/noah-source-bytes.mjs) | 既存機能で共有する通信・容量照合。本人・招待・公開版の条件は各経路で保持 |
| [Tool詳細設計](docs/sky-tools-complete-design.md) | 入出力・権限・保存・失敗・復旧・受入 |

</details>

<a name="architecture"></a>

## 部屋、Mac、外部サービスのつながり

**Noah** でAgentを選び、**Eve** で依頼や成果を扱います。どちらも **RockstarOS** の本人確認・権限・予算・保存を使います。選んだAgentに応じて、本人のMacのRunnerまたは対応する提供元に依頼を送ります。[全体の設計と各層の役割](docs/structure/00-overview.md)

```mermaid
flowchart LR
  B[スマホ・PCのブラウザ] --> N[Noah：Agentを選ぶ・つなぐ]
  B --> E[Eve：依頼・仕事・成果]
  M[miiのマイク・空間表示] -. 開発中 .-> E
  N --> R
  E --> R[RockstarOS：本人・権限・予算・成果の保存]
  R <-->|接続・実行・停止| L[本人のMac：Noah Runner]
  R -->|対応するAgentで接続・依頼| A[外部サービス：提供者のAgent]
```

<details>
<summary>製品ごとの入口と開発状況</summary>

| 製品 | 役割 | 入口・現在の範囲 |
| --- | --- | --- |
| Noah | miiへ進む最小構成。Agentを集める・つなげる・載せる | [avoado.si/noah](https://avoado.si/noah)。検索・接続・依頼・成果の保存と再表示 |
| Eve | 依頼、担当設定、仕事、成果、停止、使用量の確認 | [avoado.si/os/eve](https://avoado.si/os/eve)。実行には本人確認と対象Toolの接続・権限が必要 |
| RockstarOS 1.0 | 本人性、権限、予算、仕事の状態、保存・復旧を共有するruntime | Developer Preview。Web、Linux/QEMU、Android/機種別OSを別々に受入 |
| mii | 声・手・表示・センサーを共通の仕事へつなぐ空間端末 | [avocadomini.si](https://avocadomini.si)。設計・ソフト試作段階 |

</details>

<a name="noah-mac"></a>

## 選んだAgentを、自分のMacで動かす

最初の実行先は本人のApple Silicon Macです。Runnerを入れ、使っているブラウザのNoahとMacを結ぶと、NoahでAgentへの依頼、成果の確認、停止に進めます。Macの接続に新しい会員登録は不要です。専用画面の実行はMac内のLinux環境を使います。macOS・Windows用アプリの操作は未対応です。

[ココナラの詳細](https://avoado.si/noah/tools/coconala)はNoahのタイムラインから開けます。依頼例と使い方を確認してから、応募前チェックと案件管理を使えます。

[DaisukeのココナラAgent](https://avoado.si/noah/coconala/agent) はMacで公開案件を探し、選んだ理由と提案の下書きをNoahに表示します。Noahから停止できます。

Mac側のココナラ用ツールには、専用Chromeで返信・応募・添付付き納品を行い、受付番号で結果を確かめる機能があります。[初回ログインと使い方](toolkits/noah-coconala/README.md)


![NoahのMac接続画面。RunnerのダウンロードからMacの登録までが中央に並ぶ](docs/assets/readme/noah-mac-handoff.png)

*Web版のMac接続画面。中央にRunnerの入手先と、Macを承認する手順が並びます。* （過去の画面。Mac専用ページは撤去済み）

<details>
<summary>Macの導入・実行・停止コマンドを開く</summary>

**現行の入口**　[Agentを探す](https://avoado.si/noah)　·　[Mac用Noahの導入手順](https://avoado.si/noah/devices#mac)　·　**対象**　Apple Silicon Mac

1. 接続画面で「Mac用Noahをダウンロード」を選び、ZIPを展開して `Install.command` を開きます。
2. ターミナルで次のコマンドを順に使います。`noah doctor` の診断で不足したものがあれば、接続画面の導入手順を確認します。`noah pair` で表示されたURLを普段Noahを使っているブラウザで開き、コードと端末名を確認してこのMacを承認します。接続先は `/noah/mac/connect` です。

```sh
noah doctor
noah pair
noah start
```

### 仕事を実行し、成果を確認して停止する

[実行対応のAgentを探す](https://avoado.si/noah)からAgentを選びます。「実行中」から「仕事の詳細を開く」を選ぶと、その仕事の進捗を確認し、実行中は停止を依頼できます。完了後は同じブラウザで成果を読み直し、Agentが返したファイルを保存できます。調査・紹介だけのAgentは、接続・実行済みとは扱いません。

実行器全体を止めるには `noah stop` を使います。回線が切れた仕事は自動で再実行されません。再接続したら `noah receipts` で同じ仕事の報告を照合できます。

```sh
noah stop
noah status
noah receipts
```

</details>

<a name="noah-public"></a>

## スマホから頼んで、成果を受け取る

スマホ向けの公開版では、利用者がブラウザでAgentを選び、提供者のサーバーが処理を引き受ける設計です。「接続」を押し、入力を送り、成果を開き、使い終わったら接続を切る。公開版でこの一周を確認したAgentと端末は、[開発状況](#status)から確認できます。

<details>
<summary>スマホでの操作と、手元で試せる検索例</summary>

1. **選ぶ。** カードを開き、提供者と「入力はどこへ送られるか」を読みます。
2. **つなぐ。** 「接続」を押します。サインインが必要な場合は、認証後に同じ操作へ戻ります。
3. **頼む。** 道具を選び、必要な項目だけを埋めます。初回に確認が必要な道具は、送る内容を確かめてから依頼します。
4. **受け取って切る。** 仕事の一覧から成果を開きます。使い終えたAgentとの接続を切った後も成果は残ります。

### 入力が成果になる例

参照試験の検索用Tool `lookup` に、検索語 `mizan` と上限 `５` を入力すると、上限は数値に直して次の形で渡されます。

```json
{"name": "lookup", "arguments": {"query": "mizan", "limit": 5}}
```

この試験の接続先が返す表示は「mizan は 3 件」と「（画像 1 件）」です。手元で次を実行すると、外部に入力を送らずに同じ例を確認できます。

```sh
node --experimental-strip-types --test docs/design-validation/noah/noah-loop.test.mjs
```

次の受入では、初めての利用者が自分のスマホで一周できるかを確かめます。[公開までに作る順番](docs/noah/mvp-launch.md) · [各機能の仕様書](docs/noah/README.md)

</details>

<details>
<summary>公開版の作りと各段階の検証記録（MVP L1〜L9）</summary>

タイガーのゲームはオフライン時だけ表示します。オンラインの読み込みは小さなスピナーで知らせ、一覧の続きを取得する間も表示済みのカードを保持します。詳細では取得済みの公開IDを引き継ぎ、口コミ用の同じAgentの再検索を省きます。

以下のMVP各段階には当時の画面名やURLが含まれます。旧一覧の `/noah/ready` は現在 [Agent一覧](https://avoado.si/noah?tab=ready) へ転送されます。

開発時は `npm run noah:screenless:check` で、固定Agent・登録コード・VMの起動引数を検査します。画面・音・hostファイルへアクセスする変更を通常の `npm run verify` で検出します。画面を閉じた後の成果保存はローカルDBの回帰試験で確認しました。Agentの依存関係や審査済みの実行記録から、必要な画面・入力と実行先の候補を判定する関数も実装しました。受付への組み込みとMacでの4項目の実機観測は[task84](codex/tasks/84-noah-screenless-rule.md)で追跡します。

接続要件の検査・接続計画・状態遷移の純関数は `lib/noah-connect-requirements.ts` と `lib/noah-connect-plan.ts` に置いています。L2の純関数とL5の画面・APIへの接続は現mainに統合済みです。計画の計算だけでは権限や利用権は発行しません。

公式MCP台帳の取り込み・一覧・運営画面（MVP L3）は `lib/noah-intake-*.ts` と `/api/noah/intake` に実装しています。初回全件と毎時差分を再開可能な巡回で保存し、運営の画面から件数・準備の要否・取り下げを確認できます。実台帳68,964件の初回取り込みと差分巡回、合成65,000件のローカルD1受入を通過しています。本番未適用はL3作成時点の記録です。L4以降のコードも現mainに統合済みで、公開・限定受入と継続運用の残件は[進捗](project.md)に分けています。進捗は [PR #332](https://github.com/k999ln/rock/pull/332) を参照してください。

握手までの接続試験（MVP L4）は `lib/noah-mouth-mcp-remote.ts`・`lib/noah-probe.ts`・`lib/noah-intake-probe.ts` に実装しています。巡回の合図のたびに、鍵の要らない「相手のサーバー」の候補へ握手して道具の一覧を読み（道具は呼びません。定義の本文も保存しません）、通った物を「まだ誰も動かしていない」の段へ載せます。同じ接続先へは 1 時間に 1 回まで、別の接続先への転送には従いません。実在の接続先 100 件での受入は、通った 51・相手の許可が要る 35・応答しない 11（`scripts/check-noah-probe.mjs`）。本番未配備はL4作成時点の記録です。公開MCPの限定本番受入と全体の残件は[進捗](project.md)を参照してください。実装時の記録は [PR #335](https://github.com/k999ln/rock/pull/335) を参照してください。

自分のAgent・実行中・保存したものは共通メニューから開きます。PC・スマホとも右上の「… メニュー」を使い、Agent Engineeringも含む全項目をここから開きます。左側のアイコン列と常設下タブは表示しません。各ページに同じ移動用の横タブは重ねず、保存内容の絞り込みはそのまま使えます。

Noahホームは収集した紹介と接続済みの掲載情報を一つのカード一覧で表示します。ホーム上部の検索は収集済みAgentも含むカタログへ進みます。スマホの検索クリア・保存・出典・メニューは44px以上の操作範囲を持ちます。「すべて」「接続できる」「新しく見つかった」と出典で絞り込めます。同一の公開URLは一枚にまとめます。評価は元サイトのものに一本化し、カード下段のNoah内利用人数・王冠・コメントの列は表示しません。GitHubのスターやHugging Faceのいいね等は、評価元リンクと実数をカードに常時表示します。未取得値を0で埋めたり、Noahの王冠へ合算したりしません。接続確認済みは既存の接続・ボード保存へ進みます。発見した候補の詳細から、公式リリースなどの出典をEveに渡し、調査と使い方をまとめた依頼を準備できます。

Agent詳細では共有・URLコピーを利用できます。公開されているAgentだけが共有画像の対象です。ホームはAgentの共通一覧に統一し、法人向け導入準備と組み合わせガイドの告知を表示しません。独立した各ページと、スマホでの検索・接続・保存の導線は維持しています。調査カタログには出典付きのGitHub掲載候補も含み、紹介候補と動作確認済みのAgentを区別します。

Agentの継続収集はGitHub Actionsのクラウド実行を使い、Macの起動を必要としません。5分ごとの予定には遅延・欠落があるため、旧mainの手動復旧と毎時の予備実行を設定しています。24時間の鮮度維持と正本への実行先移行は確認中です。途中状態はNoahの非公開R2へ保存し、次の実行で再開します。手元での検証には `npm run noah:collect -- --watch` を使えます。公式MCP台帳・GitHub・Hugging Face・X に加え、Hacker News・npm・DockerのMCP一覧・awesome一覧・Smithery（鍵がある時）からも集め（task 121）、頁位置・待機・握手の記録を保存して再開します。`--publish https://avoado.si` と掲載キーの設定で 公開トップ `/noah` と `/noah/agents` の紹介欄へ自動掲載します。開いている画面も60秒ごとに読み直します。現在のホームは同じ一覧で続きを読み込み、条件クリアと通信失敗時の再試行に対応します。Xの現行運用は公式APIを使わず、運営のCodexによる読み取り経路です。GitHubのスター・Hugging Faceのいいねなども出典付きで更新し、Noah内の評価とは別に表示します。Mac常駐は停止・自動起動無効化済みで、`scripts/noah-collector-service.mjs` は手元での検証用に保持します。`--status` で状態を確認でき、接続確認済みの `work/noah-collector/import.json` は既存の掲載管理から取り込みます。候補数と接続確認済みの数は別です。利用者の端末や画面の操作は不要です。紹介は「新しく使いやすい順」（出た時・話題の数・スマホから押すだけで動くか）に並び、カードに動かし方を出します。握手の済んだ物は収集機が1日400系列まで一覧へ自動で入れます。X・Reddit・Blueskyは運営のCodexが読んだリンクを `scripts/noah-collector-social.mjs` で受け取ります。task 125 で、GitHub の Agent の道具（複数の Agent の連携・Claude Code・Codex）と、前からある repo の急な伸び、Product Hunt も読むようにしました。X の日次巡回では、配布元まで読んだ日本語の紹介を `data/noah-scout/leads.json` に足す PR を出します。main に入った紹介はクラウドの収集機が「Noahが読んだ」に掲載します。最初の1件は Switch です。運営の Mac に掲載キーは不要です。アカウント運用と7日間の継続掲載は未確認です（まとめ役は `data/noah-scout-curators.json`）。[運用と範囲](docs/services/noah-agent-collection.md)。

つなぐ（MVP L5）は、表・API を `lib/noah-connect.ts`・`lib/noah-connect-source.ts`・`lib/noah-connect-plan-api.ts`・`lib/noah-user-handshake.ts` に、画面を `/noah/ready`（すぐ使える Agent の一覧）と `/noah/ready/agent`（詳細）に実装しています。一覧のカードの「接続」を 1 回押すと「頼む」に変わり、詳細には、送り先（入力が送られる接続先）・道具の一覧・「切る」が出ます。未サインインの人が押した時は、サインインから戻った画面が、押し直さずに続けます。入口は「Agentを探す」の一番上に 1 つ（menu は変えていません）。画面と入口は、切り替えが開くまで、審査者にだけ出ます。計画を読む（`GET /api/noah/connect-plan`）、1 回の要求で握手まで終えてつなぐ（`POST /api/noah/connect`）、やり直す・切る、つないだ相手の道具の一覧（`GET /api/noah/connect/[id]/tools`）です。つなげるのは、一覧に載せている系列だけ。送るのは握手だけで、道具は呼びません。本人の端末では何も動きません。同じ操作の再送は握手をやり直さず、1 つの接続先へは全員合わせて 60 秒に 60 回まで、相手が「混んでいる」と返したら、その時刻まで送りません。同意した時から接続先が変わった接続は、黙って新しい相手へ送りません。道具を選んで頼むL6も現mainに統合済みです。カードと詳細には、成果が出た人の数（「n 人が利用」。1 人 1 回）も出ます。これはL5作成時の画面・サインイン仕様です。現行の会員登録不要のブラウザ本人と外部Agent登録は本節の利用案内に従います。本番未適用も当時の記録で、現mainへの統合・公開MCP/Pixelの限定受入と残件は[進捗](project.md)を参照してください。進捗は [PR #342](https://github.com/k999ln/rock/pull/342) を参照してください。

頼む（MVP L6）は、`lib/noah-ask.ts`・`lib/noah-ask-store.ts`・`lib/noah-remote-work.ts` と、詳細の画面の中（`components/noah-ask.tsx`・`components/noah-work-list.tsx`）に実装しています。つないだ相手の道具を選び、入力欄を埋めて「頼む」を押すと、相手のサーバーで道具が 1 回動き、成果が Work に残ります（`POST /api/noah/ask`。応答を返した後に続けるので、画面を閉じても進みます）。呼ぶ前に、その道具の定義が、本人が入力欄を開いた時と同じ事を確かめます。読み取りだけと宣言されていない道具は、最初の 1 回、入力の一覧を見せて、確かめてから送ります。失敗しても呼び直しません。止めた後に届いた成果は採りません。相手が返した内容を Noah は確かめていないので、Work は確認待ちのまま・費用は 0 です。動かした Agent は、一覧の「動いた」の段に移ります。手元の D1 での受入は `scripts/check-noah-ask.mjs`（相手は合成の物で、外へは通信しません）。成果は、Agent の詳細の「仕事」のほか、「実行中」（接続したAgentの仕事）と「成果データ」（接続したAgentの成果）にも、Agent をまたいで出ます。成果データの書き出し・運営への提供と、1 文で頼む機能は、まだです。この本番未適用の記述はL6作成時点のものです。公開版154以降の適用記録と、その後の公開MCPでの成果保存・再表示の限定本番受入は[進捗](project.md)を参照してください。進捗は [PR #344](https://github.com/k999ln/rock/pull/344) を参照してください。

見回りを保つ（MVP L7）は、`lib/noah-sweep.ts` に実装しています。巡回の合図のたびに、終わりに、途中で落ちた依頼・始まらなかった依頼・つなぐ途中で止まった接続を片付けます（相手のサーバーへは、何も送りません）。道具を呼ぶ直前に、依頼へ「相手へ送る」の印を付けるので、実行の場が落ちた時、相手へ送る前なら「途中で止まりました。相手のサーバーへは、送っていません。もう一度頼んでください。」、送った後なら「結果を確かめられませんでした。相手のサーバーで実行されたかは分かりません。」と、分けて出します。取り直して、呼び直す事はしません。運営の画面には、「つながると確かめた数」（動いた・握手まで・本人の Mac で動かす物）が出ます。握手が 2 回続けて通らない相手を一覧から外す所と、同じ接続先への握手を 1 時間に 1 回までにする所は、L4 から入っています。手元の D1 での受入は `scripts/check-noah-patrol.mjs`（相手は合成の物で、外へは通信しません）。本番適用なしはL7作成時点の記録です。現mainにコードを統合済みで、継続本番受入は別途確認します。進捗は [PR #345](https://github.com/k999ln/rock/pull/345) を参照してください。

出すための運用（MVP L8）は、`lib/noah-launch-status.ts`・`lib/noah-bot-notice.ts` と、運営の画面（`/noah/review` の「取り込み」の節）・使い方の頁（`/noah/help`）に実装しています。運営の画面には「見張る数」が出ます: 切り替えの状態、台帳の巡回が止まっていないか、まだ握手していない数（0 になったら、最初の 1 巡が終わっています）、握手の結果、同じ接続先へ 1 時間に 2 回以上握手していないか、直近 24 時間と 7 日の接続と依頼の数、失敗の多い接続先。出すのは数だけで、本人の ID・依頼の中身は出しません（接続先の名前を出すのは、依頼が 5 件以上あり、失敗がある物だけ）。使い方の頁には、外の道具・Agent を提供している方への説明（名乗り・送る物・回数・止め方）の節 `#bot` があり、取り下げ・報告の窓口は **smash@avoado.si** です（2026-11-21 に本人が決めました。宛先は `lib/noah-bot-notice.ts` の 1 行）。一覧と詳細の下の「報告・取り下げの申し出」から、この節へ進めます。巡回を起こす専用の Worker の配備・止め方・鍵の替え方は [services/noah-patrol-wake/README.md](services/noah-patrol-wake/README.md)、切り替えと戻し方は [docs/noah/spec-97-launch-ops.md](docs/noah/spec-97-launch-ops.md) です。本番未適用はL8作成時点の記録です。公開版154以降の適用・公開記録は[進捗](project.md)を参照し、G4〜G6の全体受入は未確認として管理します。進捗は [PR #346](https://github.com/k999ln/rock/pull/346) を参照してください。

受入（MVP L9）は、スマホだけの一周の自動試験 `tests/noah-phone-loop.test.mjs`（取り込む → 見つける → 接続 → 道具 → 頼む → 受け取る → 切る を、画面が呼ぶのと同じ入口だけで通します。相手は合成の物で、外へは通信しません）と、画面の決まりの試験（`tests/noah-ready-ui.test.mjs`。画面を覆う部品が無い・提供者の文は字のまま・画面に出さない言葉が無い、を一周の全部の段で見ます）です。実機の確かめの表（[docs/noah/spec-90-phone-only-loop.md](docs/noah/spec-90-phone-only-loop.md) の 5 章）は、手元の開発サーバーと幅 390 のブラウザで通し、結果を 9.4 に書いてあります。公開MCPの本番一周とPixelの登録→成果再表示は限定確認済みです。**この仕様表1〜13を同一候補で全て通した受入は未確認です。** この通しで、「切る」と、受け取った成果が画面から読めなくなる所を見つけて、直しました: Agent の詳細の「仕事」は、つないでいない時・切った後も、その Agent への前の依頼と成果を出します。進捗は [PR #347](https://github.com/k999ln/rock/pull/347) を参照してください。

棚（task 110）は、`lib/noah-shelf.ts`・`lib/noah-shelf-store.ts`・`lib/noah-shelf-api.ts` と、`/noah/ready` の一番上の段（`components/noah-shelf.tsx`）・運営の画面の「棚」の節（`components/noah-shelf-review.tsx`）に実装しています。7 万件から選ばせずに、「稼ぐ・仕事を省く」「教育」「暮らし」の 3 段に、1 つの仕事を最後までやるカードを並べます。並びは学習なしの運営の順で、載るのは、運営が自分で動かして成果を確かめた、今動く相手のサーバーの道具のカードだけです（相手が止まる・道具が変わると、次の握手の後に外れ、運営の画面に理由が出ます）。カードを押すと、その道具を選んだ状態で詳細が開きます。表は migration 0050（`noah_packages`・`noah_package_steps`）。最初の 12 枚の案はローンチの範囲の外なので、別に、実在の Agent の道具を実際に呼んで確かめた 17 枚の下書き（`data/noah-shelf-first-cards.json`。運営の画面の「カードを置く」へそのまま貼る）を用意しました。運営が本番で 1 回ずつ動かして「確かめた」を押すと棚に出ます（`docs/noah/spec-110-shelf.md` の 18 章）。本番への適用・配備・切り替え（`NOAH_SHELF_PUBLIC`）はしていません。設計は `docs/noah/spec-110-shelf.md`。

300 人の試行（task 114）は、`lib/noah-trial.ts`・`lib/noah-trial-api.ts` と、入口（`/noah/ready` と詳細の `?via=<札>`）・カードの詳細の下の本人の報告・運営の画面の「試行」の節に実装しています。経路の札は運営が登録した物だけを受け付け、本人 1 人につき入口は 1 行です。運営の画面に、段（30 → 100 → 300）ごとの 4 つの数と割合、次へ進むのに足りない条件、経路ごとの数、カードごとの報告の合計が出ます（5 人未満の経路とカードは出しません）。本人の報告は任意で、4 つの数（出品したか・売れた件数・手取り・掛けた分）だけ。金額は約束せず、5 人以上の測った合計だけを出します。表は migration 0051。本番への適用・配備・切り替え（`NOAH_TRIAL_OPEN`）と、投稿・動画・人への連絡はしていません。設計は `docs/noah/trial-300.md`。

棚の並び（task 111）は、学習なしで、数えた実績だけを使います（切り替え `NOAH_SHELF_RANK` が開いている時）。見込み ＝ つながる率 × 成果が返る率 × 検収に通る率 × また使う率（控えめな見積り `(当たり+1)÷(全体+2)`、5 人未満の実績は使わない）。5 枚に 1 枚は実績の無いカードを試しに出し、同じ領域を 3 枚続けません。実績は、巡回の合図の中で 1 日 1 回、直近 90 日を数え直します（`lib/noah-shelf-store.ts` の `rollup`）。カードに「成果が返った割合・また使った人・最初の成果までの時間」を出し、サインインした本人は「表示しない」を押せます。見せた記録（切り替え `NOAH_SHELF_SEEN`）は、全員を合わせた日・カード・位置の区分の数と、履歴の利用に同意した本人の分だけで、履歴を消すと消えます。棚のカードは、タイムライン（`/noah`）にも「Noah の棚」として流れます。表は migration 0052。本番への適用・配備・切り替えはしていません。

つなげる数（task 113）は、無料 6・有料 50 を、カードの数で数えます（同じカードの中の接続は 1）。7 枚目は「無料でつなげるのは 6 個までです。使っていないものを切ると、空きができます。」（409）で、もうつないである物は切りません。「つながっているもの」の見出しに「6 個のうち 4 個」が出ます。どの利用権を有料と見るか（値段・月額に含めるか）は本人が決めるまで置いていないので（`lib/noah-plan.ts`）、切り替え `NOAH_PLAN_LIMITS` を開けても、今は全員 50 のままです。表は migration 0053。本番への適用・配備・切り替えはしていません。

</details>

<a name="rockstaros"></a>

## RockstarOSが仕事と端末をつなぐ

スマホ向けの標準導入は、**手持ちのiPhone・Androidに専用eSIMを追加し、avokadoの管理クラウドで自分が選んだAgentに仕事を頼み、利用量と従量料金を仕事ごとに確かめる**設計です。掲載された外部Agentでは、送信データ・権限・料金条件を確認して提供元指定のクラウドを選べます。独立した[公開Noah](https://avoado.si/noah)はWi-Fiや主SIMでも試せます。配給では運営Dockが品物と受取人を指定し、本人のスマホに受取内容が届きます。

Eveに頼んだ仕事を別の画面で開くために、RockstarOSは本人のアカウントに権限・予算・仕事・成果を結び付けます。部屋のHub、Web、機種別OSで共有するのはこの仕組みです。端末ごとの入力・表示・更新・復旧は個別に検証します。

<details>
<summary>RockstarOS 1.0の対応端末と次の実機試験</summary>

**配布段階**　Developer Preview　·　**内部識別子**　`dev.rock`

| 対象 | 現在の範囲 | 次の受入 |
| --- | --- | --- |
| Web / 既存OS client | Eve・Noahと共通の仕事・保存・権限の実装 | 本人アカウント、外部Tool、別端末引継ぎの同条件確認 |
| Linux / QEMU | 独立したDeveloper Preview系列 | 配布する同一artifactの導入・保存・再起動・復旧 |
| Pixel 10 GL066 / frankel | Android clientと機種別OS準備 | 現候補での接続・復旧、正式署名、全OS build、flashと同一image受入 |
| mii | 共通runtimeへ接続するprofileと設計 | 実機の入出力・電源・停止・保存・復旧 |

端末内モデルの出力を外部操作に使う際も、実行先の権限と本人の承認を確認します。[native OS](systems/rock-star-os/README.md) · [Androidとnativeの区分](docs/native-os-integration.md) · [対応機種](docs/device-support-architecture.md) · [リリース条件](docs/release-minimum-gates.md) · [モデルの評価](docs/llm-evaluation-architecture.md)

</details>

<a name="esim"></a>

<details>
<summary>専用eSIMでクラウドを使い始める手順と使用料金</summary>

収益用途では、eSIMから本人のクラウドの仕事場へ入り、選んだ仕事を継続し、確定した本人の分を受け取る[統合案](docs/services/noah-own-device.md#esimと継続収益の統合案)を設計しています。利用者の先払いなしを成立させる初期回線費・運営予算の負担条件、平均受取額と継続率の集計を整理しました。料金案の採用、実回線・実収益・分配の受入は未完了です。

目指す体験は、eSIM接続と本人・利用権の確認で、本人専用の非公開クラウドが使えることです。閉域接続、暗号化、利用者別の隔離を組み合わせます。犯罪の具体的な兆候への協力は、人の確認と法的手続きを経た必要最小限の情報提供とし、安全確認・提供条件を利用者に明示します。provider・対象国・警察等との提携・運用条件は未確定です。[接続と安全確認の設計](docs/structure/03-esim.md#8-esimで開く本人専用クラウド2026-11-25本人確定)。

ホームの専用クラウド入口は「eSIM専用クラウド（準備中）」「接続状況を確認」と表示します。`/connect`で提供状況を案内し、`/api/noah/cloud-work`は認証・回線照合が通った場合だけ本人の仕事へ進めます。模擬回線での検証と、事業者の実回線・iPhone／Android開通・実行から請求までの未完了の受入を区別します。公開NoahはWi-Fi・普段のSIMから利用できます。参加型計算では、運営が専用クラウドで依頼・権限・割当・停止・検収を管理し、Agentの仕事は各利用者の対応端末が計算します。他の利用者の端末には、依頼者・提供者がともに許可した工程だけを渡します。[参加型計算の設計](docs/services/noah-shared-compute.md)

手持ちのスマホに専用eSIMを追加し、普段のWi-FiやSIMを使い続けながら、RockstarOSの通信だけを専用回線へ流すことを目指しています。パッケージの操作や成果の取得には、本人の専用回線を通ることが条件です。eSIMを配るだけで自動的に振り分ける方法は、一般のiPhone・Androidでは確認できていません。対応機種・事業者と実機での検証が必要です。[端末別の自動振り分けの条件](docs/structure/03-esim.md#普段の回線を変えずに使う条件)

一般のAgentでは、最初に使いたいパッケージを選びます。カード上で仕事内容・実行予定・使うデータ・料金上限を確認して開始します。スマホを閉じた後も承認した予定をNoahのクラウドで実行し、必要なときに結果・使用額・停止を開ける設計です。実回線の発行、実機での導入、一般Agentのクラウド実行と本番請求は受入前です。[eSIMから成果が届くまでのクラウド構成図](docs/services/noah-own-device.md#クラウドで依頼して受け取るまで) · [eSIMの初回設定](docs/structure/03-esim.md#esimから最初の仕事まで) · [料金と使用量](docs/sky-billing.md) · [導入試作](toolkits/esim-bootstrap/README.md)

現在の試作では、設定を閉じた後はNoahの「登録情報 → 購入履歴・eSIM設定」から再開し、端末利用権の確認後にAgent一覧へ進みます。「Agentの利用記録」は仕事ごとの履歴、「クラウドの使用額・請求明細」は専用クラウド契約の基本月額・確定使用料・予約中の金額・月別の請求を表示します。[設定を閉じた後の案内と請求](docs/structure/03-esim.md#設定を閉じた後の案内と請求)


配給を受け取る人は、最初にNoahの模擬専用回線で配送先を登録します。運営がDockで入荷と割当を記録すると、画面を閉じていてもAgentが本人向けのお知らせを作ります。届いたら「受け取りました」を押します。[Macで両方の画面を試す](toolkits/esim-bootstrap/README.md#noah-free-trial)

同じ模擬専用回線の「クラウドでAgentを使う」から、文章を渡して他のアプリに戻れます。提供元の専用クラウド・登録済みの接続先・Noahクラウドを別々のローカルWorkerで試せます。結果が届くまでサーバーが同じ依頼を照会し、仕事ごとに成果・未達・未確認を表示します。

スマホのeSIMと、miiのHub・専用端末・車のeSIMは、入るデータは同じ種類でも、できることが違います。ふつうのスマホは、データ通信に同時に使える回線が1本だけです（Appleの説明「one cellular data network at a time」）。そのため「RockstarOSの通信だけを専用回線へ流す」は、機種と事業者ごとに実機で確かめてから案内します。OS本体とAgentはSIMに入りません。[2種類のeSIMの違い](docs/structure/03-esim.md#0-載せる先と回線の型2026-11-21) · [自社クラウドの設計](docs/compute-placement.md)

N1のSIM確認APIは、SORACOM Endorseの署名済みトークンを検証し、本人（このブラウザの保存権限、または端末の接続）とSIMの紐付けと照合を行います。照合できない場合は、SIMで確かめたことにはしません。[SIM確認APIの設定と使い方](codex/tasks/102-sim-proof-endorse.md)

iPhone・iPadでは、対象注文の購入履歴から `/connect` へ進み、iOS 17.4以降の導入リンクまたはQRコードを使います。導入後はSafariで `/connect/done` を開き、Eveをホーム画面に追加できます。iPhone実機確認は未実施です。


</details>

<a name="status"></a>

## 今どこまで動くか

2026年11月26日照合。公開第258版のAgent詳細では、表紙の上にヘッダーが重なり、左上のNöahロゴから一覧に戻れます。dotsyの詳細でこの操作を本番確認しています。[第258版の公開記録](https://github.com/iceiceice999/rock/pull/102)

| 対象 | 実装・確認できた範囲 | 次に確かめること |
| --- | --- | --- |
| Noahのストア | スマホもPCも、検索と一つのAgent一覧から選ぶ。右上の「… メニュー」からAgent Engineering・実行中・保存した成果を開く。第256版の本番で、スクロールによりスマホ幅390pxで20→40件、PC幅1280pxで20→40→60件を表示した。[本番の操作記録](https://github.com/iceiceice999/rock/pull/99) | 初めて使う人が検索から自分の仕事の成果までたどり着けるかを測る |
| スマホでの実行・保存 | 6言語のUIに対応。Pixelの実機でAgentboardの公式APIへの新規登録、認証付き実行、成果の保存と再表示を確認。本番ではブラウザの保存先100個を用意し、同時5人・計400要求の受付と保存先の分離を確認した。[Pixelの記録](codex/tasks/100-noah-standalone-ui.md#pixel-203-acceptance) | 任意の外部サイトでのブラウザ登録、複数利用者による本番の同時実行。Memoryの修正は実行用Workerへの配備と匿名スマホでの成果再表示を確認する。[Memoryの修正](https://github.com/iceiceice999/rock/pull/95) |
| EveでAgentを作る | ストアの「Agent Engineering」で目的を相談し、複数のAgentをどう組み合わせるか提案を受けて保存できる。試運転・外部接続・掲載申請へ進める。[設計と受入](codex/tasks/130-eve-si-agent-engineering.md) | 各組み合わせで、本人の目的または収益案件の成果地点まで実行し、結果を検収する |
| 収益系Agent | 仕事の成果画面で、承認額・入金額・最終費用・作者分を別々に表示する。別の作者の取り分は、入金と最終費用がそろうまで未確定。そろった時点で、費用を引いた正の差額の20%（円未満切り捨て、赤字なら0円）が確定する。本人用の収益業務パックでは、クラウドで3担当を3回動かし、同じ入力で確認用の下書きを計9件保存した。3回とも担当ごとの本文は同じだった。[収益明細の仕様](docs/services/eve-si.md) · [実行記録](codex/tasks/132-noah-revenue-pack-phone.md) | 実際に入金された本人の仕事で金額と作者分を照合する。平均手取り・定期便の配送実績は集計前 |
| 専用eSIMとクラウド | 公開NoahはWi-Fiや今のSIMで使える。模擬回線では0円申込、専用経路の照合、端末を閉じた後の成果取得を確認。第257版の導入画面は「準備中」。[公開記録](https://github.com/iceiceice999/rock/pull/91) · [eSIM設計](docs/structure/03-esim.md) | 事業者の実回線を発行し、iPhone・Androidで開通から実行・請求まで確かめる。月額800円・標準5接続・Pro 18接続は比較候補。[事業設計](docs/structure/05-business.md) |
| 本人のMac | 本人のMacでRunnerの接続承認、専用Linuxゲストでの入力・読取、成果受領・停止を確認。配布ZIPは空の保存領域からの導入まで確認した。[Macの受入](codex/tasks/71-noah-standalone-launch.md) | 別のMacで初回導入から一周し、前面アプリと入力を妨げないことを継続観測する |
| RockstarOS・mii | RockstarOS 1.0はDeveloper Preview。Webには会話・仕事・成果の共通保存処理がある。miiはR5を現行設計としてソフトを試作中。R5実機試験の完了実績は0件。製造承認は**保留中**。[共通OS](docs/structure/02-rockstaros.md) · [R5](docs/avocado-mini-r5/README.md) | 端末を替えた仕事の再開と、同一R5実機で光学・熱・電源・停止・取付・警報を確認する。V2・天井型および[部屋全体の裸眼表示](docs/mii/design/28-room-scale-si-rd.md)は比較・研究段階 |

掲載Agentの調査では、11月25日時点で「実行準備が必要」だった2,428件のうち、手元で8件、提供元で2件の成果を受け取りました。この調査で新たにNoah本番に保存できた成果は0件です。[実行経路ごとの調査台帳](docs/services/noah-cloud-agents.md#2026年11月25日の検証結果)

開発中の変更は、[Agent開発資金と定期便の設計](https://github.com/iceiceice999/rock/pull/100)と[初回売上・着金を試す手順](https://github.com/iceiceice999/rock/pull/101)の各PRで、提案内容と統合状況を確認できます。

miiの販売・予約は受け付けておらず、価格と発売日は未定です。MacのRunnerは電源が入り、ネットワークにつながっている間に動作します。 [導入と実行の仕様](docs/services/noah-standalone-launch.md) · [検証記録](codex/tasks/71-noah-standalone-launch.md) · [進捗](project.md) · [mii公式の開発状況](https://avocadomini.si/#status)

<a name="development"></a>

## 開発と検証

### この作業フォルダで始める

本人Macの作業先は`/Users/kaiya/Documents/ChatGPT/avokdo`に統合しています。VS Codeでは[avokado.code-workspace](avokado.code-workspace)を開きます。取得済み最新mainを土台にローカル作業を保持しており、mainへの取り込み・公開とは区別します。元の`avokado-main`と旧作業の復元先は[配置表](docs/structure/09-repo-layout.md#5-本人macの作業先を一本化2026-11-26)を参照してください。

複数の作業フォルダを使うときは、最初に `git status -sb` で現在のブランチと未コミットの変更を確認します。開発とPRは `iceiceice999/rock` に集約します。共通の作業方針は[GitHubのmainのREADME](https://github.com/iceiceice999/rock/blob/main/README.md)で確認できます。

リポジトリのルートで依存を入れて開発サーバーを起動し、ターミナルに表示されたURLの `/noah` または `/os/eve` を開きます。Node.js・npmと依存の指定は[package.json](package.json)と[package-lock.json](package-lock.json)にあります。

```sh
npm ci
npm run dev
```

### 変更した内容を検証する

`project:update` は進捗文書を同期します。`verify` は型、lint、テスト、設計、ビルド、ローカルAPIを検査します。本人の秘密情報は環境変数かGit外の保存先に置きます。

```sh
npm run project:update
npm run verify
```

macOSでHomebrewのOpenSSL 3を使う場合は `PATH=/opt/homebrew/opt/openssl@3/bin:$PATH npm run verify` で実行できます。DBやproviderの設定は対象機能の手順に従います。

| 作業 | 入口 |
| --- | --- |
| 製品要件・現在の名称 | [product-baseline](docs/product-baseline.md) / [名称正本](docs/structure/06-naming.md) |
| 現在の作業と設計 | [Codex task一覧](codex/tasks/00-index.md) / [文書地図](docs/README.md) |
| 分野別の実装・検証 | [workstreams](docs/workstreams/README.md) / [責任分界](docs/workstreams/00-responsibility-boundaries.md) |
| DBのschema・適用状態 | [database status](docs/database-status.md) |
| 製品全体・Tool詳細 | [design portal](docs/rockstaros-design-portal.md) / [Tool詳細](docs/sky-tools-complete-design.md) |

<!-- project-overview:start -->
更新日: 2026-11-26。現在の受入範囲と次の作業は[進捗](project.md)、全タスクは[全タスクの進捗](project.md#全taskの作業進捗)を参照してください。
<!-- project-overview:end -->

共有用のWord 3冊は公開第244版時点の記録です。以降の画面変更は[現行の画面設計](docs/structure/04-eve-noa-amc-sky.md)と[公開版の開発状況](#status)から確認できます。[事業計画書・製品仕様書・システム設計書をダウンロード](docs/README.md#共有word-3冊)

個々の変更とPRは[変更履歴](CHANGELOG.md)にあります。コードに残る `sky`・`zema` は互換性のための識別子です。公開サービス名はEveとNoahです。

ページの途中から別の項目に移るときは、GitHubのファイル上部にある「Outline」から各章や操作の見出しを選べます。[GitHubの目次の使い方](https://docs.github.com/ja/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes#auto-generated-table-of-contents-for-markdown-files)

[目次に戻る](#contents)

収集したAgentのカードはNoah内の詳細画面を開き、外部評価・出典・接続を確認できます。掲載済みの接続先は既存の接続と依頼へ、公開Spaceは確認した利用画面をNoah内へ表示します。未対応の実行先・API専用Spaceは未接続と表示し、Noah内の取込・設定へ進みます。 Agent詳細は共通の雛形で、幅いっぱいのスクリーン、Agent名と主操作、詳細、口コミ概要を一画面で見渡せる構成です。各Agentの表紙・図解を表示し、研修Agentには無音ループの動画と「プラグインを追加」を表示します。「操作の設定」の表示モードで、Agent詳細・入力欄・口コミを含むNoah全体の黒・白を切り替えられます。追加すると本人用のAgentへMCP定義を保存し、開いた先で既存の実行確認へ進めます（実装・保存確認済み、[PR #90](https://github.com/iceiceice999/rock/pull/90)。公開状況はPRに記録）。

Noahのブラウザ本人は、会員登録なしで自分専用のAgent取込と下書きの保存へ進めます。コードの保存権利確認・容量上限・本人別の分離を保ち、公開や実行の権限は別に判定します。ブラウザ本人は何人でも作れるので、ブラウザ本人を全員まとめた1日（UTC）の上限も掛けます（依頼1万・新しい接続5千・Agentの登録500・下書きのファイル1万・置くバイト数4GiB・コードの取り込み300。サインインした本人は数えません。`lib/noah-browser-quota.ts`。2026-11-23）。

確認済みの786系列は `/noah/agents/verified` で検索できます。接続条件の調査と本番の稼働状態を分け、成果受領・定義変更・失敗・確認期限を10秒ごとに表示へ反映します。すべての系列が接続済みという意味ではありません。[接続と稼働表示](docs/noah/spec-127-live-agent-families.md)・[初回本番受入](docs/noah/acceptance-127-live-agent-families.md)



開発用検証装置（本体ではない）の配線図: `python3 docs/mii/design/wiring/render-wiring.py --output output/pdf/mii-prototype-wiring.pdf`（reportlabと日本語fontが必要）。選定品14点、端子間接続9系統。Mac以外の所持と実機受入は未確認。

mii本体HW1の配線図: `python3 docs/mii/design/body-hw1/render.py` → `output/pdf/mii-body-hw1-wiring.pdf`（reportlabと日本語fontが必要）。[19章](docs/mii/design/19-body-hardware.md)の4 Tower＋専用Hub＋表示部、31 BOM行・12ネット・14接続系統と、[通信20章](docs/mii/design/20-connectivity.md)のWAN追加2部品/2接続を全7枚にまとめる。静的照合は `python3 docs/mii/design/body-hw1/check.py`。実機通電、firmware/adapter、閉箱と光学は未受入。

可搬miiの通信Coreは[22章 P3](docs/mii/design/22-integrated-radio.md)でLTE/衛星共用Murata・Wi-Fi・GNSS・電池を一式に選定。P3.1ではアプリ経路とmodem網維持を分離、共通OSは同じ。充電DC5521と任意RJ45を外す。印刷図は `python3 docs/mii/design/portable-p3/render.py` → `output/pdf/mii-portable-p3-wiring.pdf`（6枚、reportlab＋日本語font）、整合確認は `python3 docs/mii/design/portable-p3/check.py`。条件付き図面で、同居RF/日本NTN適合/kit antenna/USB給電契約・実機は未受入。[23章の調達判定・照会状況](docs/mii/design/23-japan-procurement.md)で日本向け条件を照会する。全部品の一括購入は回答待ち。P2は前案として保持。

miiの追加商品要件は[24章 火災警報機能](docs/mii/design/24-fire-alarm.md)。住宅・店舗／ビルの両方を対象に、独立した固定警報部と着脱できる共通OS部を設計する。[25章の後付けハード設計](docs/mii/design/25-retrofit-fire-hardware.md)に部品型番・住宅用接点／絶縁USB配線・検定／設置条件をまとめた。新規建物配線・AC100V直結・天井内工事なしを目標にする。完成品検定・ビルOEM head・全通信同時電力・施工受入は未完了。評価図は `python3 docs/mii/design/fire-f2/render.py`、静的照合は `python3 docs/mii/design/fire-f2/check.py`。

### mii研修比較キット

miiの用途検証には[成人職業研修の比較試験](docs/mii/training-study.md)を追加しています。[ローカルキット](systems/rock-star-os/experiments/motion-parallax/training-study/README.md)で同難度を狙った3教材・順序割付・匿名記入票・翌日課題・ローカル集計を生成できます。部屋全体・裸眼・工事なし・共通OSは最終目標として維持。模擬検証済みで、実頭追跡・実参加者・全室光学は未受入です。

### mii消防F3の設計確認

最新の[26章](docs/mii/design/26-fire-certification-power.md)は、工事不要の目標を維持した検定条件・既設互換性・独立給電の評価設計です。`python3 docs/mii/design/fire-f3/check.py`、reportlab環境で同dir `render.py` により配線整合と7頁PDFを再生成できます。24部品行/20接続、能美防災・ホーチキ・ニッタン・パナソニックの4社8系列を比較、共通OS不変。市販電池は机上評価用であり、完成miiの天井取付・検定・全通信実機受入は未完了です。

NoahのホームはAgent一覧を一つにまとめ、上部検索とカテゴリで絞り込みます。利用できる仕事への入口は該当カード内に表示します（[第254版の公開確認](https://github.com/iceiceice999/rock/pull/97)）。

Noahホームは、保存・フォロー・実行実績を使う既存の推薦規則で並び、下へスクロールすると次のカードを読み込みます。読み込んだカードは定期更新で入れ替えません。

Agent詳細はヘッダーと表紙がつながる表示で、Nöahのロゴを押すと一覧へ戻ります。

Noahの一覧は全件表示から始めます。販売Package・既存Tool・モデルも同じ一覧で探し、カードから料金と購入条件を確認できます。旧marketplaceリンクは選択内容を保ってこの一覧へ戻ります。カードから詳細へ表紙・名前・説明を引き継ぎ、接続条件は背景で確認します。登録に必要な接続先・認証情報が不足する場合は詳細に理由を表示します。

本人提供の動画を割り当てたAgentは、Noahホームの初期表示の先頭に並び、タイムラインには上下の余白がない横長16:9のGIFを表示し、カードの下にAgent名を表示します。詳細ページでは同じAgentの6秒の動画を再生できます。動きを減らす設定では静止画を表示します。

Eveの開発相談（`/noah/engineering`）は、入力例から会話を続けてAgentの設計案を作り、選んだ案だけをNoahの下書きへ保存できます。新しい会話履歴は使用中のブラウザーのIndexedDBに保存し、返答生成には直近の会話をクラウドへ送ります。Noahサーバーには本文・返答を蓄積しません。書き出し・会話の再開・保存競合の検知に対応します。設計案の接続・動作は未検証で、コードと権限の設定、試運転は既存の手順で行います。

[参加型計算](docs/services/noah-shared-compute.md)はNoahの「操作の設定」から開きます。月額契約者は、公開英文が会議・在庫・研究のどの話題に当てはまるかを別の利用者の端末で分類できます。入力した本文はブラウザーに留まり、他の端末には辞書に一致した単語の件数だけを渡します。提供は端末ごとの明示同意で開始し、AndroidまたはLinuxで処理した結果を検収して返します。実課金の開始には料金設定と対応端末の受入が必要です。

Eveの「Agent Engineering」では、提案された引用一覧・無料記事・CSV整理の工程を、公開原稿を使って参加端末に依頼できます。最初の実機試験は本人が指定した2アカウントで無料です。[設定と参加方法](docs/services/noah-shared-compute.md#eveの組み合わせを試す)

Eve Newsで出典付きの下書きを本人の端末で作るときは、導入済みのローカルモデルを同じ架空原稿で比較して選びます。使いたいモデル名を `EVE_NEWS_MODEL` に指定することもできます。仕事の工程ごとの選び方と、記事・調査・開発・顧客対応・販売・教育・暮らしで作る成果は[モデルとデータの設計](docs/noah/agent-models-and-data.md)で確認できます。

端末を提供した人への還元は、Noahクラウドが検収して採用した仕事の量と、割当時に合意した単価から、月ごとの作業料を計算する設計です。実際の単価・支払開始日は未定です。[参加型計算の事業設計書](docs/noah/shared-compute-business.md)・[還元の条件](docs/structure/05-business.md#端末提供者への還元)

見本帳を有効にした試行では、Eveの参加端末仕事の成果で「そのまま使う」「直して使う」「使わない」を選べます。自分が認めた数値の決まりを次の検収に使えます。eSIMの画面では、月800円を還元から引く場合とカードで別払いする場合の箱の予算を比較できます。[見本帳・定期便の設計と資料](docs/noah/README.md)

Noahの「操作の設定」からNotion（文書の読み取り・更新）とLinear（課題の読み取り）のOAuth認証へ進めるよう本番設定を準備しました。許可するワークスペース・チームは提供元で本人が選びます。トークンは本人別に暗号化し、期限前に更新します。実際の接続・公開の確認結果はtask144と対応PRに記録します。
