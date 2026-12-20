import type { ItemType } from 'antd/es/menu/interface';
import type { ReactNode } from 'react';

export interface PermissionRouteModule extends Omit<ItemType, 'children'> {
  id?: string | number;
  route?: string;
  group?: number;
  module?: PermissionRouteModule[];
  children?: PermissionRouteModule[];
  key: number | string;
  label: string;
  icon: ReactNode;
  type?: string | number | undefined;
}
