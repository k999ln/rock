import { notFound, permanentRedirect } from 'next/navigation';
import { NOAH_LOCALES } from '@/lib/noah-i18n';
import { noahEngineeringHref, noahEngineeringSelection } from '@/lib/noah-engineering';
import { legacyWorkManagementHref } from '@/lib/noah-management-routes';
import type { NoahPageParams } from '@/lib/noah-page-routes';
import { noahManagementGroups, type NoahManagementView } from '@/components/noah-management-groups';
import NoahManagementPage from '@/components/noah-management-page';
import NoahWorkPage from '@/components/noah-work-page';
import NoahSaved from '@/components/noah-saved';
import NoahLibrary from '@/components/noah-library';
import NoahEngineering from '@/components/noah-engineering';
import NoahOutbox from '@/components/noah-outbox';
import NoahFirstEarning from '@/components/noah-first-earning';
import { SkyPurchases } from '@/components/sky-commerce';
import NoahProfileUsage from '@/components/noah-profile-usage';
import NoahUsageDashboard from '@/components/noah-usage-dashboard';
import SkyLinuxService from '@/components/sky-linux-service';
import FreeCloudSettings from '@/app/sky/free-cloud/page';
import EsimCatalogPage from '@/app/sky/esim/page';
import NoahCloudConnectionStatus from '@/components/noah-cloud-connection-status';
import SkyConnectedRuntime from '@/components/sky-connected-runtime';
import SkyNetwork from '@/components/sky-network';
import { RockstarDeviceAuthorization } from '@/components/rockstar-device-authorization';
import NoahRegistrationBrowser from '@/components/noah-registration-browser';
import NoahRevenuePack from '@/components/noah-revenue-pack';

type Props = {
  params: Promise<{ group: string }>;
  searchParams: Promise<NoahPageParams>;
};

export async function generateMetadata({ params }: Pick<Props, 'params'>) {
  const { group } = await params;
  const title = noahManagementGroups.find(item => item.id === group)?.label;
  return { title: title ? `${title} — Noah` : 'Noah', robots: { index: false, follow: false } };
}

function managementPanel(view: NoahManagementView, query: NoahPageParams) {
  const value = (key: string) => typeof query[key] === 'string' ? query[key] : undefined;
  switch (view) {
    case 'activity': return <NoahWorkPage embedded management />;
    case 'saved': return <NoahSaved params={query} management />;
    case 'revenue': return <NoahRevenuePack />;
    case 'agents': return <NoahLibrary embedded createHref={noahEngineeringHref('create', null, { management: true }) + '#engineering-work'} />;
    case 'engineering':
    case 'publish': {
      const { step, agent } = noahEngineeringSelection(query);
      return <NoahEngineering
        step={view === 'publish' ? 'publish' : step === 'publish' ? null : step}
        agent={agent}
        management
        manageSales={query.manage === 'sales'}
        manageListings={query.manage === 'listings'}
        draftLocale={NOAH_LOCALES.find(locale => locale === query.lang)}
      />;
    }
    case 'outbox': return <NoahOutbox embedded />;
    case 'sales': return <NoahFirstEarning embedded />;
    case 'purchases': return <SkyPurchases embedded />;
    case 'usage': {
      const scope = query.scope === 'publisher' ? 'publisher' : 'personal';
      const agent = value('agent') ?? '';
      return <>
        <NoahProfileUsage />
        <NoahUsageDashboard key={`${scope}/${agent}`} initialScope={scope} agent={agent} management>
          <section id="cloud-results"><SkyLinuxService resultsOnly embedded /></section>
        </NoahUsageDashboard>
      </>;
    }
    case 'settings': return <FreeCloudSettings />;
    case 'esim': return <EsimCatalogPage />;
    case 'status': return <NoahCloudConnectionStatus />;
    case 'devices': return <SkyConnectedRuntime embedded initialAgent={value('agent')} />;
    case 'network': return <SkyNetwork />;
    case 'pair':
    case 'mac': {
      const code = Array.isArray(query.user_code) ? query.user_code[0] : query.user_code;
      return <RockstarDeviceAuthorization key={view} initialCode={code} noah={view === 'mac'} />;
    }
    case 'registration': return <NoahRegistrationBrowser job={value('job') ?? ''} provider={value('provider') ?? ''} />;
  }
}

export default async function Page({ params, searchParams }: Props) {
  const [{ group }, query] = await Promise.all([params, searchParams]);
  if (group === 'work') permanentRedirect(legacyWorkManagementHref(query));
  const category = noahManagementGroups.find(item => item.id === group);
  if (!category) notFound();
  const view = group === 'store' && query.view === 'revenue'
    ? 'revenue'
    : category.items.find(([key]) => key === query.view)?.[0] ?? category.items[0][0];
  return <NoahManagementPage groupId={category.id} view={view}>
    {managementPanel(view, query)}
  </NoahManagementPage>;
}
