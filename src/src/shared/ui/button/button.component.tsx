// Libraries
import { Button } from 'antd';

// Utils
import { controlClassName } from '@shared/ui/control-height/control-height.util';

// Types
import type { ButtonComponentProps } from './button.component.type';

export const ButtonComponent = ({ height, className, ...props }: ButtonComponentProps) => (
  <Button {...props} className={controlClassName(height, className)} />
);
