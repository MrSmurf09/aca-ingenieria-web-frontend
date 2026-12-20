import { useSearchParams } from 'react-router-dom';

const PAGE_PARAM = 'page';
const SEARCH_PARAM = 'q';

type ListFilters<K extends string> = Record<K, string[]>;

// A list's page, search text and filters kept in the URL (`?page=3&q=ana&role=admin`), so leaving the list and
// coming back (browser back, a shared link, a reload) lands on the same view instead of on page 1.
// Every write uses `replace`, so paging or typing does not pile up history entries.
export const useListQueryParams = <K extends string>(filterKeys: readonly K[]) => {
  const [searchParams, setSearchParams] = useSearchParams();

  const parsedPage = Number(searchParams.get(PAGE_PARAM));
  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const search = searchParams.get(SEARCH_PARAM) ?? '';
  const filters = Object.fromEntries(
    filterKeys.map((key) => [key, searchParams.getAll(key)])
  ) as ListFilters<K>;

  const setPage = (nextPage: number) =>
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (nextPage > 1) next.set(PAGE_PARAM, String(nextPage));
        else next.delete(PAGE_PARAM);
        return next;
      },
      { replace: true }
    );

  // A new search or filter starts again from the first page.
  const setSearch = (value: string) =>
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (value) next.set(SEARCH_PARAM, value);
        else next.delete(SEARCH_PARAM);
        next.delete(PAGE_PARAM);
        return next;
      },
      { replace: true }
    );

  const setFilter = (key: K, values: string[]) =>
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.delete(key);
        values.forEach((value) => next.append(key, value));
        next.delete(PAGE_PARAM);
        return next;
      },
      { replace: true }
    );

  return { page, search, filters, setPage, setSearch, setFilter };
};
