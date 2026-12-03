/**
 * 無料の回数と、有料の確かめ。
 *
 * - 無料の回数は端末の中で数える。入れ直すと 0 に戻る（少額の道具なので、ここは追わない）。
 * - 有料の確かめは、鍵を決済の側の確かめ先（BUILD.license.verifyUrl）へ送る。送るのは道具の名前と鍵だけ。
 * - 確かめた結果は LICENSE_TTL_MS の間だけ端末で信じる。その間は通信できなくても使える。解約した鍵は、長くても 24 時間で止まる。
 * - BUILD.license が無い版（開発版）では、有料にできない。売る版は、作る側の検査が license の無い物を通さない。
 */
import { BUILD } from './build.js';
import { load, save } from './store.js';

const KEY = 'gate';
export const LICENSE_TTL_MS = 24 * 3_600_000;

async function read(now) {
  const s = await load(KEY, {});
  let used = Number.isSafeInteger(s.used) && s.used > 0 ? s.used : 0;
  let periodStart = Number.isSafeInteger(s.periodStart) ? s.periodStart : now;
  if (BUILD.periodMs > 0 && now - periodStart >= BUILD.periodMs) {
    used = 0;
    periodStart = now;
  }
  return {
    used,
    periodStart,
    licenseKey: typeof s.licenseKey === 'string' ? s.licenseKey : '',
    paidUntil: Number.isSafeInteger(s.paidUntil) ? s.paidUntil : 0,
  };
}

export async function gateStatus(now = Date.now()) {
  const s = await read(now);
  if (!BUILD.paywall) return { allowed: true, paid: false, left: null };
  if (s.paidUntil > now) return { allowed: true, paid: true, left: null };
  const left = Math.max(0, BUILD.freeUses - s.used);
  return { allowed: left > 0, paid: false, left };
}

/** 1 回使った。有料の間と、無料の線が無い版では数えない。 */
export async function gateSpend(now = Date.now()) {
  const s = await read(now);
  if (!BUILD.paywall || s.paidUntil > now) return;
  await save(KEY, { ...s, used: s.used + 1 });
}

export async function gateActivate(key, now = Date.now()) {
  const trimmed = String(key).trim();
  if (!BUILD.license) return { ok: false, reason: 'not-connected' };
  if (!/^[A-Za-z0-9-]{8,128}$/u.test(trimmed)) return { ok: false, reason: 'format' };
  let body;
  try {
    const res = await fetch(BUILD.license.verifyUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ product: BUILD.id, key: trimmed }),
    });
    if (!res.ok) return { ok: false, reason: 'server' };
    body = await res.json();
  } catch {
    return { ok: false, reason: 'network' };
  }
  if (!body || body.valid !== true) return { ok: false, reason: 'invalid' };
  const until = Number.isSafeInteger(body.until) ? Math.min(body.until, now + LICENSE_TTL_MS) : now + LICENSE_TTL_MS;
  const s = await read(now);
  await save(KEY, { ...s, licenseKey: trimmed, paidUntil: until });
  return { ok: true, until };
}

/** 保存した鍵で、有料の状態を確かめ直す（画面を開いた時に呼ぶ）。残りが半分を切るまでは通信しない。 */
export async function gateRefresh(now = Date.now()) {
  const s = await read(now);
  if (!s.licenseKey || !BUILD.license || s.paidUntil - now > LICENSE_TTL_MS / 2) return;
  await gateActivate(s.licenseKey, now);
}
