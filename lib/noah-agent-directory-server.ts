import { skyToolPackageStore } from './sky-tool-package-store';
import { mergeNoahMarketplaceDirectory } from './noah-marketplace-directory';
import { env } from 'cloudflare:workers';
import { database } from './fund-store';
import { noahAllowed, parseNoahFlags } from './noah-flags';
import { readNoahDirectory } from './noah-agent-directory';
import { noahRevenueDirectory, isNoahRevenueProject } from './noah-revenue-directory';
import { noahCloudSupported } from './noah-cloud-contract';
import { withNoahCloudAvailability } from './noah-project-api';
import { noahVerifiedDirectory, mergeNoahVerifiedDirectory } from './noah-verified-directory';
import { noahGeneratedPinsPublic } from './noah-pin-review';
import { withNoahAssignedPinVideo } from './noah-assigned-pin-videos';
export async function noahAgentDirectory(target?: { id?: string; family?: string | null; reviewer?: boolean; showGeneratedPins?: boolean }) {
  const config = env as unknown as Record<string, string | undefined> & {
    BUCKET?: R2Bucket;
    NOAH_PINS_PUBLIC?: string;
  };
  const listed = noahAllowed(parseNoahFlags(config), 'list', target?.reviewer === true);
  const showGeneratedPins = target?.showGeneratedPins === true || await noahGeneratedPinsPublic(config.BUCKET, config);
  const scoped = Boolean(target?.id || target?.family);
  const lookup = target?.id ? { id: target.id, family: target.family ?? null } : undefined;
  const [collected, revenue, verified, marketplace] = await Promise.all([
    readNoahDirectory({ db: database(), bucket: config.BUCKET, listed, showGeneratedPins }, lookup),
    listed && (!scoped || (!target?.family && !!target?.id && await isNoahRevenueProject(target.id))) ? noahRevenueDirectory() : Promise.resolve([]),
    listed ? noahVerifiedDirectory() : Promise.resolve([]),
    !scoped ? skyToolPackageStore(database()).listRegistry({ forTimeline: true }) : Promise.resolve([]),
  ]);
  const cloudEnabled = listed && Boolean(config.NOAH_CLOUD_URL && config.NOAH_CLOUD_KEY);
  const entries = [...withNoahCloudAvailability(mergeNoahVerifiedDirectory(collected, verified), cloudEnabled, noahCloudSupported(config.NOAH_CLOUD_MODE)), ...revenue];
  const result = scoped ? entries : await mergeNoahMarketplaceDirectory(entries, marketplace);
  return result.map(entry => {
    const card = withNoahAssignedPinVideo(entry.card);
    return card === entry.card ? entry : { ...entry, card };
  });
}

export async function findNoahAgentEntry(id: string, family: string | null = null) {
  return (await noahAgentDirectory({ id, family })).find(row => family !== null ? row.families.includes(family) : row.card.feedbackId === id || row.card.id === id);
}
