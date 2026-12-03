/** 保存先。拡張機能では chrome.storage.local、Web のページでは localStorage。どちらも端末の中だけに置く。 */
const ext = typeof chrome !== 'undefined' && !!chrome.storage?.local;

export const isExtension = ext;

export async function load(key, fallback) {
  if (ext) {
    const got = await chrome.storage.local.get(key);
    return got[key] ?? fallback;
  }
  try {
    const raw = localStorage.getItem(`small-tools:${key}`);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export async function save(key, value) {
  if (ext) {
    await chrome.storage.local.set({ [key]: value });
    return;
  }
  try {
    localStorage.setItem(`small-tools:${key}`, JSON.stringify(value));
  } catch {
    // 保存できない時（プライベートの窓など）は、その場の動作だけ続ける。
  }
}
