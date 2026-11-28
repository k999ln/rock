const encode = (v: string) => new TextEncoder().encode(v);
export async function automationSignature(key: string, time: string) {
  const k = await crypto.subtle.importKey(
    'raw',
    encode(key),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return Array.from(
    new Uint8Array(
      await crypto.subtle.sign(
        'HMAC',
        k,
        encode(`${time}\nPOST\n/api/noah/automation/tick\n{}`),
      ),
    ),
    (b) => b.toString(16).padStart(2, '0'),
  ).join('');
}
export async function automationWakeAuthorized(
  request: Request,
  key: string | undefined,
  now = Date.now(),
) {
  const time = request.headers.get('x-noah-time') ?? '',
    signature = request.headers.get('x-noah-signature') ?? '';
  if (
    new URL(request.url).pathname !== '/api/noah/automation/tick' ||
    request.method !== 'POST' ||
    !key ||
    key.length < 32 ||
    !/^\d{13}$/.test(time) ||
    Math.abs(now - Number(time)) > 60000 ||
    !/^[a-f0-9]{64}$/.test(signature)
  )
    return false;
  if (
    request.headers.get('content-length') &&
    Number(request.headers.get('content-length')) > 2
  )
    return false;
  const reader = request.body?.getReader();
  if (!reader) return false;
  let bytes = 0,
    body = '';
  try {
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      bytes += part.value.length;
      if (bytes > 2) return false;
      body += new TextDecoder().decode(part.value);
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  if (body !== '{}') return false;
  const expected = await automationSignature(key, time);
  let diff = 0;
  for (let i = 0; i < 64; i++)
    diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  return diff === 0;
}
