/**
 * 小さな道具の一覧（1 つの仕事だけをする道具。2026-12-03、本人指示）。読み方と使い方は lib/noah-small-tools.ts。
 *
 * 1 行 = 1 つの道具。列は「名前|分類|部品|動く場所|配る場所|検索の言葉|呼び名|仕事」。
 * - 部品: toolkits/small-tools/engines/ にある、今すぐ作れる中身の名前。「-」は、まだ中身が無い（Eve が作る物の一覧に入る）。
 * - 動く場所: d = 利用者の端末の中だけで動く（月の費用 0）。s = サーバーや AI の費用が要る。
 * - 配る場所: c Chrome ウェブストア / e Edge アドオン / f Firefox Add-ons / w 自分のサイト / v VS Code / g Figma / k Google Workspace / p WordPress / h Shopify。
 * - 検索の言葉: その仕事を探す時に打たれそうな言葉（候補）。月の検索数はここに書かない。測った数だけを、選ぶ処理に渡す。
 *
 * 載せない物（lib/noah-small-tools.ts の NOAH_TOOL_EXCLUDED）: 動画・音声・有料の物の保存、ログインや課金の壁を外す物、他人のサービスでの自動操作、同じ中身の名前違い。
 * 同じ仕事を 2 行に書かない（ストアは、同じ開発者の重複した道具を消す）。言葉ごとの違いは、道具を増やさず、入口のページで受ける。
 */
