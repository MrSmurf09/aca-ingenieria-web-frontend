// Libraries
import { useTranslation } from 'react-i18next';

// The standard "11-20 of 36 total" summary every pager shows (antd's `showTotal`), so no screen words or formats
// it on its own.
export const usePaginationTotal = () => {
  const [t] = useTranslation('common');

  return (total: number, [from, to]: [number, number]) =>
    t('pagination.total', { from, to, total });
};
