// Components
import { ButtonComponent } from '@shared/ui/button/button.component';
import { ConfirmModalComponent } from '@shared/ui/confirm-modal/confirm-modal.component';
import { EmptyStateComponent } from '@shared/ui/empty-state/empty-state.component';
import { PageCardComponent } from '@shared/ui/page-card/page-card.component';
import { PaginationComponent } from '@shared/ui/pagination/pagination.component';
import { SelectMainComponent } from '@shared/ui/select/select-main/select-main.component';
import { SkeletonComponent } from '@shared/ui/skeleton/skeleton.component';
import { TableComponent } from '@shared/ui/table/table.component';
import { TabsComponent } from '@shared/ui/tabs/tabs.component';
import { TagComponent } from '@shared/ui/tag/tag.component';

// Hooks
import { errorText, useNotify } from '@app/store/notify.hooks';
import { useDimensions } from '@shared/lib/hooks/dimensions.hooks';
import { useListQueryParams } from '@shared/lib/hooks/list-query-params.hooks';

// Libraries
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiCheck, FiPlus, FiSlash, FiTrash2, FiX } from 'react-icons/fi';
import dayjs from 'dayjs';

// Features
import { useMyPermissionKeysQuery } from '@features/authentication';
import {
  CommonAreasPanel,
  RESERVATION_STATUSES,
  ReservationFormModal,
  useRemoveReservationMutation,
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
// Fewer than a page: with few records a full page of placeholders makes the screen jump when the data arrives.
const SKELETON_ROWS = 6;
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
  const remove = useRemoveReservationMutation();
  const notify = useNotify();
  // The reservation waiting for the person to confirm rejecting, cancelling or deleting it.
  const [confirming, setConfirming] = useState<{
    type: 'reject' | 'cancel' | 'remove';
    reservation: ReservationDto;
  } | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const reservations = data?.items ?? [];

  const renderStatus = ({ status: value }: ReservationDto) => (
    <TagComponent variant={STATUS_VARIANT[value]}>{t(`status.${value}`)}</TagComponent>
  );
  const renderWhen = ({ date, startTime, endTime }: ReservationDto) =>
    `${dayjs(date).format('DD/MM/YYYY')}, ${startTime} a ${endTime}`;

  const confirmRun = async () => {
    if (!confirming) return;
    const { type, reservation } = confirming;
    setConfirmError(null);
    try {
      if (type === 'remove') await remove.mutateAsync(reservation.id);
      else await action.mutateAsync({ id: reservation.id, action: type });
      notify.success(
        t(`toast.${type === 'reject' ? 'rejected' : type === 'cancel' ? 'cancelled' : 'removed'}`)
      );
      setConfirming(null);
    } catch (error) {
      setConfirmError(errorText(error, t('form.genericError')));
    }
  };

  const renderActions = (reservation: ReservationDto) => {
    const { id, commonAreaName: area, status: current } = reservation;
    const canDecide = manages && can('EDIT') && current === 'pending';
    const canCancel = can('EDIT') && (current === 'pending' || current === 'approved');
    // Only finished ones can be cleared from the history.
    const canRemove = can('DELETE') && (current === 'rejected' || current === 'cancelled');
    const options = [
      { key: 'approve', icon: <FiCheck />, show: canDecide },
      { key: 'reject', icon: <FiX />, show: canDecide },
      { key: 'cancel', icon: <FiSlash />, show: canCancel },
      { key: 'remove', icon: <FiTrash2 />, show: canRemove },
    ] as const;
    const onPress = (key: (typeof options)[number]['key']) => {
      if (key === 'approve') {
        action.mutate(
          { id, action: 'approve' },
          {
            onSuccess: () => notify.success(t('toast.approved')),
            onError: (error) => notify.error(errorText(error, t('form.genericError'))),
          }
        );
        return;
      }
      setConfirmError(null);
      setConfirming({ type: key, reservation });
    };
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
              onClick={() => onPress(option.key)}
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
      return (
        <SkeletonComponent
          variant={isCompact ? 'cards' : 'table'}
          rows={SKELETON_ROWS}
          columns={['text', 'text', 'stack', 'tag', 'action']}
          cardBadge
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
      {confirming && (
        <ConfirmModalComponent
          title={t(`confirm.${confirming.type}Title`)}
          message={t(`confirm.${confirming.type}Message`, {
            area: confirming.reservation.commonAreaName,
            tower: confirming.reservation.tower,
            number: confirming.reservation.number,
          })}
          confirmLabel={t(`confirm.${confirming.type}Yes`)}
          loading={action.isPending || remove.isPending}
          errorMessage={confirmError}
          onConfirm={() => void confirmRun()}
          onCancel={() => setConfirming(null)}
        />
      )}
      {isBooking && (
        <ReservationFormModal choosesApartment={manages} onClose={() => setIsBooking(false)} />
      )}
    </div>
  );
};
