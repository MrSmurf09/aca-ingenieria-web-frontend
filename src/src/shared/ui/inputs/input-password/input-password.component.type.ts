// Types
import type { InputProps, InputRef } from 'antd';
import type { Ref } from 'react';
import type { ControlHeight } from '@shared/ui/control-height/control-height.type';

// `height` is a ControlHeight class, never an inline style; widths come from the consumer's own className.
export interface InputPasswordProps extends Omit<InputProps, 'height' | 'width'> {
  height?: ControlHeight;
  // React 19 passes `ref` as a prop, so a screen can focus the field (e.g. the first step of a modal).
  ref?: Ref<InputRef>;
}
