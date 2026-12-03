# small-tools — 1 つの仕事だけをする小さな道具

ブラウザの拡張機能と、ページを開けばそのまま使える Web の道具の、共通の枠と中身です。設計は [`docs/services/eve-small-tools.md`](../../docs/services/eve-small-tools.md)。

| 場所 | 中身 |
| --- | --- |
| `shell/` | 共通の枠。画面（`app.js`）、無料の回数と有料の確かめ（`gate.js`）、保存先（`store.js`）、見た目（`style.css`） |
| `engines/<名前>/` | 道具の中身。`engine.json`（使う権限と理由）、`core.js`（決まった式）、`engine.js`（画面） |

ここのファイルだけでは道具になりません。作る役（[`lib/eve-part-extension.ts`](../../lib/eve-part-extension.ts)）が、道具の仕様と合わせて、拡張機能・ストアの説明・入口のページに組み立てます。

```sh
node --experimental-strip-types scripts/noah-small-tools.mjs plan
node --experimental-strip-types scripts/noah-small-tools.mjs check --out=<Git の外の dir>
```

中身を足す時は、`engines/<名前>/` に 3 つのファイルを置き、[`lib/noah-small-tools-catalog.ts`](../../lib/noah-small-tools-catalog.ts) の行の「部品」にその名前を書き、[`lib/noah-small-tools.ts`](../../lib/noah-small-tools.ts) の `NOAH_TOOL_COPY` に売る時の名前と説明を足し、`scripts/noah-small-tools.mjs` の `SCENARIOS` に確かめを足します。権限は、保存（storage）と、アイコンを押した時だけ開いているページを読む権限（activeTab・scripting）までです。
