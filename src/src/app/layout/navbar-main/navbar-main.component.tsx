//Asset
import { SharedIcons } from '@assets/index';

// Components - shared
import { ChangeTranslationsComponent } from '@shared/ui/change-translations/change-translations.component';
import { MenuComponent } from '@shared/ui/menu/menu.component';
import { DrawerComponent } from '@shared/ui/drawer/drawer.component';
import { AvatarComponent } from '@shared/ui/avatar/avatar.component';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { ThemeToggleComponent } from '@shared/ui/theme-toggle/theme-toggle.component';

// Hooks
import { useDimensions } from '@shared/lib/hooks/dimensions.hooks';
import { useTheme } from '@shared/lib/hooks/theme.hooks';

// Libraries
import { Dropdown } from 'antd';
import { flushSync } from 'react-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { FiChevronDown, FiLogOut, FiSidebar, FiUser } from 'react-icons/fi';

// Features
import {
  clearKeysAuthenticationService,
  getTokenAuthenticationService,
  logoutAuthenticationService,
  setMultiStateAuthenticationReducer,
  setStateAuthenticationReducer,
} from '@features/authentication';
import { useMyProfileQuery } from '@features/settings-profile';
import { UserAvatarComponent } from '@features/user-avatar';

// Reducers
import { setStateUiReducer } from '@app/store/ui.reducer';

// Styles
import './navbar-main.component.scss';

// Types
import type { SideNavMainComponentProps } from './navbar-main.component.type';
import type { RootState } from '@/app/store/root-reducer.store';
import type { MenuProps } from 'antd';

export const NavbarMainComponent = (props: SideNavMainComponentProps) => {
  const dispatch = useDispatch();
  const { isDrawer } = useSelector((state: RootState) => state.AuthenticationReducer);

  const { widthSize } = useDimensions();

  const navigate = useNavigate();

  const queryClient = useQueryClient();

  const [t] = useTranslation('navbar');

  const { theme, setTheme } = useTheme();
  const isDark = theme === 'dark';

  // The signed-in user's own profile (GET /user/me); the same cache entry feeds the profile page.
  const { data: profile } = useMyProfileQuery();

  const handleLogout = () => {
    const token = getTokenAuthenticationService();
    if (!token) return;
    logoutAuthenticationService(token)
      .then(() => {
        dispatch(
          setMultiStateAuthenticationReducer({
            isLogged: false,
            userLogged: undefined,
          })
        );
        clearKeysAuthenticationService();
        // Drop every cached query so the next account never sees this one's data (e.g. its profile).
        queryClient.clear();
        navigate('/login', {
          replace: true,
        });
      })
      .catch((error) => {
        dispatch(
          setStateUiReducer('notificationAlert', {
            type: 'error',
            message: error?.message,
            description: error?.description,
          })
        );
      });
  };

  const userMenuItems: MenuProps['items'] = [
    {
      key: 'profile',
      icon: <FiUser />,
      label: t('myProfile'),
      onClick: () => navigate('/settings'),
    },
    { type: 'divider' },
    { key: 'logout', icon: <FiLogOut />, label: t('logout'), danger: true, onClick: handleLogout },
  ];

  // The whole screen cross-fades between the themes where the browser can (View Transitions), instead of jumping.
  const changeTheme = (next: 'light' | 'dark') => {
    const doc = document as Document & { startViewTransition?: (update: () => void) => unknown };
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!doc.startViewTransition || reduceMotion) {
      setTheme(next);
      return;
    }
    doc.startViewTransition(() => flushSync(() => setTheme(next)));
  };

  const handleDrawer = () => {
    dispatch(setStateAuthenticationReducer('isDrawer', !isDrawer));
  };

  return (
    <>
      <div className="navbar-main">
        <ButtonComponent
          icon={<FiSidebar />}
          className={`navbar-main__btn-menu${isDrawer ? '' : ' navbar-main__btn-menu--open'}`}
          aria-label={t('toggleMenu')}
          onClick={() => handleDrawer()}
        />
        <div className="navbar-main__content">
          <ThemeToggleComponent
            checked={isDark}
            label={t('darkTheme')}
            onChange={(checked) => changeTheme(checked ? 'dark' : 'light')}
          />
          <ChangeTranslationsComponent />
          <Dropdown menu={{ items: userMenuItems }} trigger={['click']} placement="bottomRight">
            <button type="button" className="navbar-main__user" aria-label={t('userMenu')}>
              {profile ? (
                <UserAvatarComponent
                  userId={profile.id}
                  avatarFileId={profile.avatarFileId}
                  name={profile.name}
                  size={36}
                />
              ) : (
                <AvatarComponent size={36} />
              )}
              <span className="navbar-main__name">{profile?.name}</span>
              <FiChevronDown className="navbar-main__chevron" aria-hidden="true" />
            </button>
          </Dropdown>
        </div>
      </div>
      {widthSize < 768 && (
        <DrawerComponent
          placement={'left'}
          size={280}
          rootClassName="nav-drawer"
          open={!isDrawer}
          onClose={() => handleDrawer()}
          title={<SharedIcons.IconLogoNavContract className="nav-drawer__logo" />}
        >
          <MenuComponent mode="inline" inlineCollapsed={isDrawer} {...props} />
        </DrawerComponent>
      )}
    </>
  );
};
