/** The server assigns an instance once. Its UUID is an identity, never an access credential. */
const characters = {
  tora: { name: 'トラ', greeting: 'トラだよ！ 次の登録は、一緒にさっと済ませよう。' },
  mugi: { name: 'ムギ', greeting: 'ムギです。登録で何度も聞かれること、ひとつずつ覚えるね。' },
  sora: { name: 'ソラ', greeting: 'ソラだよ。登録先で何が必要か、一緒に確かめよう。' },
} as const;

export type NoahCharacterId = keyof typeof characters;
export type NoahCompanion = { id: string; characterId: NoahCharacterId };
export const noahCharacter = (id: NoahCharacterId) => characters[id];
const characterIds: readonly NoahCharacterId[] = ['tora', 'mugi', 'sora'];

/** An Agent keeps the same character wherever its stable ID appears. */
export function agentCharacterId(agentId: string): NoahCharacterId {
  let hash = 2166136261;
  for (const letter of agentId) hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619);
  return characterIds[(hash >>> 0) % characterIds.length];
}

export function drawNoahCompanion(): NoahCompanion {
  const id = crypto.randomUUID();
  return { id, characterId: agentCharacterId(id) };
}
