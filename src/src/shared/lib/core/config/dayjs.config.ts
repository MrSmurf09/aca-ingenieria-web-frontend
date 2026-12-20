import dayjs from 'dayjs';

// Formats
import localizedFormat from 'dayjs/plugin/localizedFormat';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import advancedFormat from 'dayjs/plugin/advancedFormat';

// Locale
import localeData from 'dayjs/plugin/localeData';

// Weeks
import isoWeek from 'dayjs/plugin/isoWeek';
import weekOfYear from 'dayjs/plugin/weekOfYear';
import weekday from 'dayjs/plugin/weekday';

// Timezone
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

// Ranges
import isBetween from 'dayjs/plugin/isBetween';
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter';
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore';

// Human Time
import duration from 'dayjs/plugin/duration';
import relativeTime from 'dayjs/plugin/relativeTime';

// Locales
import 'dayjs/locale/es';
import 'dayjs/locale/en';

dayjs.extend(localizedFormat);
dayjs.extend(customParseFormat);
dayjs.extend(advancedFormat);

dayjs.extend(localeData);

dayjs.extend(isoWeek);
dayjs.extend(weekOfYear);
dayjs.extend(weekday);

dayjs.extend(utc);
dayjs.extend(timezone);

dayjs.extend(isBetween);
dayjs.extend(isSameOrAfter);
dayjs.extend(isSameOrBefore);

dayjs.extend(duration);
dayjs.extend(relativeTime);

export const setDayjsLocale = (locale: string) => {
  dayjs.locale(locale || 'es');
};
