'use client';

import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { NOAH_PROFILE_FIELDS, PROFILE_AVATAR_MAX_LENGTH, type NoahProfileView } from '@/lib/noah-profile-contract';
import { useNoahLocale } from './noah-locale';
import styles from './noah-profile.module.css';

async function prepareAvatar(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024)
    throw new Error('invalid image');
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 192;
    const context = canvas.getContext('2d');
    if (!context || !bitmap.width || !bitmap.height || bitmap.width * bitmap.height > 40_000_000) throw new Error('invalid image');
    const size = Math.min(bitmap.width, bitmap.height);
    context.fillStyle = '#fff';
    context.fillRect(0, 0, 192, 192);
    context.drawImage(bitmap, (bitmap.width - size) / 2, (bitmap.height - size) / 2, size, size, 0, 0, 192, 192);
    for (const quality of [0.8, 0.6, 0.4]) {
      const image = canvas.toDataURL('image/jpeg', quality);
      if (image.startsWith('data:image/jpeg;base64,') && image.length <= PROFILE_AVATAR_MAX_LENGTH) return image;
    }
    throw new Error('image too large');
  } finally {
    bitmap.close();
  }
}

export default function NoahProfileAppearance({
  profile, busy, error, save, beginFileSelection, endFileSelection, close,
}: {
  profile: NoahProfileView;
  busy: boolean;
  error: string;
  save: (input: Record<string, unknown>) => Promise<NoahProfileView | null>;
  beginFileSelection: () => void;
  endFileSelection: () => void;
  close: () => void;
}) {
  const { t } = useNoahLocale();
  const [displayName, setDisplayName] = useState(profile.fields.displayName ?? '');
  const [avatar, setAvatar] = useState<string | null | undefined>();
  const [preparing, setPreparing] = useState(false);
  const [imageError, setImageError] = useState(false);
  const preview = avatar === undefined ? profile.avatar : avatar;
  const imageInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const input = imageInput.current;
    input?.addEventListener('cancel', endFileSelection);
    return () => input?.removeEventListener('cancel', endFileSelection);
  }, [endFileSelection]);

  async function chooseImage(file: File) {
    setPreparing(true);
    setImageError(false);
    try { setAvatar(await prepareAvatar(file)); }
    catch { setImageError(true); }
    finally { setPreparing(false); }
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || preparing || imageError) return;
    const saved = await save({ action: 'appearance', displayName, ...(avatar === undefined ? {} : { avatar }) });
    if (saved) close();
  }

  return <form className={styles.appearanceForm} id="profile-appearance" onSubmit={event => void submit(event)}>
    <label>{t('表示名')}<input name="displayName" autoComplete="off" maxLength={NOAH_PROFILE_FIELDS.displayName.max}
      value={displayName} onChange={event => setDisplayName(event.target.value)} disabled={busy} /></label>
    {preview && (
      /* oxlint-disable-next-line next/no-img-element -- Owner-only bounded JPEG from the editor or profile. */
      <img className={styles.avatarPreview} src={preview} alt="" />
    )}
    <label>{t('プロフィール画像')}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy || preparing}
      ref={imageInput} onClick={beginFileSelection} onChange={event => {
        endFileSelection();
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        if (file) void chooseImage(file);
      }} /></label>
    {preview && <button type="button" disabled={busy || preparing} onClick={() => { setAvatar(null); setImageError(false); }}>{t('画像を削除')}</button>}
    {imageError && <p role="alert">{t('10 MB以下のJPEG・PNG・WebPを選んでください。')}</p>}
    {error && <p role="alert">{error}</p>}
    <div className={styles.actions}>
      <button type="submit" className={styles.primary} disabled={busy || preparing || imageError}>{t('保存')}</button>
      <button type="button" onClick={close} disabled={busy || preparing}>{t('キャンセル')}</button>
    </div>
  </form>;
}
