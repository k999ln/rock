import { publicCombinations } from '@/lib/noah-combinations';

export async function GET() {
  try {
    return Response.json(await publicCombinations(), { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ error: '収益Agentを読み込めませんでした。' }, { status: 503 });
  }
}
