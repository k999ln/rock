import type { NoahManagementGroup, NoahManagementView } from '../components/noah-management-groups.ts';

import type { NoahPageParams } from './noah-page-routes.ts';

export function legacyWorkManagementHref(params: NoahPageParams) {
  const view = params.view === 'saved' || params.view === 'revenue' ? params.view : 'activity';
  const query = new URLSearchParams({ view });
  for (const [key, value] of Object.entries(params)) {
    if (key === 'view' || value === undefined) continue;
    for (const item of Array.isArray(value) ? value : [value]) query.append(key, item);
  }
  return noahManagementHref('store') + '?' + query;
}

export function noahManagementHref(
  group: NoahManagementGroup['id'],
  view?: NoahManagementView,
  params: Record<string, string | null | undefined> = {},
) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) query.set(key, value);
  }
  if (view) query.set('view', view);
  return `/noah/manage/${group}${query.size ? '?' + query : ''}`;
}
