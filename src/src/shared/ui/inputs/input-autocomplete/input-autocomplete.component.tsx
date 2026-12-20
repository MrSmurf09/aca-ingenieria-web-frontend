// Libraries
import { AutoComplete } from 'antd';

// Utils
import { controlClassName } from '@shared/ui/control-height/control-height.util';

// Types
import type { InputAutocompleteProps } from './input-autocomplete.component.type';

export const InputAutocompleteComponent = ({
  height,
  className,
  ...props
}: InputAutocompleteProps) => (
  <AutoComplete options={[]} {...props} className={controlClassName(height, className)} />
);
