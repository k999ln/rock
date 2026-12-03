// Public document boundary for the Noah/Eve site. APIs, assets, stored work and
// other hardware/campus hosts have their own routing and authorization.
export const MAIN_PAGE_PATHS = [
  '/', '/princeton', '/noah', '/noah/activity', '/noah/saved',
  '/noah/profile', '/noah/preferences', '/noah/help', '/noah/usage',
  '/noah/manage/work', '/noah/manage/store', '/noah/manage/cloud', '/noah/manage/connections',
  '/noah/engineering', '/noah/engineering/combinations', '/noah/combinations',
  '/noah/agents/new', '/noah/agents/verified', '/noah/discover/agent', '/noah/ready/agent',
  '/noah/registration', '/noah/registration/browser', '/noah/publisher',
  '/noah/publish', '/noah/register', '/noah/developers',
  '/noah/devices', '/noah/network', '/noah/shared-compute', '/noah/free-cloud', '/noah/linux', '/noah/esim',
  '/noah/mac/connect', '/noah/purchases', '/noah/marketplace', '/noah/sell',
  '/noah/add', '/noah/add/data', '/noah/outbox', '/noah/my/cloud-results',
  '/noah/revenue-pack', '/noah/first-earning',
  '/noah/review', '/noah/review/intake', '/noah/review/business',
  '/noah/review/teikibin', '/noah/review/pins',
  '/os/eve/combinations', '/account/import/pro',
  '/settings',
  '/signin-with-chatgpt',
];

export const RETIRED_MAIN_PAGE_ROOTS = [
  '/campus', '/fitness', '/fund', '/csv', '/income', '/market', '/wallet',
  '/rocket-star', '/crowdfunding', '/preorder', '/zema/compose',
  '/sky/campus', '/os/sky/campus',
  '/noah/billing', '/noah/compute-grid', '/noah/citations',
  '/noah/visual-scribe', '/noah/add/zoom', '/noah/resale', '/noah/teikibin',
];

export const MAIN_DISCOVERY_PATHS = [
  '/', '/princeton', '/noah', '/noah/help', '/noah/engineering',
];

export const RETIRED_MAIN_EXACT_PATHS = [
  '/privacy', '/rockstaros/guide', '/settings/system',
  '/legal', '/connect/service', '/connect/done',
  '/connect', '/account', '/noah/account',
  '/noah/guides/cowagent-mac', '/noah/goals/health', '/noah/coconala/agent',
  '/noah/my', '/os/eve/remix', '/os/eve',
];

const retiredExact = new Set(RETIRED_MAIN_EXACT_PATHS);
const exact = new Set(MAIN_PAGE_PATHS);
const below = (path, root) => path === root || path.startsWith(root + '/');
const dynamic = /^\/noah\/(?:agents|boards|code|combinations|feedback|invites|library|releases|tasks|tools)\/[^/]+$/;

export function normalizedMainPath(path) {
  try { return decodeURIComponent(path).replace(/\/+$/, '') || '/'; }
  catch { return null; }
}

// Call with the resolved legacy destination, so an old alias cannot expose a
// retired screen. Keep exact segment boundaries (e.g. /fitness is not /fitness2).
export function mainPageStatus(pathname) {
  const path = normalizedMainPath(pathname);
  if (!path) return 404;
  if (retiredExact.has(path) || RETIRED_MAIN_PAGE_ROOTS.some(root => below(path, root))) return 410;
  if (exact.has(path) || dynamic.test(path) || /^\/(?:noah\/engineering|os\/eve)\/combinations\/[^/]+$/.test(path)) return 200;
  // Device claim callbacks and existing installation/deep-link handoffs.
  if (below(path, '/connect') || path === '/install') return 200;
  // These are not documents governed by this policy. Preserve all existing
  // authorization, streaming, callbacks, static assets and other products.
  if (below(path, '/api') || below(path, '/_next') || below(path, '/.well-known') ||
      path.startsWith('/MATOU') || ['/pro', '/mini', '/create', '/avocado-mini'].includes(path) ||
      path === '/offline.html' || /\.(?:js|mjs|css|map|json|xml|txt|vtt|webmanifest|wasm|png|jpg|jpeg|gif|svg|webp|avif|ico|woff2?|ttf|otf|mp4|webm|mp3|wav|pdf|zip|sha256)$/.test(path)) return null;
  return 404;
}

const unavailablePage = (status) => {
  const gone = status === 410;
  const title = gone ? 'このページの公開は終了しました。' : 'ページが見つかりません。';
  const lead = gone
    ? 'ここにあった画面は、今は使えません。Noahのホームから、Agentを探せます。'
    : '住所が変わったか、打ち間違いかもしれません。Noahのホームから、Agentを探せます。';
  // 自分だけで表示できる 1 枚。外の script・font・画像の読み込みに頼らない（ロゴだけ同じ origin）。
  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#080808">
<title>${title} — Noah</title>
<style>
:root{color-scheme:dark}
*{box-sizing:border-box}
body{margin:0;min-height:100dvh;display:grid;place-items:center;padding:24px;background:#080808;color:#f4f4f5;font:16px/1.7 -apple-system,BlinkMacSystemFont,"Hiragino Kaku Gothic ProN","Noto Sans JP",sans-serif}
main{width:min(100%,440px);text-align:center}
img{width:56px;height:56px}
p.code{margin:20px 0 4px;font-size:13px;letter-spacing:.12em;color:#a1a1aa}
h1{margin:0 0 12px;font-size:24px;line-height:1.4;text-wrap:balance;word-break:auto-phrase}
p{margin:0 0 24px;color:#d4d4d8}
form{display:flex;gap:8px;margin:0 0 12px}
input{flex:1;min-width:0;min-height:48px;padding:0 16px;border:1px solid #3f3f46;border-radius:12px;background:#18181b;color:inherit;font:inherit}
button,a.home{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 20px;border-radius:12px;font:inherit;font-weight:700;text-decoration:none;cursor:pointer}
button{border:1px solid #3f3f46;background:#18181b;color:inherit}
a.home{width:100%;border:0;background:#a8480d;color:#fff}
:focus-visible{outline:3px solid #f4f4f5;outline-offset:2px}
</style>
</head>
<body>
<main>
<a href="/noah" aria-label="Noah"><img src="/brand/noah-icon-v2.png" alt="" width="56" height="56"></a>
<p class="code">${status}</p>
<h1>${title}</h1>
<p>${lead}</p>
<form action="/noah" method="get" role="search"><input type="search" name="q" maxlength="200" aria-label="Agentを探す" placeholder="Agentを探す"><button type="submit">探す</button></form>
<a class="home" href="/noah">Noahのホームへ</a>
</main>
</body>
</html>
`;
};

export function mainPageUnavailable(status, method = 'GET') {
  return new Response(method === 'HEAD' ? null : unavailablePage(status), {
    status,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' },
  });
}
