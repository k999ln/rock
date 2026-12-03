import type { NoahManagementGroup, NoahManagementView } from '../components/noah-management-groups.ts';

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
