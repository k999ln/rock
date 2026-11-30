import { collectionUrl } from './noah-collection.ts';

export function xAgentProject(value) {
  try {
    const url = new URL(value), parts = url.pathname.split('/').filter(Boolean);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
    if (url.hostname === 'github.com' && parts.length >= 2 && parts.slice(0, 2).every(p => /^[A-Za-z0-9_.-]+$/.test(p)) && !['search', 'topics', 'orgs', 'users', 'settings'].includes(parts[0])) return `https://github.com/${parts[0].toLowerCase()}/${parts[1].replace(/\.git$/, '').toLowerCase()}`;
    if (url.hostname === 'huggingface.co' && parts[0] === 'spaces' && parts.length >= 3 && parts.slice(1, 3).every(p => /^[A-Za-z0-9_.-]+$/.test(p))) return `https://huggingface.co/spaces/${parts[1]}/${parts[2]}`;
  } catch { /* not a supported project URL */ }
  return null;
}

/** 配布元の URL を、比べられる形にする。GitHub と HF の Space は小文字の決まった形、他は https の origin と path だけ。 */
export function projectUrl(value) {
  const known = xAgentProject(value);
  if (known) return known;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return null;
    return collectionUrl(`${url.origin}${url.pathname.replace(/\/+$/u, '') || '/'}`);
  } catch { return null; }
}