export const NOAH_SMALL_TOOL_ROWS = `
img-save-as|image|-|d|cef|save image as png|画像を PNG・JPG・WebP で保存|右クリックで、画像を選んだ形式に変えて保存する
img-resize|image|-|d|cefw|resize image|画像の大きさを変える|画像を決めた幅と高さに縮める
img-compress|image|-|d|cefw|compress image|画像を軽くする|画質を選んで画像の容量を減らす
img-crop|image|-|d|cefw|crop image|画像を切り抜く|画像の要る所だけを切り抜く
img-to-pdf|image|-|d|cew|jpg to pdf|画像を PDF にする|何枚かの画像を 1 つの PDF にまとめる
img-exif-remove|image|-|d|cew|remove exif|写真の位置情報を消す|写真から撮影場所などの情報を消す
img-palette|image|-|d|cew|color palette from image|画像から色を取り出す|画像の主な色を色コードで出す
img-bg-remove|image|-|s|cew|remove background|画像の背景を消す|人や物の背景を透明にする
img-upscale|image|-|s|cew|image upscaler|画像を大きくきれいにする|小さい画像を大きくして、ぼけを減らす
img-alt-text|image|-|s|ce|alt text generator|画像の説明文を作る|画像を見られない人向けの説明文（alt）を作る
cap-visible|capture|-|d|cef|screenshot extension|見えている所を撮る|今見えている画面を 1 押しで画像にする
cap-full|capture|-|d|cef|full page screenshot|ページ全体を 1 枚に撮る|長いページを上から下まで 1 枚の画像にする
cap-area|capture|-|d|cef|screenshot selected area|選んだ範囲を撮る|画面の要る所だけを囲んで画像にする
cap-annotate|capture|-|d|cef|annotate screenshot|撮った画面に書き込む|画面の写真に矢印・枠・文字を入れる
cap-blur|capture|-|d|ce|blur sensitive info screenshot|撮る前に個人情報をぼかす|名前やメールをぼかしてから画面を撮る
cap-gif|capture|-|d|ce|screen to gif|画面の動きを GIF にする|短い操作を GIF の動画にする
cap-record|capture|-|d|ce|screen recorder|タブの画面を録画する|自分の画面の操作を動画にして残す
cap-ocr|capture|-|d|ce|copy text from image|画面の文字を読み取る|画像や動画に写った文字を、写せる文字にする
pdf-merge|pdf|-|d|cew|merge pdf|PDF をつなげる|何本かの PDF を 1 本にする
pdf-split|pdf|-|d|cew|split pdf|PDF を分ける|PDF から要るページだけを取り出す
pdf-compress|pdf|-|d|cew|compress pdf|PDF を軽くする|PDF の容量を減らす
pdf-to-image|pdf|-|d|cew|pdf to jpg|PDF を画像にする|PDF の各ページを画像にする
pdf-rotate|pdf|-|d|cew|rotate pdf|PDF の向きを直す|横向きのページを正しい向きにする
pdf-page-number|pdf|-|d|cew|add page numbers to pdf|PDF にページ番号を入れる|各ページに番号を入れる
pdf-sign|pdf|-|d|cew|sign pdf|PDF に署名を入れる|手書きの署名や印の画像を PDF に置く
pdf-text|pdf|-|d|cew|extract text from pdf|PDF の文字を取り出す|PDF の文字を、写せる文字にする
text-count|text|text-count|d|cefw|文字数カウント|文字数を数える|選んだ文字や貼った文字の数を、その場で数える
text-tools|text|text-tools|d|cefw|全角 半角 変換|文字をまとめて変換する|全角と半角・改行・大文字と小文字などを変える
text-diff|text|-|d|cefw|text diff|2 つの文の違いを見る|2 つの文を並べて、違う所に色を付ける
text-read-time|text|-|d|cef|reading time|読む時間を出す|開いた記事を読むのにかかる時間を出す
text-lorem|text|-|d|cew|lorem ipsum generator|ダミーの文を作る|決めた長さの仮の文を作る
text-slug|text|-|d|w|slug generator|題を URL 用の文字にする|題から URL に使える短い文字を作る
text-markdown-preview|text|-|d|cew|markdown preview|Markdown を見た目で確かめる|書いた Markdown を、整った見た目で出す
text-markdown-to-html|text|-|d|w|markdown to html|Markdown を HTML にする|Markdown の文を HTML に変える
text-emoji-search|text|-|d|cef|emoji picker|絵文字を言葉で探す|言葉で絵文字を探して写す
copy-link|copy|copy-link|d|cef|copy as markdown link|ページの題と URL を写す|開いているページの題と URL を、貼る先に合う形で写す
copy-all-tabs|copy|-|d|cef|copy all tab urls|全部のタブの URL を写す|開いているタブの題と URL を一覧で写す
copy-plain|copy|-|d|cef|copy as plain text|書式なしで写す|色や大きさを付けずに、文字だけを写す
copy-quote|copy|-|d|cef|copy with source|引用元を付けて写す|選んだ文に、ページの題と URL を付けて写す
table-csv|copy|table-csv|d|cef|table to csv|ページの表を CSV にする|ページにある表を、CSV で写す・保存する
copy-links-list|copy|-|d|cef|extract links from page|ページのリンクを一覧にする|ページにあるリンクを、題と URL の表にする
copy-code-block|copy|-|d|cef|copy code button|コードを 1 押しで写す|ページのコードの枠に、写すボタンを付ける
copy-history|copy|-|d|ce|clipboard history|写した文字の履歴を残す|前に写した文字を選び直して貼れるようにする
tabs-dedupe|tabs|-|d|cef|close duplicate tabs|重複したタブを閉じる|同じページのタブを 1 つにする
tabs-sort|tabs|-|d|cef|sort tabs|タブを並べ替える|タブをサイトごと・題の順に並べる
tabs-session|tabs|-|d|cef|save tabs session|開いているタブを残す|今のタブの組を名前を付けて残し、後で開き直す
tabs-search|tabs|-|d|cef|search tabs|タブを言葉で探す|たくさん開いたタブから、言葉で探して移る
tabs-suspend|tabs|-|d|cef|tab suspender|使っていないタブを休ませる|長く見ていないタブを休ませて、メモリを空ける
tabs-limit|tabs|-|d|cef|limit number of tabs|開けるタブの数を決める|決めた数より多く開こうとした時に知らせる
tabs-reload|tabs|-|d|cef|auto refresh tab|決めた間隔で読み直す|選んだタブを、決めた秒数ごとに読み直す
focus-pomodoro|focus|-|d|cefw|pomodoro timer|作業と休みの時間を計る|25 分の作業と 5 分の休みを繰り返して知らせる
focus-block-sites|focus|-|d|cef|block distracting websites|気が散るサイトを閉じる|決めた時間の間、選んだサイトを開けなくする
focus-newtab-todo|focus|-|d|cef|new tab todo|新しいタブに今日やる事を出す|新しいタブを開くたびに、今日の予定を見せる
focus-time-log|focus|-|d|cef|website time tracker|サイトごとの時間を記録する|どのサイトに何分いたかを、端末の中に残す
focus-break|focus|-|d|cef|break reminder|休みを知らせる|決めた間隔で、目と体を休める合図を出す
focus-noise|focus|-|d|cew|white noise|集中用の音を流す|雨や雑音などの音を流す
focus-daily-limit|focus|-|d|cef|daily time limit for websites|サイトの 1 日の上限を決める|選んだサイトを、1 日に決めた分数までにする
read-mode|reading|-|d|cef|reader mode|本文だけで読む|広告や横の欄を外して、本文だけを出す
read-dark|reading|-|d|cef|dark mode for every website|暗い色で読む|どのページも暗い色に変えて、目の疲れを減らす
read-font|reading|-|d|cef|change font on websites|字を読みやすくする|ページの字の形と大きさを変える
read-width|reading|-|d|cef|line width reader|行の幅を決める|横に長すぎる文を、読みやすい幅にする
read-highlight|reading|-|d|cef|web highlighter|線を引いて残す|ページの文に線を引き、後で見返せるようにする
read-progress|reading|-|d|cef|reading progress|読んだ所を覚える|長い記事を、前に読んだ所から開き直す
read-print|reading|-|d|cef|print friendly|すっきり印刷する|広告や余分な欄を外して印刷する
lang-dictionary|language|-|s|cef|popup dictionary|選んだ言葉の意味を出す|言葉を選ぶと、その場に意味を出す
lang-translate-select|language|-|s|cef|translate selected text|選んだ文を訳す|選んだ文だけを、その場で訳す
lang-dual-subtitles|language|-|s|ce|dual subtitles|字幕を 2 つの言葉で出す|動画の字幕の下に、訳した字幕を並べる
lang-read-aloud|language|-|d|cef|text to speech|選んだ文を読み上げる|選んだ文を、端末の声で読み上げる
lang-vocabulary|language|-|d|cef|vocabulary builder|覚えたい言葉を残す|調べた言葉を帳面に残し、後で見返す
write-snippets|writing|-|d|cef|text expander|決まった文をすぐ入れる|短い合図を打つと、決まった文に変える
write-mail-templates|writing|-|d|ce|email templates|メールの定型文を入れる|よく書くメールの文を、1 押しで入れる
write-char-limit|writing|-|d|cef|character counter for text box|入力欄の残り文字数を出す|書いている欄の文字数と、上限までの残りを出す
write-autosave|writing|-|d|cef|form autosave|入力した文を残す|書きかけの文を端末に残し、消えた時に戻す
write-grammar|writing|-|s|ce|grammar checker|文の誤りを見つける|書いた文の誤りと、直した文を出す
write-rephrase|writing|-|s|ce|rephrase text|文を言い換える|選んだ文を、別の言い方にする
form-profile|forms|-|d|cef|autofill forms|よく書く項目を入れる|名前や住所など、よく書く項目を 1 押しで入れる
form-test-data|forms|-|d|cef|fake data filler|試験用の入力を入れる|開発の試験用に、仮の名前や住所を入れる
form-zip-address|forms|-|s|cef|郵便番号 住所 自動入力|郵便番号から住所を入れる|郵便番号を打つと、住所の欄を埋める
form-save-draft|forms|-|d|cef|save form draft|長い申込の途中を残す|長い入力の途中を残し、後で続きから書く
shop-unit-price|shopping|-|d|ce|unit price calculator|100g あたりの値段を出す|商品のページに、量あたりの値段を出す
shop-compare|shopping|-|d|ce|compare products side by side|開いた商品を比べる|開いている商品のページを、1 枚の表にして比べる
shop-total|shopping|-|d|ce|total price with shipping|税と送料込みの合計を出す|商品の値段に、税と送料を足した額を出す
shop-points|shopping|-|d|ce|ポイント還元 実質価格|ポイントを引いた値段を出す|ポイントの還元を引いた、実質の値段を出す
shop-price-history|shopping|-|s|ce|price history|値段の動きを見る|商品の値段が、前と比べて高いか安いかを出す
shop-wishlist|shopping|-|d|ce|universal wishlist|欲しい物を 1 か所に残す|別々の店の欲しい物を、1 つの一覧に残す
page-outline|seo|page-outline|d|cef|seo meta tag checker|ページの題と見出しを調べる|開いているページの題・説明・見出しの並びを出す
seo-broken-links|seo|-|d|cef|broken link checker|切れたリンクを探す|ページの中の、開けないリンクを探す
seo-snippet-preview|seo|-|d|cew|serp preview|検索結果での見え方を確かめる|題と説明が、検索結果でどう見えるかを出す
seo-word-count|seo|-|d|cef|keyword density|言葉の回数を数える|ページの中で、ある言葉が何回出るかを数える
seo-structured-data|seo|-|d|cef|structured data viewer|構造化データを見る|ページに入っている構造化データを、読める形で出す
seo-redirect-path|seo|-|d|cef|redirect checker|転送の道順を見る|開くまでに通った URL と、その種類を出す
seo-hreflang|seo|-|d|cef|hreflang checker|言語の指定を確かめる|ページの言語と地域の指定が合っているかを出す
seo-heavy-images|seo|-|d|cef|find large images on page|重い画像を探す|ページの中の、容量の大きい画像を一覧にする
dev-json-view|dev|-|d|cef|json viewer|JSON を見やすくする|開いた JSON を、たためる形で出す
dev-color-pick|dev|-|d|cef|color picker|画面の色を取る|画面の好きな所の色を、色コードで写す
dev-css-inspect|dev|-|d|cef|css inspector|部品の CSS を見る|ページの部品に乗せると、その CSS を出す
dev-ruler|dev|-|d|cef|page ruler|画面の長さを測る|部品の幅・高さ・間の長さをピクセルで出す
dev-regex|dev|-|d|w|regex tester|正規表現を試す|正規表現が、どの文字に当たるかを出す
dev-timestamp|dev|-|d|cew|unix timestamp converter|時刻の数字を日時にする|Unix 時刻と、読める日時を変え合う
dev-uuid|dev|-|d|w|uuid generator|UUID を作る|UUID を好きな数だけ作る
dev-jwt|dev|-|d|cew|jwt decoder|JWT の中身を読む|JWT を、端末の中だけで開いて中身を出す
dev-cookie-edit|dev|-|d|cef|cookie editor|Cookie を見て直す|開いているサイトの Cookie を見る・直す・消す
dev-user-agent|dev|-|d|cef|user agent switcher|別の端末のふりで開く|開発の確かめ用に、ブラウザの名乗りを変える
dev-headers|dev|-|d|cef|http headers viewer|ヘッダーを見る|開いたページの応答のヘッダーを出す
des-font|design|-|d|cef|what font is this|使われている字の形を調べる|ページの文字に乗せると、字の形と大きさを出す
des-page-colors|design|-|d|cef|website color palette|ページの色を一覧にする|ページで使われている色を、多い順に出す
des-contrast|design|-|d|cefw|contrast checker|色の見やすさを確かめる|文字と地の色の差が、基準を満たすかを出す
des-grid|design|-|d|cef|grid overlay|画面に格子を重ねる|並びの確かめ用に、画面に格子を重ねる
des-mockup|design|-|d|w|screenshot mockup|画面写真に枠を付ける|画面の写真に、端末やブラウザの枠を付ける
des-figma-rename|design|-|d|g|figma rename layers|レイヤーの名前をまとめて変える|選んだレイヤーの名前を、決まりに沿って変える
des-figma-text-ja|design|-|d|g|figma japanese dummy text|日本語の仮の文を流し込む|文字の枠に、長さの合う日本語の仮の文を入れる
des-figma-contrast|design|-|d|g|figma contrast checker|選んだ色の見やすさを確かめる|選んだ文字と地の色の差を、その場で出す
des-figma-export|design|-|d|g|figma export presets|書き出しの設定をまとめて付ける|選んだ部品に、決めた大きさの書き出しを付ける
data-table-sort|data|-|d|cef|sort table on webpage|ページの表を並べ替える|表の見出しを押すと、その列で並べ替える
data-table-filter|data|-|d|cef|filter table on webpage|ページの表を絞り込む|言葉を打つと、表の合う行だけを出す
data-quick-chart|data|-|d|ce|make chart from table|表からグラフを作る|ページの表を選ぶと、グラフにして出す
data-json-to-csv|data|-|d|w|json to csv|JSON を CSV にする|JSON の並びを、表計算で開ける CSV にする
data-csv-to-json|data|-|d|w|csv to json|CSV を JSON にする|CSV を、プログラムで使える JSON にする
data-csv-view|data|-|d|cew|csv viewer|CSV を見やすく開く|CSV を、並べ替えと絞り込みのできる表で開く
media-speed|media|video-speed|d|cef|video speed controller|動画の速さを変える|開いているページの動画と音声の速さを細かく変える
media-loop|media|-|d|cef|loop part of video|動画の一部を繰り返す|始めと終わりを決めて、その間を繰り返す
media-pip|media|-|d|cef|picture in picture|動画を小さい窓で見る|動画を小さい窓に出して、ほかの作業と並べる
media-volume|media|-|d|ce|volume booster|音を大きくする|小さい音の動画を、聞こえる大きさにする
media-subtitle-style|media|-|d|cef|subtitle size and color|字幕を読みやすくする|字幕の大きさ・色・位置を変える
media-resume|media|-|d|cef|resume video where left off|続きから見る|前に止めた所を覚えて、続きから流す
media-sleep-timer|media|-|d|cef|sleep timer for video|決めた時間で止める|決めた分数がたつと、動画を止める
math-ocr|study|-|s|cew|image to latex|数式の画像を LaTeX にする|数式を囲んで撮ると、LaTeX の文字にする
math-copy|study|-|d|cef|copy latex from webpage|ページの数式を LaTeX で写す|ページに出ている数式を、LaTeX の文字で写す
math-preview|study|-|d|w|latex preview|LaTeX を見た目で確かめる|書いた LaTeX を、数式の見た目で出す
study-flashcards|study|-|d|cef|flashcards from selected text|選んだ言葉を暗記カードにする|選んだ言葉と意味を、暗記カードに足す
study-citation|study|-|d|cefw|citation generator|引用の書き方を作る|ページの題・著者・日付から、引用の文を作る
study-quiz|study|-|s|ce|quiz from webpage|読んだページから問題を作る|開いたページの中身から、確かめの問題を作る
acc-read-page|access|-|d|cef|read aloud webpage|ページを読み上げる|開いたページの本文を、端末の声で読み上げる
acc-cursor|access|-|d|cef|big cursor|マウスの印を大きくする|マウスの印を大きく、見つけやすい色にする
acc-zoom-text|access|-|d|cef|zoom text only|字だけ大きくする|画像はそのままで、字だけを大きくする
acc-color-filter|access|-|d|cef|color blind filter|色の見え方を変える|色の区別が付きやすいように、色の組を変える
acc-focus-line|access|-|d|cef|reading ruler|読む行に線を出す|今読んでいる行に、帯を重ねる
acc-font-dyslexia|access|-|d|cef|dyslexia font|読みやすい字の形に変える|字の形と間を、読み違えにくい物に変える
clean-url|privacy|-|d|cef|remove tracking parameters|追跡の文字を消して URL を写す|URL から追跡用の文字を外して写す
priv-password|privacy|-|d|cefw|password generator|強い合言葉を作る|長さと文字の種類を決めて、合言葉を作る
priv-cookie-site|privacy|-|d|cef|clear cookies for this site|このサイトの Cookie だけ消す|開いているサイトの Cookie だけを消す
priv-permissions|privacy|-|d|ce|site permissions viewer|サイトに許した事を見る|開いているサイトに許した権限を、1 枚で出す
priv-blur|privacy|-|d|cef|blur page when away|離れた時に画面をぼかす|決めた時間さわらないと、画面をぼかす
mail-attach|mail|-|d|ce|forgot attachment reminder|添付し忘れを知らせる|文に「添付」とあるのに、物が無い時に知らせる
mail-signature|mail|-|d|ce|email signature switcher|署名を切り替える|送る相手に合わせて、署名を選ぶ
mail-to-task|mail|-|d|ce|email to task|メールをやる事にする|開いたメールを、やる事の一覧に足す
mail-unsubscribe|mail|-|d|ce|unsubscribe links|配信停止のリンクを集める|届いたお知らせの、停止のリンクを一覧にする
meet-attendance|meeting|-|d|ce|meeting attendance|参加者の名簿を残す|会議に入った人の名前と時刻を残す
meet-mute|meeting|-|d|ce|auto mute on join|入る時にマイクを切る|会議に入る時、マイクとカメラを切っておく
meet-timer|meeting|-|d|ce|meeting timer|会議の残り時間を出す|会議の画面に、残りの時間を出す
meet-notes|meeting|-|d|ce|meeting notes template|議事録のひな形を出す|会議の題と参加者を入れた、議事録のひな形を作る
meet-timezone|meeting|-|d|cew|time zone converter|時差を早見する|相手の町の今の時刻と、会える時間を出す
cal-ics|meeting|-|d|w|create ics file|予定をカレンダーに入れる形にする|日時と題から、カレンダーに入れるファイルを作る
soc-hide-shorts|social|-|d|cef|hide short videos|短い動画の欄を隠す|動画サイトの短い動画の欄を、自分の画面から隠す
soc-hide-recommend|social|-|d|cef|hide recommendations|おすすめを隠す|おすすめの欄を、自分の画面から隠す
soc-hide-counts|social|-|d|cef|hide like counts|数を隠す|いいねやフォロワーの数を、自分の画面から隠す
soc-post-count|social|-|d|cef|post character counter|投稿の文字数を出す|書いている投稿の文字数と、残りを出す
soc-ogp-preview|social|-|d|w|ogp preview|貼った時の見え方を確かめる|URL を貼った時の、題と画像の見え方を出す
sell-fee|seller|-|d|w|販売手数料 計算|手数料と利益を計算する|売値と送料から、手数料と残る額を出す
sell-shipping|seller|-|d|w|送料 比較|送料を早見する|大きさと重さから、安い送り方を出す
sell-title-count|seller|-|d|ce|listing title character count|商品名の文字数を出す|出品の画面で、商品名の文字数と上限を出す
sell-template|seller|-|d|ce|listing description template|商品説明の定型文を入れる|決めた商品説明の文を、1 押しで入れる
sell-size-table|seller|-|d|w|size chart maker|サイズの表を作る|寸法を入れると、貼れるサイズの表を作る
sell-barcode|seller|-|d|w|barcode generator|バーコードを作る|数字から、印刷できるバーコードを作る
money-take-home|money|-|d|w|手取り 計算|手取りの目安を出す|月の給料から、手取りの目安を出す
money-loan|money|-|d|w|ローン 返済 シミュレーション|ローンの返済を計算する|借りる額・金利・年数から、月の返済を出す
money-tax|money|-|d|w|消費税 計算|消費税を計算する|税抜きと税込みを変え合う
money-split|money|-|d|w|割り勘 計算|割り勘を計算する|人数と多めに払う人から、1 人の額を出す
money-fx|money|-|s|cew|currency converter|通貨を換算する|選んだ金額を、別の通貨にして出す
money-invoice|money|-|d|w|請求書 作成|請求書を作る|宛先と品目を入れると、請求書の PDF を作る
money-hourly|money|-|d|w|時給 換算|時給に換算する|月給や年収を、時給にして出す
money-compound|money|-|d|w|複利 計算|複利を計算する|積み立ての額と年数から、増え方を出す
ja-wareki|japanese|-|d|cew|和暦 西暦 変換|和暦と西暦を変える|和暦と西暦を変え合う
ja-furigana|japanese|-|d|cef|ふりがな 表示|漢字にふりがなを付ける|ページの漢字に、ふりがなを付ける
ja-kanji-number|japanese|-|d|w|漢数字 変換|漢数字と数字を変える|漢数字と算用数字を変え合う
ja-holiday|japanese|-|d|cew|祝日 一覧|祝日を早見する|今年と来年の祝日を出す
ja-age|japanese|-|d|w|年齢 早見表|生まれ年から年齢を出す|生まれた年から、今年の年齢と干支を出す
ja-genko|japanese|-|d|w|原稿用紙 エディタ|原稿用紙の形で書く|書いた文を、原稿用紙のます目で出す
ja-keigo|japanese|-|s|cew|敬語 変換|ていねいな言い方に直す|書いた文を、仕事で使える敬語に直す
ai-chat-export|ai|-|d|cef|export ai chat to markdown|AI との会話を保存する|AI との会話を、Markdown で保存する
ai-prompt-library|ai|-|d|cef|prompt library|よく使う指示を残す|よく使う指示の文を残し、1 押しで入れる
ai-chat-search|ai|-|d|ce|search chat history|前の会話を探す|前にした AI との会話を、言葉で探す
ai-chat-wide|ai|-|d|cef|wide chat layout|会話の画面を広くする|AI の会話の欄を、画面の幅まで広げる
ai-token-count|ai|-|d|cew|token counter|文の長さの目安を出す|文が、AI にとってどれぐらいの長さかの目安を出す
ai-chat-pin|ai|-|d|ce|bookmark ai answers|答えに印を付ける|後で見たい答えに印を付け、一覧から戻る
ai-select-ask|ai|-|d|cef|ask ai about selected text|選んだ文を AI に送る|選んだ文を、開いている AI の入力欄に送る
sh-dedupe|sheets|-|d|k|remove duplicates google sheets|重複した行を消す|選んだ列を見て、重複した行をまとめる
sh-split|sheets|-|d|k|split text to columns|1 つの欄を分ける|名前や住所を、決めた区切りで別の欄に分ける
sh-merge|sheets|-|d|k|merge sheets|シートを 1 枚にまとめる|同じ形のシートを、1 枚につなげる
sh-clean|sheets|-|d|k|trim spaces google sheets|余分な空白と全角半角を直す|選んだ範囲の空白と、全角と半角のゆれを直す
sh-mail-merge|sheets|-|d|k|mail merge google sheets|行ごとにメールの下書きを作る|表の 1 行ごとに、名前を入れたメールの下書きを作る
sh-invoice|sheets|-|d|k|invoice from spreadsheet|行から請求書を作る|表の行から、請求書の PDF を作る
vs-count-ja|editor|-|d|v|vscode 文字数カウント|書いている文の文字数を出す|開いている文の文字数を、下の帯に出す
vs-zenhan|editor|-|d|v|vscode 全角 半角|全角と半角を直す|選んだ文の全角と半角を変える
vs-date|editor|-|d|v|vscode insert date|日付を入れる|決めた形の日付と時刻を、その場に入れる
vs-md-table|editor|-|d|v|vscode markdown table|Markdown の表を整える|表の列の幅をそろえ、行と列を足す
vs-todo|editor|-|d|v|vscode todo list|やる事の印を一覧にする|書いた「TODO」を集めて、一覧で出す
shopify-size|shop|-|d|h|shopify size chart|サイズの表を出す|商品のページに、サイズの表を出す
shopify-delivery|shop|-|d|h|shopify delivery date|届く日を出す|商品のページに、届く日の目安を出す
shopify-noshi|shop|-|d|h|shopify のし|のしと包装を選べるようにする|注文の時に、のしと包装を選べるようにする
shopify-low-stock|shop|-|d|h|shopify low stock alert|残りが少ない事を知らせる|在庫が決めた数を切ると、店の人に知らせる
wp-toc|shop|-|d|p|wordpress table of contents|記事に目次を付ける|見出しから、記事の目次を作る
wp-broken-links|shop|-|d|p|wordpress broken link checker|ブログの切れたリンクを探す|記事の中の、開けないリンクを一覧にする
wp-ogp|shop|-|d|p|wordpress ogp image|共有用の画像を作る|記事の題から、共有の時に出る画像を作る
`;
