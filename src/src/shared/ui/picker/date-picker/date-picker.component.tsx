// Libraries
import { DatePicker } from 'antd';

// Types
import type { DatePickerComponentProps } from './date-picker.component.type';

export const DatePickerComponent = (props: DatePickerComponentProps) => {
  return <DatePicker {...props} />;
};
