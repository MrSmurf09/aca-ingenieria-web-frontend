// Components
import { ButtonComponent } from '@shared/ui/button/button.component';
import { EmptyStateComponent } from '@shared/ui/empty-state/empty-state.component';
import { InputMainComponent } from '@shared/ui/inputs/input-main/input-main.component';
import { PaginationComponent } from '@shared/ui/pagination/pagination.component';
import { SelectMainComponent } from '@shared/ui/select/select-main/select-main.component';
import { SkeletonComponent } from '@shared/ui/skeleton/skeleton.component';
import { TableComponent } from '@shared/ui/table/table.component';
import { TagComponent } from '@shared/ui/tag/tag.component';
import { DayRangeFilter } from './day-range-filter.component';

// Hooks
import { useDebouncedValue } from '@shared/lib/hooks/debounced-value.hooks';
import { useDimensions } from '@shared/lib/hooks/dimensions.hooks';
import { useListQueryParams } from '@shared/lib/hooks/list-query-params.hooks';

// Libraries
import { useTranslation } from 'react-i18next';
import { FiSearch } from 'react-icons/fi';
import dayjs from 'dayjs';

// Features
import {
  LOG_METHODS,
  LOG_RESULTS,
  RESULT_VARIANT,
  useActivityQuery,
  useLogModulesQuery,
} from '@features/logs';
import type { LogItemDto, LogMethod, LogResult, OpenedLog } from '@features/logs';

// Utils
import { useClearListParams } from '../logs.hooks';
import { DATE_TIME_FORMAT, parseDays } from '../logs.util';

// Types
import type { TableColumnsType } from 'antd';

// Same breakpoint as the SCSS `media-query(desktop)`: at and below it the table becomes cards.
const COMPACT_MAX_WIDTH = 1024;
const PAGE_SIZE = 15;
const SKELETON_ROWS = 6;
const SEARCH_DEBOUNCE_MS = 300;
const FILTER_KEYS = ['module', 'result', 'method', 'days'] as const;

interface ActivityPanelProps {
  onOpen: (next: OpenedLog) => void;
}

