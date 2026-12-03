# 128 戻る操作と、Webアプリとしての使い勝手

2026-11-28。本人の指示（01:39）「右スワイプして前のページに戻ろうとするとホームページごと戻っちゃってGoogleの検索画面まで戻っちゃう」「スワイプしたら一個前の遷移画面に戻る感じにできない？」「有名なうぇぶアプリ十個ぐらい検索してきて、そういう細かい仕様とかメジャーな機能とか全般真似して」「使い勝手で勝負しないと」「ブランドとして残っていきたい」。

この仕様書は、戻る操作の直し方と、有名なWebアプリから取り入れる使い勝手を、優先順に決める。下タブ・左ナビは 2026-11-26 の決定（[07](../structure/07-decisions-from-minutes.md)「左ナビと常設下タブを再導入しない」）を守り、入れない。

## 1. 原因

本番（avoado.si、main 79f8154）で、内蔵ブラウザーの `history.length` を測った。一覧のカードから詳細へ移ると履歴が1つ増え、戻ると一覧へ戻った（`next/link` は正しく積む）。戻れないのは、URLを変えずに画面の中身だけを切り替える所である。

| 場所 | 今の書き方 | 起きること |
| --- | --- | --- |
| Eveの会話（`components/noah-engineering-eve.tsx`） | 会話の開始・選び直しが状態だけ。URLは変わらない | 何回会話を切り替えても履歴は1つ。戻るとNoahより前のページ（Googleなど）へ出る |
| 一覧のパッケージ詳細を閉じる（`components/noah-home.tsx`） | 開く時は積む、閉じる時は `router.replace` | 閉じた後に戻ると、同じ一覧がもう1回出る |
| 共通メニューと検索（`components/noah-shell.tsx`） | `<a href>` と `location.assign` で毎回ページを読み直す | 履歴は積まれるが、毎回白い画面から作り直す |
| iPhoneのホーム画面に追加した形 | OSが戻るスワイプを出さない（下の 3 章） | 2026-11-26 に詳細の戻る矢印を撤去したので、戻る手段が無い |
| ページの返し方 | `Cache-Control: no-store, must-revalidate` | ブラウザーの「戻る用の保存」（bfcache）が使えない。戻るたびに作り直す |

## 2. 考え方の軸（一人の専門家）

Jake Archibald（Chromeの開発者向け担当として、Navigation API の解説、View Transitions、オフラインの作り方を書いてきた人）の公開した考え方で判断する。本人を名乗るのではなく、公開された原則を物差しに使う。

