// Libraries
import dayjs from 'dayjs';

export const DAY_FORMAT = 'YYYY-MM-DD';
export const DATE_TIME_FORMAT = 'DD/MM/YYYY HH:mm:ss';
const RANGE_SEPARATOR = '..';

// The two ends of the day filter live in one URL parameter (`days=2026-12-01..2026-12-05`), so both change in one write.
export const parseDays = (value: string | undefined) => {
  const [from, to] = (value ?? '').split(RANGE_SEPARATOR);
  const valid = (day: string | undefined) =>
    day !== undefined && dayjs(day, DAY_FORMAT, true).isValid() ? day : undefined;
  return { from: valid(from), to: valid(to) };
};

export const formatDays = (from: string, to: string) => `${from}${RANGE_SEPARATOR}${to}`;

export const TAB_PARAM = 'tab';
export const LOG_TABS = ['activity', 'errors'] as const;
export type LogTab = (typeof LOG_TABS)[number];
