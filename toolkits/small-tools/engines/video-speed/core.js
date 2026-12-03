/** 動画と音声の再生の速さ（決まった式）。保存や取り出しはしない。変えるのは、ページがもともと持つ再生の速さの設定だけ。 */
export const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3];
export const SPEED_MIN = 0.1;
export const SPEED_MAX = 4;

export const clampSpeed = (rate) => Math.round(Math.min(SPEED_MAX, Math.max(SPEED_MIN, Number(rate) || 1)) * 100) / 100;

/** ページの中で動かす関数（外の変数を使えない）。rate が null の時は、今の速さを読むだけ。 */
export function applySpeed(rate) {
  const media = [...document.querySelectorAll('video, audio')];
  if (rate !== null) for (const item of media) item.playbackRate = rate;
  return { count: media.length, rate: media[0]?.playbackRate ?? null };
}
