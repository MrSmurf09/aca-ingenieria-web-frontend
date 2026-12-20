// Libraries
import { Input } from 'antd';

// Styles
import './input-password.component.scss';

// Utils
import { controlClassName } from '@shared/ui/control-height/control-height.util';

// Types
import type { InputPasswordProps } from './input-password.component.type';

export const InputPasswordComponent = ({ height, className, ...props }: InputPasswordProps) => (
  <Input.Password {...props} className={controlClassName(height, 'input-password', className)} />
);
