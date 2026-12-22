// Components
import { LoaderComponent } from '@shared/ui/loader/loader.component';
import { NavbarMainComponent } from '@app/layout/navbar-main/navbar-main.component';
import { SideNavMainComponent } from '@app/layout/side-nav-main/side-nav-main.component';

// Hooks
import { useDimensions } from '@shared/lib/hooks/dimensions.hooks';

// Libraries
import { useMemo } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';

// Features
import { setStateAuthenticationReducer, useUserRolesQuery } from '@features/authentication';
import type { PermissionModule } from '@features/authentication';

//Styles
import './inner-content.route.scss';

// Translations
import { i18n } from '@shared/translations/i18n';

// Types
import type { RootState } from '@/app/store/root-reducer.store';
import type { PermissionRouteModule } from './routes.type';
import type { ItemType } from 'antd/es/menu/interface';
import type { MenuProps } from 'antd';

// Icons
import {
  NAV_ICON_FALLBACK,
  NAV_ICONS,
} from '@shared/lib/core/constants/navigation/nav-icons.const';

// Utils
import { getNavigableModules } from './nav-menu.util';

function getOptions(item: PermissionModule): PermissionRouteModule {
  const iconKey = item.icon as keyof typeof NAV_ICONS;
  const IconComponent = NAV_ICONS[iconKey] ?? NAV_ICON_FALLBACK;
  const icon = <IconComponent />;

  return {
    label: item.label,
    key: item.key,
    icon: icon,
    type: item?.group || undefined,
    route: item?.route || '/',
    ...(item.module?.length && { children: item.module.map(getOptions) }),
  };
}

function buildPermissionsMenu(permissionTree: PermissionModule[]): PermissionRouteModule[] {
  const items = getNavigableModules(permissionTree);
  const noGroup = items.filter((item) => item.group === 0).map(getOptions);
  const groupItems = items.filter((item) => item.group === 1).map(getOptions);

  // No empty settings group header for users without any administration module.
  if (groupItems.length === 0) return noGroup;

  return [
    ...noGroup,
    {
      icon: <></>,
      key: 'config',
      type: 'group',
      label: i18n.t('navbar:configurationGroup'),
      children: groupItems,
    },
  ];
}

export const InnerContent = () => {
  const { isDrawer } = useSelector((state: RootState) => state.AuthenticationReducer);
  const { widthSize } = useDimensions();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { data: userRoles, isFetchedAfterMount } = useUserRolesQuery();

  const permissionsState = useMemo<PermissionRouteModule[]>(() => {
    if (!userRoles) return [];
    const resPermission: PermissionModule[] = JSON.parse(JSON.stringify(userRoles));
    return buildPermissionsMenu(resPermission);
  }, [userRoles]);

  const handleMenuClick: MenuProps['onClick'] = ({ key, keyPath }) => {
    const findItemByKey = (items: PermissionRouteModule[], key: string | number) =>
      items.find((item) => item.key === key);

    const navigateToRoute = (item: PermissionRouteModule | undefined) => {
      if (item && item.route) {
        if (widthSize < 768) dispatch(setStateAuthenticationReducer('isDrawer', !isDrawer));
        navigate(item.route, { replace: true });
      }
    };

    if (keyPath.length > 1) {
      const childKey = Number(keyPath[0]);
      const parentKey = Number(keyPath[1]);

      let parentItem = findItemByKey(permissionsState, parentKey);
      if (!parentItem) {
        const configItem = findItemByKey(permissionsState, 'config');
        parentItem = findItemByKey(configItem?.children || [], parentKey);
      }

      const childItem = findItemByKey(parentItem?.children || [], childKey);
      navigateToRoute(childItem);
    } else {
      let selectedItem = findItemByKey(permissionsState, Number(key));
      if (!selectedItem) {
        const configItem = findItemByKey(permissionsState, 'config');
        selectedItem = findItemByKey(configItem?.children || [], Number(key));
      }
      navigateToRoute(selectedItem);
    }
  };

  return (
    <div className="inner-content">
      {widthSize > 768 && (
        <SideNavMainComponent
          onClick={(e) => handleMenuClick(e)}
          items={permissionsState as ItemType[]}
        />
      )}
      <div className={`inner-content__drawer-${isDrawer ? 'closed' : 'open'}`}>
        <NavbarMainComponent
          onClick={(e) => handleMenuClick(e)}
          items={permissionsState as ItemType[]}
        />
        <div className="inner-content__wrapper">
          {/* The guards read the tree: a page renders once the current one has arrived. */}
          {isFetchedAfterMount ? <Outlet /> : <LoaderComponent />}
        </div>
      </div>
    </div>
  );
};
