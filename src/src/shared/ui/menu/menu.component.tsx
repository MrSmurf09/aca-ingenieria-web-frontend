// Libraries
import { Menu } from 'antd';

// Styles
import './menu.component.scss';

// Types
import type { MenuComponentProps } from './menu.component.type';

export const MenuComponent = (props: MenuComponentProps) => {
  const defaultProps: MenuComponentProps = {
    mode: 'inline',
    inlineCollapsed: false,
    className: 'menu__container',
  };

  return <Menu {...defaultProps} {...props} />;
};
