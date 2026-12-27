// Components
import { RangePickerComponent } from '@shared/ui/picker/range-picker/range-picker.component';

// Libraries
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';

// Utils
import { DAY_FORMAT, formatDays, parseDays } from '../logs.util';

interface DayRangeFilterProps {
  value: string | undefined;
  onChange: (value: string[]) => void;
}

// A range of whole days; clearing it removes the filter.
export const DayRangeFilter = ({ value, onChange }: DayRangeFilterProps) => {
  const [t] = useTranslation('logs');
  const { from, to } = parseDays(value);

  return (
    <RangePickerComponent
      allowClear
      className="logs__range"
      format="DD/MM/YYYY"
      placeholder={[t('dateFrom'), t('dateTo')]}
      value={from && to ? [dayjs(from), dayjs(to)] : null}
      onChange={(range) =>
        onChange(
          range?.[0] && range[1]
            ? [formatDays(range[0].format(DAY_FORMAT), range[1].format(DAY_FORMAT))]
            : []
        )
      }
    />
  );
};
