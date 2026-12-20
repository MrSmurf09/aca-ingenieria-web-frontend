// Components
import { PageCardComponent } from '@shared/ui/page-card/page-card.component';
import { TabsComponent } from '@shared/ui/tabs/tabs.component';
import { CatalogActionsTab } from './catalog-actions.tab';
import { CatalogPermissionsTab } from './catalog-permissions.tab';
import { CatalogRolesTab } from './catalog-roles.tab';
import { CatalogWorkspacesTab } from './catalog-workspaces.tab';

// Libraries
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

// Features
import { useMyPermissionKeysQuery } from '@features/authentication';
import { CATALOG_MANAGE_PERMISSION_KEY } from '@features/user-administration';

// Styles
import './catalog.page.scss';

const TABS = ['roles', 'permissions', 'workspaces', 'actions'] as const;
type CatalogTab = (typeof TABS)[number];

const isCatalogTab = (value: string | null): value is CatalogTab =>
  TABS.includes(value as CatalogTab);

// Catalog administration (user-roles-permissions spec, Flow 24): one page, one tab per catalog table, the active
// tab in `?tab=` so it can be linked. The route guard only checks the workspace (VIEW); edit controls need MANAGE.
export const CatalogPage = () => {
  const [t] = useTranslation('user-administration');
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const activeTab: CatalogTab = isCatalogTab(tabParam) ? tabParam : 'roles';

  const { data: permissionKeys } = useMyPermissionKeysQuery();
  const canManage = permissionKeys?.has(CATALOG_MANAGE_PERMISSION_KEY) ?? false;

  const content: Record<CatalogTab, React.ReactNode> = {
    roles: <CatalogRolesTab canManage={canManage} />,
    permissions: <CatalogPermissionsTab />,
    workspaces: <CatalogWorkspacesTab canManage={canManage} />,
    actions: <CatalogActionsTab canManage={canManage} />,
  };

  return (
    <div className="catalog">
      <PageCardComponent className="catalog__page-card">
        <header className="catalog__header">
          <h1 className="catalog__title">{t('catalog.title')}</h1>
          <p className="catalog__description">{t('catalog.description')}</p>
          {permissionKeys && !canManage && (
            <p className="catalog__read-only">{t('catalog.readOnlyHint')}</p>
          )}
        </header>
        <TabsComponent
          activeKey={activeTab}
          destroyOnHidden
          onChange={(key) => setSearchParams({ tab: key }, { replace: true })}
          items={TABS.map((tab) => ({
            key: tab,
            label: t(`catalog.tabs.${tab}`),
            children: content[tab],
          }))}
        />
      </PageCardComponent>
    </div>
  );
};
