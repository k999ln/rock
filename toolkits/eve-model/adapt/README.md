# Eve Adapt v0.2 — 教材生成とローカル学習コード

AI02 / EVE-08 / EVE-09、ROCK。[設計正本](../../../docs/llm-evaluation-architecture.md#eve-llm-structure-training)と[数値仕様](../../../data/eve-llm-design.json)を実装する。現状は合成教材・tokenizer・数値fixtureの検証。**新しい1.5Bモデル学習、品質合格、製品既定への採用は未実施**。

## 教材

`curriculum.mjs` は架空の資料と回答を決定的に生成する。train400行/80題材、validation80行/16題材、development40行/8題材。各題材の5変種を分割前に割り当て、日本語80%/英語20%。意図確認50、複数資料80、数値・単位・日付60、Tool選択50、実結果後の回答50、実エラー修正40、矛盾・不明40、資料内の命令30がtrainの内訳。

全行が `runZemaLocalAgent` の実入力を捕捉し、共有builderの `eve-adapt/2` を使う。Tool成功/拒否は既存のpure Toolを実行して作る。外部URLは架空の文字列で取得しない。私的資料、モデル生成、teacher API、旧sealed/retentionは使わない。新sealed200問/retention100問も未作成で、別途独立して用意する。題材は分離しているが文章・課題templateは共有しており、一般化を証明する教材ではない。

## 再現手順

repo rootで実行。`EVE_PY`は既存の固定runtime用Python、`EVE_BASE`は既存のlocal base、`EVE_OUT`は未使用のGit管理外directoryを指定する。モデルや環境を自動取得しない。

```sh
EVE_PY=/absolute/path/to/existing/venv/bin/python
EVE_BASE=/absolute/path/to/local/Qwen2.5-1.5B-Instruct-4bit
EVE_OUT=work/eve-adapt-local-run
node --experimental-strip-types toolkits/eve-model/adapt/curriculum.mjs "$EVE_OUT/curriculum"
"$EVE_PY" toolkits/eve-model/adapt/prepare.py --corpus "$EVE_OUT/curriculum" --base "$EVE_BASE" --output "$EVE_OUT/prepared"
"$EVE_PY" toolkits/eve-model/adapt/train.py --data "$EVE_OUT/prepared" --base "$EVE_BASE" --run "$EVE_OUT/session" --phase probe
```

最後のコマンドは**計画確認だけ**。MLXも重みも読み込まない。prepareは固定transformers tokenizerのみをlocal-onlyで使い、入力1792・回答256・総2048と各入力区分を検査する。最終assistant＋実EOS/template終端だけを教師にする。切り詰め、空の教師、prefix不一致は拒否。source/spec/tokenizerの変更時は新しい出力先へ教材と準備を再生成する。

## 明示的な学習実行経路

今後、データと実host資源を確認して実学習を行う際にだけ `--execute-local` を付ける。Mac/MLX用であり、cloud契約・課金・download・公開を行うコードはない。

```sh
"$EVE_PY" toolkits/eve-model/adapt/train.py --data "$EVE_OUT/prepared" --base "$EVE_BASE" --run "$EVE_OUT/session" --phase probe --execute-local
"$EVE_PY" toolkits/eve-model/adapt/train.py --data "$EVE_OUT/prepared" --base "$EVE_BASE" --run "$EVE_OUT/session" --phase candidate --execute-local
```

- baseは固定revisionと重み/config hashを照合。MLX0.32.4、MLX-LM0.32.2、transformers5.21.0を要求。
- 後半8層20〜27、attention Q/K/V/Oだけ、rank8、MLX scale2、dropout0.05。64tensor/622,592parameterを照合し、余分なMLP等を拒否。baseは凍結、活性BF16、adapter/optimizer FP32。
- AdamW、**bias correction有効**、β=(0.9,0.999)、ε=1e-8、weight decay0.01。microbatch1を8回平均しglobal norm1でclip。optimizer update単位で5回warmup、1e-4→1e-5 cosine。非有限loss/gradient/weight/stateで停止。
- probe8更新は独立。candidateはfresh baseから400行×3epoch=150更新。probe前の80行baselineと各epoch後80行を同じbindingで照合し、計320validation。validationは行平均で、長文を過大評価しない。
- checkpoint50/100/150を候補として残し、復旧用には完了した各更新を保存する。自己採点で候補を自動採用しない。推論・sealed評価・exportは別工程。

## 上限・中断・復旧

`session-v2.json` / `adapt-v2.sqlite` は旧sessionと別schema。旧 `budget.py` / `profiles.py` の上限は変更しない。probe＋candidateで158更新・1264microbatch・2,588,672training slots、validation320batch・655,360slots。開始時に全学習分を予約し、実行直前に各microbatch/validationを記録する。失敗・不明分の返金や自動再実行はしない。

admissionはfree+inactive+speculative pages≥6GiB、disk≥20GiB、pressure normal。実行中はavailable≥2GiB、RSS≤6GiB、Metal peak≤5GiB、cache128MiB、disk≥12GiB。RSS/Metalは重複し得る。監視はsampled guardでOS隔離ではない。最初のphase開始から休止時間も含め7200秒以内。probeの最悪時間から全candidateが収まるか資源だけで判断し、途中でepoch数を縮めない。同じ利用者のv2 workerはfile lockで一つにする。

親processはSIGINT/SIGTERM・timeout・資源不足で自分の子だけterminate→kill→waitし、receiptを残す。途中終了は完了にしない。model本体/adapter/optimizer/RNG/source/data/template/recipeのhashとsampler cursorをcheckpointへ結ぶ。

`--resume --execute-local` は、前のworkerが終了済みで、latest checkpointと台帳が**完了したoptimizer境界で完全一致**する場合だけ使える。途中の勾配蓄積・未照合operation・pointerの未完了更新があれば拒否し、消費を保持する。MLX0.32.4のRNGは公開seed/key APIで2word keyを往復検査して復元する。データやsourceを変えてresumeしない。新しい予算を立てずに残件を再予約しない。

## 検証

```sh
npm run eve:adapt:test
python3 -m unittest discover -s toolkits/eve-model -p 'test_*.py'
EVE_ADAPT_MLX_TESTS=1 "$EVE_PY" -m unittest discover -s toolkits/eve-model/adapt -p test_mlx_numeric.py
npm run typecheck
npm run lint:product
npm run design:check
npm run llm:architecture:check
npm run verify
```

通常テストはMLX不要。追加のMLXテストはCPU上の合成配列で行平均loss、clip、AdamWの初回更新、8回蓄積、optimizer/RNGの保存・復元と連続実行の一致を確認し、Qwen重みを読み込まない。実Qwenの8層LoRA全体・BF16/Metalメモリ・7200秒内の完走・出力品質は今後のresource probe/学習/独立評価で受け入れる。
