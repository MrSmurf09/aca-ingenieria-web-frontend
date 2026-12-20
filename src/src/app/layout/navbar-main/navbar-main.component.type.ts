import type { MenuProps } from 'antd';
import type { ItemType } from 'antd/es/menu/interface';

export interface SideNavMainComponentProps extends MenuProps {
  onClick: NonNullable<MenuProps['onClick']>;
  items: ItemType[];
}
