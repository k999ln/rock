import Image from 'next/image';
import type { NoahCharacterId } from '@/lib/noah-companion';

export default function NoahCompanionPortrait({ characterId, size = 72 }: { characterId: NoahCharacterId; size?: number }) {
  return <Image unoptimized alt="" aria-hidden="true" src={`/brand/companions/${characterId}.png`} width={size} height={size} style={{ objectFit: 'contain', imageRendering: 'pixelated', maxWidth: '100%' }} />;
}
