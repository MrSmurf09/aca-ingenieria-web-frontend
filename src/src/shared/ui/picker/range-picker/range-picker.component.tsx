// Libraries
import { DatePicker } from 'antd';

// Types
import type { RangePickerComponentProps } from './range-picker.component.type';

// Components
const { RangePicker } = DatePicker;

export const RangePickerComponent = (props: RangePickerComponentProps) => {
  return <RangePicker {...props} />;
};
