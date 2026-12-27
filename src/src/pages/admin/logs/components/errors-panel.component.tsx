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
import { ERROR_LEVELS, LEVEL_VARIANT, useErrorsQuery } from '@features/logs';
import type { ErrorLevel, LogErrorItemDto, OpenedLog } from '@features/logs';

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
const FILTER_KEYS = ['level', 'errorCode', 'days'] as const;

interface ErrorsPanelProps {
  onOpen: (next: OpenedLog) => void;
}

export const ErrorsPanel = ({ onOpen }: ErrorsPanelProps) => {
  const [t] = useTranslation('logs');
  const { widthSize } = useDimensions();
  const isCompact = widthSize <= COMPACT_MAX_WIDTH;
  const { page, search, filters, setPage, setSearch, setFilter } = useListQueryParams(FILTER_KEYS);
  const level = filters.level[0] as ErrorLevel | undefined;
  const errorCode = filters.errorCode[0];
  const days = filters.days[0];
  const { from, to } = parseDays(days);
  const debouncedSearch = useDebouncedValue(search, SEARCH_DEBOUNCE_MS);
  const { data, isLoading, isError, refetch } = useErrorsQuery({
    page,
    limit: PAGE_SIZE,
    search: debouncedSearch,
    from,
    to,
    level,
    errorCode,
  });
  const errors = data?.items ?? [];
  const isFiltered =
    debouncedSearch.trim() !== '' ||
    level !== undefined ||
    errorCode !== undefined ||
    days !== undefined;
  const emptyState = (
    <EmptyStateComponent description={isFiltered ? t('noResults') : t('emptyErrors')} />
  );
  const clearFilters = useClearListParams();

  // The codes the loaded page shows, so the filter offers real values; the current one stays selectable.
  const codes = [
    ...new Set([...(errorCode ? [errorCode] : []), ...errors.flatMap((e) => e.errorCode ?? [])]),
  ];
  const renderLevel = ({ level: value }: LogErrorItemDto) => (
    <TagComponent variant={LEVEL_VARIANT[value]}>{t(`level.${value}`)}</TagComponent>
  );
  const renderOpen = (entry: LogErrorItemDto) => (
    <button
      type="button"
      className="logs__open"
      aria-label={t('openAction', { name: entry.message })}
      onClick={() => onOpen({ kind: 'error', id: entry.id })}
    >
      {entry.message}
    </button>
  );

  const columns: TableColumnsType<LogErrorItemDto> = [
    {
      title: t('columns.date'),
      key: 'date',
      width: 170,
      render: (_, { createdAt }) => dayjs(createdAt).format(DATE_TIME_FORMAT),
    },
    { title: t('columns.level'), key: 'level', width: 130, render: (_, item) => renderLevel(item) },
    { title: t('columns.code'), key: 'code', width: 150, render: (_, item) => item.errorCode },
    {
      title: t('columns.message'),
      key: 'message',
      render: (_, entry) => (
        <div className="flex flex-col">
          {renderOpen(entry)}
          <span className="logs__meta">{entry.context}</span>
        </div>
      ),
    },
  ];

  const renderContent = () => {
    if (isLoading) {
      return (
        <SkeletonComponent
          variant={isCompact ? 'cards' : 'table'}
          rows={SKELETON_ROWS}
          columns={['narrow', 'tag', 'narrow', 'stack']}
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
      if (errors.length === 0) return emptyState;
      return (
        <>
          <ul className="grid list-none grid-cols-1 gap-3 sm:grid-cols-2">
            {errors.map((entry) => (
              <li className="logs__card-item" key={entry.id}>
                <div className="flex items-start justify-between gap-2">
                  {renderOpen(entry)}
                  {renderLevel(entry)}
                </div>
                <p className="logs__meta">
                  {entry.errorCode}, {entry.context}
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
      <TableComponent<LogErrorItemDto>
        rowKey="id"
        columns={columns}
        dataSource={errors}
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
          placeholder={t('searchErrors')}
          aria-label={t('searchErrors')}
          maxLength={100}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <SelectMainComponent
          allowClear
          className="logs__filter"
          aria-label={t('columns.level')}
          placeholder={t('allLevels')}
          value={level ?? null}
          options={ERROR_LEVELS.map((value) => ({ value, label: t(`level.${value}`) }))}
          onChange={(value: ErrorLevel | undefined) => setFilter('level', value ? [value] : [])}
        />
        <SelectMainComponent
          allowClear
          className="logs__filter"
          aria-label={t('columns.code')}
          placeholder={t('columns.code')}
          value={errorCode ?? null}
          options={codes.map((value) => ({ value, label: value }))}
          onChange={(value: string | undefined) => setFilter('errorCode', value ? [value] : [])}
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
