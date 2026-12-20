// Libraries
import { InputNumber } from 'antd';

// Styles
import './input-number.component.scss';

// Utils
import { controlClassName } from '@shared/ui/control-height/control-height.util';

// Types
import type { InputNumberComponentProps } from './input-number.component.type';

export const InputNumberComponent = ({
  height,
  className,
  ...props
}: InputNumberComponentProps) => (
  <InputNumber controls={false} {...props} className={controlClassName(height, className)} />
);
