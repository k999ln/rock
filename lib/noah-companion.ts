/** The server assigns an instance once. Its UUID is an identity, never an access credential. */
const characters = {
  tora: {
    name: 'トラ',
    greeting: 'トラだよ！ 次の登録は、一緒にさっと済ませよう。',
    firstQuestion: 'なんて呼べばいい？',
    welcome: 'おかえり！ 今日も一緒にいこう。',
    saved: '表示名がいるときは、ぼくが用意するよ。送る前に一緒に見よう！',
  },
  mugi: {
    name: 'ムギ',
    greeting: 'ムギです。登録で何度も聞かれること、ひとつずつ覚えるね。',
    firstQuestion: '呼んでほしい名前、教えてくれる？',
    welcome: 'おかえり。今日もそばにいるよ。',
    saved: '表示名を聞かれたら、そっと用意しておくね。送る前に一緒に見よう。',
  },
  sora: {
    name: 'ソラ',
    greeting: 'ソラだよ。登録先で何が必要か、一緒に確かめよう。',
    firstQuestion: '次の登録で使う名前は何にしよう？',
    welcome: 'おかえり。今日は何を手伝おうか。',
    saved: '次は、登録先が表示名を求めているか確かめるよ。送る項目は一緒に確認しよう。',
  },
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
