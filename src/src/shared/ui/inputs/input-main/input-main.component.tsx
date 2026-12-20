// Libraries
import { Input } from 'antd';

// Styles
import './input-main.component.scss';

// Utils
import { controlClassName } from '@shared/ui/control-height/control-height.util';

// Types
import type { InputMainProps } from './input-main.component.type';

export const InputMainComponent = ({ height, className, ...props }: InputMainProps) => (
  <Input {...props} className={controlClassName(height, 'input-main', className)} />
);
