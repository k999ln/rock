import { noahPageTab, type NoahPageParams } from './noah-page-routes.ts';

export const myViews = ['theater', 'agents', 'activity', 'saved'] as const;
export const savedViews = ['results', 'boards', 'roles', 'files'] as const;
export type NoahMyView = (typeof myViews)[number];
export type NoahMySavedView = (typeof savedViews)[number];
export const noahMyTitles: Record<NoahMyView, string> = {
  theater: 'シアター',
  agents: '自分のAgent',
  activity: '実行中',
  saved: '保存したもの',
};

export function noahMySelection(
  params: NoahPageParams,
  legacy?: 'activity' | 'saved',
) {
  const view = legacy ?? noahPageTab(params.view, myViews, 'theater');
  const saved = noahPageTab(
    params.tab,
    savedViews,
    legacy === 'saved' ? 'boards' : 'results',
  );
  return {
    view:
      view === 'saved' && params.tab === 'agents' ? ('agents' as const) : view,
    saved,
  };
}
export function noahMyHref(
  view: NoahMyView,
  saved: NoahMySavedView = 'results',
  params: NoahPageParams = {},
) {
  if (view === 'theater') return '/noah';
  if (view === 'agents') return '/leo';
  if (view === 'activity') return '/noah/activity';
  const query = new URLSearchParams();
  if (view === 'saved') {
    query.set('tab', saved);
    const key = saved === 'files' ? 'job' : saved === 'boards' ? 'board' : null;
    const value = key ? params[key] : null;
    if (key && typeof value === 'string' && value.trim())
      query.set(key, value.trim().slice(0, 160));
  }
  return '/noah/saved?' + query;
}
