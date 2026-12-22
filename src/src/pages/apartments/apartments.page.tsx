// Components
import { ButtonComponent } from '@shared/ui/button/button.component';
import { EmptyStateComponent } from '@shared/ui/empty-state/empty-state.component';
import { InputMainComponent } from '@shared/ui/inputs/input-main/input-main.component';
import { PageCardComponent } from '@shared/ui/page-card/page-card.component';
import { PaginationComponent } from '@shared/ui/pagination/pagination.component';
import { SkeletonComponent } from '@shared/ui/skeleton/skeleton.component';
import { TableComponent } from '@shared/ui/table/table.component';

// Hooks
import { useDebouncedValue } from '@shared/lib/hooks/debounced-value.hooks';
import { useDimensions } from '@shared/lib/hooks/dimensions.hooks';
import { useListQueryParams } from '@shared/lib/hooks/list-query-params.hooks';

// Libraries
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiEdit2, FiPlus, FiSearch, FiTrash2, FiUsers } from 'react-icons/fi';

// Features
import {
  ApartmentFormModal,
  DeleteApartmentModal,
  ResidentsModal,
  useApartmentsQuery,
} from '@features/apartments';
import type { ApartmentDto } from '@features/apartments';
import { useMyPermissionKeysQuery } from '@features/authentication';

// Styles
import './apartments.page.scss';

// Types
import type { TableColumnsType } from 'antd';

// Same breakpoint as the SCSS `media-query(desktop)`: at and below it the table becomes cards.
const COMPACT_MAX_WIDTH = 1024;
const PAGE_SIZE = 10;
// Fewer than a page: with few records a full page of placeholders makes the screen jump when the data arrives.
const SKELETON_ROWS = 6;
const SEARCH_DEBOUNCE_MS = 300;
const NO_FILTERS = [] as const;

type Dialog =
  | { type: 'form'; apartmentId: number | null }
  | { type: 'residents' | 'delete'; apartmentId: number }
  | null;

export const ApartmentsPage = () => {
  const [t] = useTranslation('apartments');
  const { widthSize } = useDimensions();
  const isCompact = widthSize <= COMPACT_MAX_WIDTH;
  const { page, search, setPage, setSearch } = useListQueryParams(NO_FILTERS);
  const debouncedSearch = useDebouncedValue(search, SEARCH_DEBOUNCE_MS);
  const { data, isLoading, isError, refetch } = useApartmentsQuery({
    page,
    limit: PAGE_SIZE,
    search: debouncedSearch,
  });
  const { data: permissionKeys } = useMyPermissionKeysQuery();
  const can = (action: string) => permissionKeys?.has(`APARTMENTS.${action}`) ?? false;
  const [dialog, setDialog] = useState<Dialog>(null);

  const apartments = data?.items ?? [];
  // The dialog keeps only the id, so it shows the fresh data after every change.
  const selected = apartments.find((apartment) => apartment.id === dialog?.apartmentId) ?? null;

  const renderResidents = ({ residents }: ApartmentDto) =>
    residents.length === 0 ? (
      <span className="apartments__muted">{t('noResidents')}</span>
    ) : (
      residents.map((resident) => resident.name).join(', ')
    );

  const renderActions = (apartment: ApartmentDto) => {
    const { id, tower, number } = apartment;
    const actions = [
      { permission: 'EDIT', key: 'residents', icon: <FiUsers />, type: 'residents' },
      { permission: 'EDIT', key: 'edit', icon: <FiEdit2 />, type: 'form' },
      { permission: 'DELETE', key: 'delete', icon: <FiTrash2 />, type: 'delete' },
    ] as const;
    return (
      <div className="flex justify-end gap-2">
        {actions
          .filter((action) => can(action.permission))
          .map((action) => (
            <ButtonComponent
              key={action.key}
              color={action.key === 'delete' ? 'danger' : 'primary'}
              variant="outlined"
              icon={action.icon}
              aria-label={t(`actions.${action.key}`, { tower, number })}
              onClick={() => setDialog({ type: action.type, apartmentId: id })}
            />
          ))}
      </div>
    );
  };

  const emptyState = (
    <EmptyStateComponent description={debouncedSearch.trim() ? t('noResults') : t('empty')} />
  );

  const columns: TableColumnsType<ApartmentDto> = [
    {
      title: t('columns.apartment'),
      key: 'apartment',
      width: '26%',
      render: (_, apartment) => (
        <strong>{t('label', { tower: apartment.tower, number: apartment.number })}</strong>
      ),
    },
    { title: t('columns.floor'), dataIndex: 'floor', key: 'floor', width: 90 },
    {
      title: t('columns.residents'),
      key: 'residents',
      render: (_, apartment) => renderResidents(apartment),
    },
    { key: 'actions', width: 170, render: (_, apartment) => renderActions(apartment) },
  ];

  const renderContent = () => {
    if (isLoading) {
      return (
        <SkeletonComponent
          variant={isCompact ? 'cards' : 'table'}
          rows={SKELETON_ROWS}
          columns={['text', 'narrow', 'stack', 'action']}
          cardActions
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
      if (apartments.length === 0) return emptyState;
      return (
        <>
          <ul className="grid list-none grid-cols-1 gap-3 sm:grid-cols-2">
            {apartments.map((apartment) => (
              <li className="apartments__card-item" key={apartment.id}>
                <div className="flex items-baseline justify-between gap-2">
                  <strong>
                    {t('label', { tower: apartment.tower, number: apartment.number })}
                  </strong>
                  <span className="apartments__muted">
                    {t('columns.floor')} {apartment.floor}
                  </span>
                </div>
                <p>{renderResidents(apartment)}</p>
                {renderActions(apartment)}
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
      <TableComponent<ApartmentDto>
        rowKey="id"
        columns={columns}
        dataSource={apartments}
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
    <div className="apartments">
      <PageCardComponent>
        <header className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <h1 className="apartments__title">{t('title')}</h1>
          <div className="flex flex-col gap-2 sm:flex-row">
            <InputMainComponent
              allowClear
              height="md"
              className="apartments__search"
              prefix={<FiSearch />}
              placeholder={t('search')}
              aria-label={t('search')}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            {can('CREATE') && (
              <ButtonComponent
                type="primary"
                icon={<FiPlus />}
                onClick={() => setDialog({ type: 'form', apartmentId: null })}
              >
                {t('create')}
              </ButtonComponent>
            )}
          </div>
        </header>
        {renderContent()}
      </PageCardComponent>

      {dialog?.type === 'form' && (
        <ApartmentFormModal apartment={selected} onClose={() => setDialog(null)} />
      )}
      {dialog?.type === 'residents' && selected && (
        <ResidentsModal apartment={selected} onClose={() => setDialog(null)} />
      )}
      {dialog?.type === 'delete' && selected && (
        <DeleteApartmentModal apartment={selected} onClose={() => setDialog(null)} />
      )}
    </div>
  );
};