export const ActivityPanel = ({ onOpen }: ActivityPanelProps) => {
  const [t] = useTranslation('logs');
  const { widthSize } = useDimensions();
  const isCompact = widthSize <= COMPACT_MAX_WIDTH;
  const { page, search, filters, setPage, setSearch, setFilter } = useListQueryParams(FILTER_KEYS);
  const module = filters.module[0];
  const result = filters.result[0] as LogResult | undefined;
  const method = filters.method[0] as LogMethod | undefined;
  const days = filters.days[0];
  const { from, to } = parseDays(days);
  const debouncedSearch = useDebouncedValue(search, SEARCH_DEBOUNCE_MS);
  const { data, isLoading, isError, refetch } = useActivityQuery({
    page,
    limit: PAGE_SIZE,
    search: debouncedSearch,
    from,
    to,
    module,
    result,
    method,
  });
  const { data: modules } = useLogModulesQuery();
  const entries = data?.items ?? [];
  const isFiltered =
    debouncedSearch.trim() !== '' ||
    module !== undefined ||
    result !== undefined ||
    method !== undefined ||
    days !== undefined;
  const emptyState = (
    <EmptyStateComponent description={isFiltered ? t('noResults') : t('emptyActivity')} />
  );

  const clearFilters = useClearListParams();
  const userOf = ({ userName, actor }: LogItemDto) => userName ?? actor ?? t('detail.noUser');
  const renderResult = ({ status, statusCode }: LogItemDto) => (
    <TagComponent variant={RESULT_VARIANT[status]}>
      {t(`result.${status}`)}
      {statusCode !== null && ` ${statusCode}`}
    </TagComponent>
  );
  const renderOpen = (entry: LogItemDto) => (
    <button
      type="button"
      className="logs__open"
      aria-label={t('openAction', { name: entry.action })}
      onClick={() => onOpen({ kind: 'activity', id: entry.id })}
    >
      {entry.action}
    </button>
  );

  const columns: TableColumnsType<LogItemDto> = [
    {
      title: t('columns.date'),
      key: 'date',
      width: 170,
      render: (_, { createdAt }) => dayjs(createdAt).format(DATE_TIME_FORMAT),
    },
    { title: t('columns.module'), key: 'module', width: 150, render: (_, item) => item.module },
    {
      title: t('columns.action'),
      key: 'action',
      render: (_, entry) => (
        <div className="flex flex-col">
          {renderOpen(entry)}
          <span className="logs__meta">
            {entry.method} {entry.url}
          </span>
        </div>
      ),
    },
    {
      title: t('columns.result'),
      key: 'result',
      width: 130,
      render: (_, item) => renderResult(item),
    },
    { title: t('columns.user'), key: 'user', width: 170, render: (_, item) => userOf(item) },
    {
      title: t('columns.duration'),
      key: 'duration',
      width: 100,
      render: (_, { durationMs }) =>
        durationMs === null ? null : t('detail.ms', { ms: durationMs }),
    },
  ];

  const renderContent = () => {
    if (isLoading) {
      return (
        <SkeletonComponent
          variant={isCompact ? 'cards' : 'table'}
          rows={SKELETON_ROWS}
          columns={['narrow', 'text', 'stack', 'tag', 'text', 'narrow']}
          cardBadge
        />
      );
    }
    if (isError) {
      return (
        <div className="flex flex-col items-center gap-3 py-10">
          <p>{t('loadError')}</p>
          <ButtonComponent color="primary" variant="outlined" onClick={() => void refetch()}>
            {t('retry')}
          </ButtonComponent>
        </div>
      );
    }
    if (isCompact) {
      if (entries.length === 0) return emptyState;
      return (
        <>
          <ul className="grid list-none grid-cols-1 gap-3 sm:grid-cols-2">
            {entries.map((entry) => (
              <li className="logs__card-item" key={entry.id}>
                <div className="flex items-start justify-between gap-2">
                  {renderOpen(entry)}
                  {renderResult(entry)}
                </div>
                <p className="logs__meta">
                  {entry.module}, {userOf(entry)}
                </p>
                <p className="logs__meta">{dayjs(entry.createdAt).format(DATE_TIME_FORMAT)}</p>
              </li>
            ))}
          </ul>
          <PaginationComponent
            simple
            current={page}
            pageSize={PAGE_SIZE}
            total={data?.total ?? 0}
            hideOnSinglePage
            onChange={setPage}
          />
        </>
      );
    }
    return (
      <TableComponent<LogItemDto>
        rowKey="id"
        columns={columns}
        dataSource={entries}
        locale={{ emptyText: emptyState }}
        pagination={{
          current: page,
          pageSize: PAGE_SIZE,
          total: data?.total ?? 0,
          showSizeChanger: false,
          hideOnSinglePage: true,
          onChange: setPage,
        }}
      />
    );
  };

  return (
    <>
      <div className="logs__filters">
        <InputMainComponent
          allowClear
          height="md"
          className="logs__search"
          prefix={<FiSearch />}
          placeholder={t('searchActivity')}
          aria-label={t('searchActivity')}
          maxLength={100}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <SelectMainComponent
          allowClear
          className="logs__filter"
          aria-label={t('columns.module')}
          placeholder={t('allModules')}
          value={module ?? null}
          options={(modules ?? []).map((value) => ({ value, label: value }))}
          onChange={(value: string | undefined) => setFilter('module', value ? [value] : [])}
        />
        <SelectMainComponent
          allowClear
          className="logs__filter"
          aria-label={t('columns.result')}
          placeholder={t('allResults')}
          value={result ?? null}
          options={LOG_RESULTS.map((value) => ({ value, label: t(`result.${value}`) }))}
          onChange={(value: LogResult | undefined) => setFilter('result', value ? [value] : [])}
        />
        <SelectMainComponent
          allowClear
          className="logs__filter"
          aria-label="HTTP"
          placeholder={t('allMethods')}
          value={method ?? null}
          options={LOG_METHODS.map((value) => ({ value, label: value }))}
          onChange={(value: LogMethod | undefined) => setFilter('method', value ? [value] : [])}
        />
        <DayRangeFilter value={days} onChange={(value) => setFilter('days', value)} />
        {isFiltered && (
          <ButtonComponent color="primary" variant="outlined" onClick={clearFilters}>
            {t('clearFilters')}
          </ButtonComponent>
        )}
      </div>
      {renderContent()}
    </>
  );
};
