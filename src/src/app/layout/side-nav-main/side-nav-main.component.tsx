// Assets
import { SharedIcons } from '@assets/index';

// Components - shared
import { MenuComponent } from '@shared/ui/menu/menu.component';

//Libraries
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

//Styles
import './side-nav-main.component.scss';

//Types
import type { RootState } from '@/app/store/root-reducer.store';
import type { SideNavMainComponentProps } from './side-nav-main.component.type';

export const SideNavMainComponent = (props: SideNavMainComponentProps) => {
  const { t } = useTranslation('common');
  const { isDrawer } = useSelector((state: RootState) => state.AuthenticationReducer);

  return (
    <div className={`side-nav-main${isDrawer ? '__close' : '__open'}`}>
      <div className="side-nav-main__info">
        {isDrawer ? (
          <SharedIcons.IconLogoNavContract className="side-nav-main__info__logo" />
        ) : (
          <div className="side-nav-main__brand">
            <SharedIcons.IconLogoNavContract className="side-nav-main__brand-logo" />
            <span className="side-nav-main__brand-name">{t('appName')}</span>
          </div>
        )}
      </div>
      <MenuComponent
        mode="inline"
        inlineCollapsed={isDrawer}
        className="side-nav-main__menu"
        {...props}
      />
    </div>
  );
};
