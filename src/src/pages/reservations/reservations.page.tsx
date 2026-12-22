// Components
import { ButtonComponent } from '@shared/ui/button/button.component';
import { EmptyStateComponent } from '@shared/ui/empty-state/empty-state.component';
import { PageCardComponent } from '@shared/ui/page-card/page-card.component';
import { PaginationComponent } from '@shared/ui/pagination/pagination.component';
import { SelectMainComponent } from '@shared/ui/select/select-main/select-main.component';
import { SkeletonComponent } from '@shared/ui/skeleton/skeleton.component';
import { TableComponent } from '@shared/ui/table/table.component';
import { TabsComponent } from '@shared/ui/tabs/tabs.component';
import { TagComponent } from '@shared/ui/tag/tag.component';

// Hooks
import { useDimensions } from '@shared/lib/hooks/dimensions.hooks';
import { useListQueryParams } from '@shared/lib/hooks/list-query-params.hooks';

// Libraries
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiCheck, FiPlus, FiSlash, FiX } from 'react-icons/fi';
import dayjs from 'dayjs';

// Features
import { useMyPermissionKeysQuery } from '@features/authentication';
import {
  CommonAreasPanel,
  RESERVATION_STATUSES,
  ReservationFormModal,
  useReservationActionMutation,
  useReservationsQuery,
} from '@features/reservations';
import type { ReservationDto, ReservationStatus } from '@features/reservations';

// Styles
import './reservations.page.scss';

// Types
import type { TableColumnsType } from 'antd';

// Same breakpoint as the SCSS `media-query(desktop)`: at and below it the table becomes cards.
const COMPACT_MAX_WIDTH = 1024;
const PAGE_SIZE = 10;
const FILTER_KEYS = ['status'] as const;
const STATUS_VARIANT = {
  pending: 'warning',
  approved: 'success',
  rejected: 'danger',
  cancelled: 'primary',
} as const;

export const ReservationsPage = () => {
  const [t] = useTranslation('reservations');
  const { widthSize } = useDimensions();
  const isCompact = widthSize <= COMPACT_MAX_WIDTH;
  const { page, filters, setPage, setFilter } = useListQueryParams(FILTER_KEYS);
  const status = filters.status[0] as ReservationStatus | undefined;
  const { data, isLoading, isError, refetch } = useReservationsQuery(page, PAGE_SIZE, status);
  const { data: permissionKeys } = useMyPermissionKeysQuery();
  const can = (action: string) => permissionKeys?.has(`RESERVATIONS.${action}`) ?? false;
  const canArea = (action: string) => permissionKeys?.has(`COMMON_AREAS.${action}`) ?? false;
  const manages = can('MANAGE');
  const [isBooking, setIsBooking] = useState(false);
  const action = useReservationActionMutation();
  const reservations = data?.items ?? [];

  const renderStatus = ({ status: value }: ReservationDto) => (
    <TagComponent variant={STATUS_VARIANT[value]}>{t(`status.${value}`)}</TagComponent>
  );
  const renderWhen = ({ date, startTime, endTime }: ReservationDto) =>
    `${dayjs(date).format('DD/MM/YYYY')}, ${startTime} a ${endTime}`;

  const renderActions = (reservation: ReservationDto) => {
    const { id, commonAreaName: area, status: current } = reservation;
    const canDecide = manages && can('EDIT') && current === 'pending';
    const canCancel = can('EDIT') && (current === 'pending' || current === 'approved');
    const options = [
      { key: 'approve', icon: <FiCheck />, show: canDecide },
      { key: 'reject', icon: <FiX />, show: canDecide },
      { key: 'cancel', icon: <FiSlash />, show: canCancel },
    ] as const;
    return (
      <div className="flex flex-wrap justify-end gap-2">
        {options
          .filter((option) => option.show)
          .map((option) => (
            <ButtonComponent
              key={option.key}
              color={option.key === 'approve' ? 'primary' : 'danger'}
              variant={option.key === 'approve' ? 'solid' : 'outlined'}
              icon={option.icon}
              loading={action.isPending && action.variables?.id === id}
              aria-label={t(`actions.${option.key}`, { area })}
              title={t(`actions.${option.key}`, { area })}
              onClick={() => action.mutate({ id, action: option.key })}
            />
          ))}
      </div>
    );
  };

  const emptyState = <EmptyStateComponent description={t('empty')} />;
  const columns: TableColumnsType<ReservationDto> = [
    {
      title: t('columns.area'),
      key: 'area',
      render: (_, item) => <strong>{item.commonAreaName}</strong>,
    },
    {
      title: t('columns.apartment'),
      key: 'apartment',
      width: 180,
      render: (_, { tower, number }) => t('apartment', { tower, number }),
    },
    { title: t('columns.when'), key: 'when', width: 230, render: (_, item) => renderWhen(item) },
    { title: t('columns.status'), key: 'status', width: 130, render: (_, i) => renderStatus(i) },
    { key: 'actions', width: 170, render: (_, item) => renderActions(item) },
  ];

  const renderList = () => {
    if (isLoading) {
      return <SkeletonComponent variant={isCompact ? 'cards' : 'table'} rows={PAGE_SIZE} />;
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
      if (reservations.length === 0) return emptyState;
      return (
        <>
          <ul className="grid list-none grid-cols-1 gap-3 sm:grid-cols-2">
            {reservations.map((item) => (
              <li className="reservations__card-item" key={item.id}>
                <div className="flex items-start justify-between gap-2">
                  <strong>{item.commonAreaName}</strong>
                  {renderStatus(item)}
                </div>
                <p>{renderWhen(item)}</p>
                <p className="reservations__muted">
                  {t('apartment', { tower: item.tower, number: item.number })}
                </p>
                {renderActions(item)}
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
      <TableComponent<ReservationDto>
        rowKey="id"
        columns={columns}
        dataSource={reservations}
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

  const reservationsPanel = (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
        <SelectMainComponent
          allowClear
          className="reservations__status"
          aria-label={t('columns.status')}
          placeholder={t('allStatuses')}
          value={status ?? null}
          options={RESERVATION_STATUSES.map((value) => ({ value, label: t(`status.${value}`) }))}
          onChange={(value: ReservationStatus | undefined) =>
            setFilter('status', value ? [value] : [])
          }
        />
        {can('CREATE') && (
          <ButtonComponent type="primary" icon={<FiPlus />} onClick={() => setIsBooking(true)}>
            {t('create')}
          </ButtonComponent>
        )}
      </div>
      {action.isError && (
        <p className="reservations__field-error" role="alert">
          {(action.error as { message?: string }).message ?? t('form.genericError')}
        </p>
      )}
      {renderList()}
    </div>
  );

  return (
    <div className="reservations">
      <PageCardComponent>
        <h1 className="reservations__title">{t('title')}</h1>
        {canArea('VIEW') ? (
          <TabsComponent
            items={[
              { key: 'reservations', label: t('tabs.reservations'), children: reservationsPanel },
              {
                key: 'areas',
                label: t('tabs.areas'),
                children: <CommonAreasPanel can={canArea} />,
              },
            ]}
          />
        ) : (
          <div className="mt-4">{reservationsPanel}</div>
        )}
      </PageCardComponent>
      {isBooking && (
        <ReservationFormModal choosesApartment={manages} onClose={() => setIsBooking(false)} />
      )}
    </div>
  );
};
