// Types
import type { AutoCompleteProps } from 'antd';
import type { ControlHeight } from '@shared/ui/control-height/control-height.type';

// `height` is a ControlHeight class, never an inline style; widths come from the consumer's own className.
export interface InputAutocompleteProps extends Omit<AutoCompleteProps, 'height' | 'width'> {
  height?: ControlHeight;
}
