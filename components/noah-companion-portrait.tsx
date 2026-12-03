import Image from 'next/image';
import type { NoahCharacterId } from '@/lib/noah-companion';
import styles from './noah-companion-portrait.module.css';

export type NoahCompanionMood = 'idle' | 'working' | 'ready' | 'celebrate';

export default function NoahCompanionPortrait({ characterId, size = 72, mood = 'idle' }: {
  characterId: NoahCharacterId;
  size?: number;
  mood?: NoahCompanionMood;
}) {
  return <span aria-hidden="true" className={styles.portrait} data-character={characterId} data-companion-mood={mood} style={{ width: size }}>
    <span className={styles.sprite}>
      <Image unoptimized alt="" aria-hidden="true" src={`/brand/companions/${characterId}.png`} width={size} height={size} className={styles.base}/>
      {mood !== 'idle' && <>
        <i className={styles.leftEye}/><i className={styles.rightEye}/>
        {mood === 'working' ? <i className={styles.notebook}><i className={styles.pencil}/></i> : <>
          <i className={styles.rightPaw}/>
          {mood === 'celebrate' && <><i className={styles.leftPaw}/><i className={styles.smile}/></>}
        </>}
      </>}
    </span>
  </span>;
}
