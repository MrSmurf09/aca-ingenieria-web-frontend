// Libraries
import { Select } from 'antd';

// Styles
import './select-main.component.scss';

// Utils
import { controlClassName } from '@shared/ui/control-height/control-height.util';

// Types
import type { SelectMainProps } from './select-main.component.type';

export const SelectMainComponent = ({ height, className, ...props }: SelectMainProps) => (
  <Select {...props} className={controlClassName(height, 'select-main', className)} />
);
