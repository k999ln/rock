# Spider code inspector

## 公開TorのAIエージェントを追う

個人用の定期実行はMacのTorクライアントとCodexオートメーションを使用する。Tor Project、Tor Project Forum、Proton、Planet Debianの4配信をTor経由で読む。[PaperQAの公式リリース](https://github.com/Future-House/paper-qa/releases)と[Check Point Researchの調査報告](https://research.checkpoint.com/feed/)はHTTPSで読む。Spiderのテキスト検査後、記事と配信元をローカルのSQLiteに保存する。

- `node toolkits/spider-guard/agent-watch.mjs collect` で定期実行と同じ取込を開始する。Python 3、Node 22.13以上、curl、localhostの9050番で受けるTorクライアントを使用する。取得失敗時は配信元別の結果と終了値2を返す。成功した配信は保存される。
- `inbox` は未確認の記事を20件ずつ表示する。確認担当は名称・具体的な仕事・根拠を照合し、`record` に標準入力でJSON配列を渡す。各項目は `name`、`role`、`evidence`、公開出典の `reference` または取得済み記事の `articleId` を持つ。取得記事に補強資料があれば両方を指定できる。確認を終えた記事だけを `reviewed ID…` に渡す。
- 公開記事の言及は候補として保存する。Tor配信には `onion-mention`、HTTPS配信には `public-mention` を使う。発信者が具体的な仕事と提供場所を示す場合は、その根拠を記録する。地下での提供・利用は `underground`、Agent自体のTor提供は `tor-service` とし、それぞれを初めて観測したとき、または同じ項目の根拠が強まったときに通知する。
- `mention` は発信者の主張、`documented` は第三者による資料・画面・投稿の確認、`tested` は独立した動作検証。`baseline` は既報を初期登録する。
- 調査報告の公表日が分かれば `record` に `published`（YYYY-MM-DD）を渡す。取得した記事自体を出典とする場合は記事の公表日を引き継ぐ。Atomが更新日だけを配信する場合や別出典の公表日が不明な場合は空欄になる。巡回日時は `checked` に記録する。
- `pending` の `delta` が前回からの変化を示す。出典・日付・具体的な仕事と一緒に本人に届けてから `delivered ID…` で配信済みにする。中断時は通知待ちから再開する。保存先は `work/spider-agent-watch/state.sqlite`。配信を止める場合は「Spider｜公開TorのAIエージェント発見」を一時停止する。

テストは `node --test tests/spider-agent-watch.test.mjs` で実行する。

For repository work, a separate metadata-only risk planner prioritizes defensive checks for important paths and fixed keywords:

```sh
npm run spider:plan -- --changed
```

`risk-policy.mjs` classifies `.env`/keys/credentials as critical and auth, execution, network, database, finance, and workflow changes as deep-review signals. It reports paths and rule IDs, never source snippets or secret values. This is prioritization, not a vulnerability verdict, exploit engine, automatic repair, or replacement for Gitleaks, CodeQL, the program inspector, or outbound blocking.

Paste or load your own source into the generated `SPIDER.html`; edits trigger a local recheck after 500 ms. The file runs offline, needs no SDK/API key/server, and never executes or uploads the supplied source. Input stays in page memory; the optional JSON download contains report metadata only. Original files are not modified.

Build from the repository root:

```sh
node scripts/build-spider-inspector.mjs --output ../SPIDER.html
```

`inspector.html` is the UI template. The build embeds `detector.mjs` and `program-inspector.mjs` in a Web Worker; generated HTML is a delivery artifact outside Git. Limits are 64 KiB UTF-8, 2,000 lines and 100 reported findings. Secrets precede personal data and code candidates; counts describe returned findings, and truncation marks coverage incomplete. `inspectProgram(source, { language })` accepts `javascript`, `python` or `text` and returns versioned, value-free findings, counts, state and coverage limitations. Text mode checks only secret/personal-data candidates. Browser JavaScript/TypeScript and Python checks use bounded lexical patterns, not a full parser, type checker or dependency/data-flow analysis.

The code-rule families flag places to review, not proven vulnerabilities:

- Dynamic evaluation can interpret supplied strings as code. Review the source of the input and whether evaluation is necessary. [MDN: eval](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/eval).
- HTML assignment can interpret attacker-controlled markup. Review the trust boundary and sanitization before treating a finding as exploitable. [MDN: innerHTML](https://developer.mozilla.org/en-US/docs/Web/API/Element/innerHTML).
- Shell invocation requires careful handling of untrusted arguments; merely invoking a process does not prove injection. [Python subprocess security considerations](https://docs.python.org/3/library/subprocess.html#security-considerations).
- Disabling server-certificate verification changes the TLS trust check. Review the actual API and configuration. [Node.js TLS options](https://nodejs.org/api/tls.html).
- Python model loaders flag Pickle/joblib/dill deserialization, unsafe loading switches, and `trust_remote_code=True`. Common direct imports and aliases are recognized; dynamically constructed calls and arbitrary dependency code are not analyzed. Explicit `torch.load(..., weights_only=True)` avoids the default-loader flag but is not a safety verdict.

Agent registration also uses `model-inspector.mjs` to inspect file names, format signatures and Hugging Face configuration without deserializing models. Executable signatures, unsafe serialization, remote-code configuration and unsupported model/archive formats stop refactoring and publication copying. Model weights require the dedicated loading path; excluded files in source-only imports are not scanned. The Linux GGUF path checks bounded structure after download, on cache reuse and before inference; see [runner scope](../sky-linux-local/README.md#モデルの読み込み前検査2026-11-29). Neither scanner is an antivirus guarantee or a detector of learned backdoors/data poisoning.

Aliases, interpolation, dynamic construction, incomplete syntax and external dependencies can be missed. Comments/strings are masked for code rules, while secret/PII checks still inspect them. A clean report does not establish safety, intercept a running program or activate OS-wide protection. The separate native `security.inspectCode` endpoint and existing Platform guard retain their own authentication and execution boundaries; see [scope, usage and validation](../../docs/spider-guard.md).
