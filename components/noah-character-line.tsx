'use client';

import type { ReactNode } from 'react';
import { noahCharacter, type NoahCharacterId } from '@/lib/noah-companion';
import NoahCompanionPortrait, { type NoahCompanionMood } from './noah-companion-portrait';
import { useNoahLocale } from './noah-locale';
import styles from './noah-character-line.module.css';

export default function NoahCharacterLine({ characterId, mood, children }: {
  characterId: NoahCharacterId;
  mood?: NoahCompanionMood;
  children?: ReactNode;
}) {
  const { t } = useNoahLocale();
  const name = t(noahCharacter(characterId).name);
  return <div className={styles.line}>
    <NoahCompanionPortrait characterId={characterId} mood={mood} size={children ? 44 : 32} />
    <div>
      <strong>{children ? name : t('担当キャラクター · {name}', {name})}</strong>
      {children && <div>{children}</div>}
    </div>
  </div>;
}
