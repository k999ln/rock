import { noahManagementHref } from './noah-management-routes.ts';
import { noahUploadId } from './noah-agent-upload.ts';
import type { NoahPageParams } from './noah-page-routes.ts';

export const noahEngineeringSteps = ['create', 'connect', 'test', 'publish'] as const;
export type NoahEngineeringStep = (typeof noahEngineeringSteps)[number];

export function noahEngineeringSelection(params: NoahPageParams) {
  const step = noahEngineeringSteps.find(item => item === params.step) ?? null;
  if (!params.agent) return { step, agent: null };
  try { return { step, agent: noahUploadId(params.agent) }; }
  catch { return { step, agent: null }; }
}

export function noahEngineeringHref(step: NoahEngineeringStep, agent?: string | null, {
  management = false,
  manage,
}: { management?: boolean; manage?: 'sales' | 'listings' } = {}) {
  const agentId = step === 'test' || step === 'publish' ? agent : null;
  if (management) return noahManagementHref('store', step === 'publish' ? 'publish' : 'engineering', { step, agent: agentId, manage });
  const query = new URLSearchParams({ step });
  if (agentId) query.set('agent', agentId);
  if (manage) query.set('manage', manage);
  return '/noah/engineering?' + query;
}
