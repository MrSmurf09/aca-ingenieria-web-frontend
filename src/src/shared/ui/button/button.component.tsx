// Libraries
import { Button } from 'antd';

// Styles
import './button.component.scss';

// Utils
import { controlClassName } from '@shared/ui/control-height/control-height.util';

// Types
import type { ButtonComponentProps } from './button.component.type';

export const ButtonComponent = ({ height, className, ...props }: ButtonComponentProps) => (
  <Button {...props} className={controlClassName(height, className)} />
);