1. **画面はURLで表す。** 人が戻ってきたいと思う画面には、必ず履歴の1段を持たせる。Navigation API の解説は、戻る操作について「利用者をサイトに閉じ込めてはいけない」と書いている（[Chrome](https://developer.chrome.com/docs/web-platform/navigation-api)）。逆に、Noahの中の画面を飛ばして外へ出すのも同じくらい悪い。
2. **ブラウザーの仕事を奪わない。** スクロール位置の復元、フォーカス、戻る用の保存（bfcache）は、ブラウザーに任せる。壊す書き方（`no-store`、`unload`）を避ける。
3. **動きは「どこへ行ったか」を伝えるために使う。** 短く、`transform` と `opacity` だけで動かす。ブラウザー自身が戻るスワイプの絵を出す時は、二重に動かさない。動きを減らす設定の人には動かさない。
4. **電波が弱くても使える。** まずオフラインの画面、次に部品、最後に画面の骨組みを手元に置く（Twitter Lite と同じ順）。

## 3. スマホのOSが決めていること

- iPhoneでホーム画面に追加したWebアプリには、戻る・進むのスワイプが無い。2018年から報告があり（[Apple Developer Forums](https://developer.apple.com/forums/thread/99579)、[WebKit Bug 152687](https://bugs.webkit.org/show_bug.cgi?id=152687)）、今も直っていない。iOS 26 からは、どのサイトもホーム画面に追加するとWebアプリとして開くのが既定になった（[heise](https://heise.de/-10749652)）。そのため、Noahの側で戻るスワイプを作る。
- Androidは、ホーム画面のWebアプリでもOSの戻る操作が履歴を1段戻す。ChromeではOSの戻る操作で開いているモーダルの `<dialog>` が閉じる（[Chrome](https://developer.chrome.com/docs/modern-web-guidance/guides/ui-behaviors/platform-controls-dismiss-dialog?hl=en)）。Noahの側で同じ動きを作り直さない。
- Safari 26.2 は Navigation API に対応した（[WebKit](https://webkit.org/?p=17640)）。ページをまたぐ View Transitions は Chrome 126 と Safari 18.2 から使える（[Chrome](https://developer.chrome.com/docs/web-platform/view-transitions/cross-document)）。

## 4. 有名なWebアプリから取り入れる事

| アプリ | 細かい仕様・機能 | Noahで入れる所 | 出典 |
| --- | --- | --- | --- |
| Pinterest（Webアプリ） | 画面の骨組みを手元に置く。次の画面を先に読む。前に読んだカードの情報を、詳細の読み込みを待たずにすぐ出す。1年で週の利用者が103%、新規登録が843%増えた | 詳細の即時表示は既にある（04 の 2026-11-26）。戻った時に一覧の位置と読み込み済みのカードを残す | [Pinterest Engineering](https://medium.com/pinterest-engineering/a-one-year-pwa-retrospective-f4a2f4129e05) |
| X（Twitter Lite） | オフライン画面 → 部品 → 骨組みの順に手元へ置く。ホーム画面への追加。データ節約。1セッションのページ数が65%増え、離脱が20%減った | オフライン画面と Service Worker は既にある（`public/noah-sw.js`）。骨組みの手元保存は次の段 | [web.dev](https://web.dev/case-studies/twitter) |
| Linear | データを手元に置き、押したら待たずに画面へ反映する（楽観的な更新）。キーボードの近道とコマンドメニュー。次に使うコードを先に読む。動きは短く `transform` と `opacity` だけ | 押した後の反映を待たせない。PCのキーボードの近道 | [DEV](https://dev.to/0xgosu/why-linear-feels-fast-local-data-small-updates-and-product-discipline-1m53) |
| Spotify（Web） | Cmd/Ctrl+K で検索、? で近道の一覧、スペースで再生 | Cmd/Ctrl+K と「/」で検索、? で近道の一覧 | [Spotify](https://support.spotify.com/us/article/Keyboard-shortcuts/) |
| ChatGPT（Web） | 会話ごとに自分のURLと共有リンクを持つ | Eveの会話ごとにURLを持たせ、戻ると前の会話へ戻る | [OpenAI](https://help.openai.com/en/articles/7925741-chatgpt-shared-links-faq) |
| Notion | ページを端末に置いてオフラインで開ける | 保存した成果のオフライン表示は次の段 | [Notion](https://www.notion.com/help/guides/working-offline-in-notion-everything-you-need-to-know) |
| Yahoo!ニュース | `no-store` をやめて戻る用の保存を使えるようにし、戻る時間が3.3秒から0.3秒になった。モバイルの広告収入が9%増えた | ページの返し方の見直し（7 章の確かめが要る） | [web.dev](https://web.dev/case-studies/yahoo-japan-news-bfcache) |
| Apple（iOS標準アプリ） | 移動のための部品と、操作のための部品を分ける。開いている区画の中の位置を、行き来しても保つ | 一覧へ戻った時に読んでいた位置へ戻す（参照ライブラリの確かめる点と同じ）。ロゴを押すと一覧の先頭へ | [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/tab-bars.md) |

Appleの指針は下タブを勧めるが、Noahは 2026-11-26 の決定で下タブを置かない。区画の位置を保つ考え方だけを取り入れる。

## 5. 入れる物（優先順）

### 第1段（この仕様書と同じPR）

1. **Eveの会話にURLを持たせる。** `/noah/engineering?eveChat=<会話ID>`。会話を選び直す・新しい相談を始めると履歴を1段積む。戻ると前の会話、さらに戻るとEveの前の画面へ戻る。開いた時は、URLの会話が端末にあればそれを開き、無ければ今までどおり最新の会話を開いてURLを書き換える（積まない）。返答を待っている間に戻った時は、返答が終わってからURLの会話へ切り替える。
2. **パッケージ詳細の「閉じる」は戻る操作と同じにする。** Noahの中から開いた時は1段戻る。外から直接開いた時は、今までどおり一覧へ書き換える。
3. **共通メニューとロゴはページを読み直さずに移る。** `next/link` を使う。開いているメニューと検索の枠は、移った時と戻った時に閉じる。検索の送信は今の書き方（履歴は積む・ページは読み直す）を残し、第2段で読み直さない形にする。
4. **ロゴを押した時、もう一覧にいれば先頭へ滑らかに戻す。** 一覧以外では一覧へ移る。
5. **iPhoneのホーム画面版に戻るスワイプを作る。** 画面の左端 24px から右へ指を動かすと、ページが指に付いて動き、80px 以上か速く払うと1段戻る。Noahの中に戻る先が無い時は動かさない。横に動く部品（`data-noah-swipe-ignore`）の上と、文字の入力中は動かさない。動きを減らす設定の人には、指に付いて動かさず、払った時に戻るだけにする。Androidとブラウザーの中では使わない（OSやブラウザーが持っているため）。
6. **新しい画面へ移った時だけ、中身を短く出す（160ms、`opacity` と `transform`）。** 戻る・進むでは動かさない（ブラウザーのスワイプの絵と重なるため）。動きを減らす設定の人には動かさない。

### 第2段（次のPR）

7. PCのキーボードの近道：Cmd/Ctrl+K と「/」で検索、? で近道の一覧、Esc で閉じる。入力中は効かない。
8. 押した後の反映を待たせない（保存・取り消しを先に画面へ出し、失敗したら戻して伝える）。
9. 次に開く詳細を、画面に入ったカードの分だけ先に読む（通信量を節約する設定の人には読まない）。

### 第3段（確かめてから）

10. ページの返し方を `no-store` から `no-cache` へ変えて、戻る用の保存を使えるようにする。本人の情報はAPIで後から読むため、HTMLに本人の情報が入っていないことを確かめてから行う。返し方は配信の設定で決まっているので、配信の設定を読んでから変える。
11. 画面の骨組みと保存した成果を、オフラインでも開けるようにする（Twitter Lite・Notion）。
12. 共有ボタンを端末の共有シート（Web Share API）につなぐ。

## 6. 入れない物

- 下タブ・左ナビ：2026-11-26 の決定で置かない。
- Androidの戻る操作を作り直すこと：OSとChromeが持っている。作り直すと二重に閉じる。
- 戻る操作を止めること：Navigation API の解説のとおり、利用者を閉じ込めない。

## 7. 合格条件と確かめ方

| 項目 | 合格条件 | 確かめ方 |
| --- | --- | --- |
| Eveの会話 | 会話を2回切り替えた後、戻る1回で前の会話、もう1回で最初の会話、もう1回でEveの前の画面 | `tests/noah-back-navigation.test.mjs`（URLの組み立てと切り替えの判定）、内蔵ブラウザーで手で確かめる |
| パッケージ詳細を閉じる | Noahの中から開いた時、閉じると履歴が1段減る | 同上 |
| メニューの移動 | ページを読み直さない（移る前後で `performance.timeOrigin` が変わらない） | 内蔵ブラウザー |
| ホーム画面版の戻るスワイプ | 左端から80px以上で1段戻る。戻る先が無い時、入力中、`data-noah-swipe-ignore` の上では戻らない | 判定の関数の試験、iPhone実機（本人） |
| 動き | 新しい画面だけ160ms。戻る・進むと、動きを減らす設定では0 | 試験と目視 |
| 既存 | `npm run verify` が通る | CI |
