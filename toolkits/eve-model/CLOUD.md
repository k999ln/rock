# Eve / NoahとRockstarOSの既存Cloud

現行正本は [04 §10](../../docs/structure/04-eve-noa-amc-sky.md#eve-cloud-real-model)。2026-11-02本人の修正指示を適用し、新規クラウド契約を前提にしない。

## 既存OS経路の利用

`lib/noah-eve.ts` が `lib/sky-free-cloud.ts` の既存coordinatorへ接続する。OSのowner限定 `SKY_FREE_CLOUD_ENABLED` / `SKY_FREE_CLOUD_OWNER_ID` と有効な既存利用契約をそのまま確認する。Eveに別modeを明示していなければ、この接続がNoahにも現れる。

`/noah`でAgentを作成し、現在の接続モデルをAgentの版へ保存、接続確認、依頼送信、モデル名/使用量/無料推論料金の順に確認する。Noahは既存Cloudの子Work IDを先に親Workへ固定し、同じ実行IDを再生成しない。8回/UTC時間枠・256出力tokens・入力12,000bytesを全Agentで共有する。providerの無料枠不足や結果不明では停止し、有料切替しない。

現catalogの実モデルはGPT-OSS 20B (`openai-fast`)。Eve専用MLX adapterをこのproviderへuploadしたわけではない。正常な匿名tierとusage確認後の推論費用0と、OS全体の契約料金を区別する。

## 再現可能な実接続probe

```sh
node --experimental-strip-types scripts/probe-noah-os-cloud.mjs work/noah-os-cloud-<unique>
```

既存の無料専用enrollmentを**新しいGit対象外SQLite**にだけ適用する。本番契約は変更しない。実Noah API/storeと既存Cloud coordinatorから一回だけ実ネットワーク送信する。入力は接続確認用の算数一問、POST上限1、max output256、課金/新規資源0。失敗後の自動再試行なし。network count・親子Work・最終receiptをrun directoryへ保存する。合成なのは本人認証/利用契約であり、モデル応答は実providerのもの。既存パスキーsessionの受入とは分ける。

受入要約は `data/noah-os-cloud-acceptance.json`。大きなログ、SQLite、原文、secretはGitに入れない。既存Work/usageの保持・復旧を継承し、一般公開時の削除と監査台帳の分離は別gate。

## ローカル専用adapter開発のgateway

以下は任意の開発用経路で、既存OS Cloudの利用に必須ではない。`gateway.py` はloopback限定、bearer/profile ID、base全8ファイル・adapter/config/candidate manifest/runtime版のhash照合、期限/回数、永続SQLite receiptを持つ。単一生成、context4,096、最大110秒/owned child、既存standard資源gateを適用する。未知結果の自動再送・他processの停止・勝手な資源上限緩和はしない。

## 手元で実モデルを接続する

外部課金なし。既存候補は品質未合格。`<...>`は実際の非公開パス/本人IDへ置き換える。秘密値をログへ表示したりGitへ追加しない。

```sh
<model-venv>/bin/python toolkits/eve-model/gateway.py prepare \
  --root work/eve-connection-<unique> --base <base-directory> \
  --candidate-root <candidate-directory> --owner <owner-id> \
  --runs 3 --output-tokens 128 --seconds 3600
<model-venv>/bin/python toolkits/eve-model/gateway.py serve \
  --root work/eve-connection-<unique>
```

別processで、作成された`noah-env.json`内の3項目をlocal Web serverの環境へ渡す。

- `EVE_RUNTIME_MODE=local-model`
- `EVE_LOCAL_MODEL_PROFILE`: owner・接続先・model・artifact hash・期限・回数/入出力上限のJSON。
- `EVE_MODEL_BEARER_TOKEN`: server専用secret。公開prefix付き環境変数にしない。

`/noah`でAgentを作り、表示中のモデルへ参照を保存して接続確認→一回送信→使用量を読む。このmodeはローカル専用。OSの既存Cloud利用は上の経路を使う。

再現可能な専用probe（ローカルの認証fixture・一時DBを使い、実Noah route/storeから実MLXへ送信）:

```sh
node --experimental-strip-types scripts/probe-noah-eve-model.mjs work/eve-connection-<unique>
```

`connection-evidence.json`へ同一artifactの使用量、所要時間、Noah読戻し、gateway再送なし、無認証拒否を保存する。試験失敗は`noah-record-<id>.json`と`worker.stderr.log`、`inference-admission.json`で確認する。プロンプト/応答/認証fixtureを本番認証・品質合格・cloud実測に読み替えない。失敗後に自動再実行しない。必要な修正・資源回復を確認した新しい操作だけ、同じ有限枠で行う。
