import { noahAssignedPinVideos } from './noah-assigned-pin-videos.ts';
import { rankNoahDirectory } from './noah-directory-ranking.ts';
import { sha256Hex } from './noah-connect-requirements.ts';
import { NOAH_COLLECTION_SOURCES } from './noah-collection.ts';
import { selectNoahDirectory, type DirectoryEntry } from './noah-agent-directory.ts';
import { createNoahBoardsStore } from './noah-boards-store.ts';
import { ownerScopeFor } from './owner-intent.ts';
import type { PinsApiDependencies } from './noah-pins-api.ts';
import { noahFirstJobs } from './noah-first-jobs.ts';
import { noahAllowed } from './noah-flags.ts';
import { NOAH_PIN_TOPIC_LABELS } from './noah-pins.ts';
export function createNoahDirectoryApi(deps: PinsApiDependencies & { directory: (options?: { reviewer?: boolean; showGeneratedPins?: boolean }) => Promise<DirectoryEntry[]> }) {
  return async (request: Request) => {
    const json = (data: unknown, status=200) => Response.json(data, {status, headers:{'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff'}});
    try {
      if (request.method !== 'GET') return json({error:'method_not_allowed'},405);
      const params=new URL(request.url).searchParams, source=params.get('source')??'', q=params.get('q')??'', cursor=params.get('cursor')??'0';
      const order=params.get('order')??'hot', topic=params.get('topic')??'';
      if(topic && !Object.hasOwn(NOAH_PIN_TOPIC_LABELS,topic)) return json({error:'カテゴリを確認してください。'},400);
      if (!['','noah','discovered',...NOAH_COLLECTION_SOURCES].includes(source) || q.length>200 || !/^(0|[1-9]\d{0,5})(?:\.[a-f0-9]{64})?$/.test(cursor) || (order!=='hot' && order!=='new')) return json({error:'一覧の条件を確認してください。'},400);
      let owner: string|null=null;
      try {owner=await deps.authenticate(request);} catch(error) {if (!(error instanceof Error && error.message==='UNAUTHORIZED')) throw error;}
      const reviewer = !!owner && (deps.reviewers ?? []).includes(owner);
      const hidden = new Set(owner ? (await deps.db.prepare('SELECT family_id FROM noah_pin_hidden WHERE owner_id=?').bind(owner).all<{family_id:string}>()).results.map(r=>r.family_id) : []);
      const visible=(await deps.directory(reviewer ? { reviewer: true, showGeneratedPins: true } : undefined)).filter(e=>!e.families.some(id=>hidden.has(id)));
      const matching=topic?visible.filter(entry=>entry.card.topic===topic):visible;
      const store=createNoahBoardsStore({...deps,decoratePins:undefined});
      const selected=selectNoahDirectory(matching,source,q,order);
      const ranked = order === 'hot' ? await rankNoahDirectory(selected, deps.db, owner ? await store.personal(owner) : []) : selected;
      const showHomeVideos = params.get('homeVideos') === '1' && order === 'hot' && !source && !topic && !q;
      const homeVideos = new Set<string>();
      if (showHomeVideos) for (const { card } of ranked) {
        const id = card.feedbackId ?? card.id;
        if (card.pinVideo && !card.marketplace?.cover && noahAssignedPinVideos.get(id)?.url === card.pinVideo.url) homeVideos.add(id);
      }
      const isHomeVideo = ({ card }: DirectoryEntry) => homeVideos.has(card.feedbackId ?? card.id);
      const all = homeVideos.size ? [...ranked.filter(isHomeVideo), ...ranked.filter(entry => !isHomeVideo(entry))] : ranked;
      // A changed ranking or account must never silently skip an unseen card.
      const fingerprint=await sha256Hex(JSON.stringify([owner,source,q,topic,order,showHomeVideos,all.map(e=>e.card.feedbackId??e.card.id)]));
      const [position,previous]=cursor.split('.');
      if(previous && previous!==fingerprint)return json({error:'一覧が更新されました。読み直してください。',restart:true,ownerScope:owner?await ownerScopeFor(owner):null},409);
      const offset=Number(position), page=all.slice(offset,offset+20);
      const pins=await store.pins(page.flatMap(e=>e.families.slice(0,1)),owner), byId=new Map(pins.map(p=>[p.id,p]));
      const items = page.map(entry => {
        const card = isHomeVideo(entry) ? { ...entry.card, homeVideo: true as const } : entry.card;
        const pin = byId.get(card.id);
        if (!pin) return card;
        if (card.marketplace?.kind === 'package') return { ...card, savedIn: pin.savedIn };
        return { ...card, ...pin, topic: card.topic, feedbackId: card.feedbackId, sources: card.sources };
      });
      const firstJobs = offset === 0 && params.get('firstJobs') === '1'
        ? await noahFirstJobs(visible, noahAllowed(deps.flags, 'ask', false), deps.now?.())
        : undefined;
      const rollup=store.rollupIfDue().catch(()=>undefined);
      if(deps.waitUntil)deps.waitUntil(rollup);else await rollup;
      return json({items,total:all.length,nextCursor:offset+20<all.length?`${offset+20}.${fingerprint}`:null,ownerScope:owner?await ownerScopeFor(owner):null,firstJobs});
    } catch {return json({error:'一覧を読み込めませんでした。再試行してください。'},503);}
  };
}
