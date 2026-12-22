// Components
import { ButtonComponent } from '@shared/ui/button/button.component';
import { EmptyStateComponent } from '@shared/ui/empty-state/empty-state.component';
import { InputMainComponent } from '@shared/ui/inputs/input-main/input-main.component';
import { PageCardComponent } from '@shared/ui/page-card/page-card.component';
import { PaginationComponent } from '@shared/ui/pagination/pagination.component';
import { ConfirmModalComponent } from '@shared/ui/confirm-modal/confirm-modal.component';
import { SelectMainComponent } from '@shared/ui/select/select-main/select-main.component';
import { SkeletonComponent } from '@shared/ui/skeleton/skeleton.component';
import { TableComponent } from '@shared/ui/table/table.component';
import { TagComponent } from '@shared/ui/tag/tag.component';

// Hooks
import { useDebouncedValue } from '@shared/lib/hooks/debounced-value.hooks';
import { useDimensions } from '@shared/lib/hooks/dimensions.hooks';
import { useListQueryParams } from '@shared/lib/hooks/list-query-params.hooks';
import { errorText, useNotify } from '@app/store/notify.hooks';

// Libraries
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiEdit2, FiLogIn, FiLogOut, FiPlus, FiSearch, FiTrash2, FiXCircle } from 'react-icons/fi';
import dayjs from 'dayjs';

// Features
import { useMyPermissionKeysQuery } from '@features/authentication';
import {
  VISIT_STATUSES,
  VisitFormModal,
  useRemoveVisitMutation,
  useVisitActionMutation,
  useVisitsQuery,
} from '@features/visits';
import type { VisitDto, VisitStatus } from '@features/visits';

// Styles
import './visits.page.scss';

// Types
import type { TableColumnsType } from 'antd';

// Same breakpoint as the SCSS `media-query(desktop)`: at and below it the table becomes cards.
const COMPACT_MAX_WIDTH = 1024;
const PAGE_SIZE = 10;
// Fewer than a page: with few records a full page of placeholders makes the screen jump when the data arrives.
const SKELETON_ROWS = 6;
const SEARCH_DEBOUNCE_MS = 300;
const FILTER_KEYS = ['status'] as const;
const STATUS_VARIANT = {
  expected: 'info',
  inside: 'success',
  left: 'primary',
  cancelled: 'danger',
} as const;

export const VisitsPage = () => {
  const [t] = useTranslation('visits');
  const { widthSize } = useDimensions();
  const isCompact = widthSize <= COMPACT_MAX_WIDTH;
  const { page, search, filters, setPage, setSearch, setFilter } = useListQueryParams(FILTER_KEYS);
  const status = filters.status[0] as VisitStatus | undefined;
  const debouncedSearch = useDebouncedValue(search, SEARCH_DEBOUNCE_MS);
  const { data, isLoading, isError, refetch } = useVisitsQuery({
    page,
    limit: PAGE_SIZE,
    search: debouncedSearch,
    status,
  });
  const { data: permissionKeys } = useMyPermissionKeysQuery();
  const can = (action: string) => permissionKeys?.has(`VISITS.${action}`) ?? false;
  const manages = can('MANAGE');
  // `undefined` keeps the form closed; `null` opens it empty.
  const [editing, setEditing] = useState<VisitDto | null | undefined>(undefined);
  const action = useVisitActionMutation();
  const remove = useRemoveVisitMutation();
  const notify = useNotify();
  // The visit waiting for the person to confirm cancelling or deleting it.
  const [confirming, setConfirming] = useState<{
    type: 'cancel' | 'remove';
    visit: VisitDto;
  } | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  const visits = data?.items ?? [];
  const today = dayjs().format('YYYY-MM-DD');

  const renderDay = (visit: VisitDto) =>
    visit.visitDate === today ? t('today') : dayjs(visit.visitDate).format('DD/MM/YYYY');
  const renderStatus = ({ status: value }: VisitDto) => (
    <TagComponent variant={STATUS_VARIANT[value]}>{t(`status.${value}`)}</TagComponent>
  );
  const renderTimes = ({ checkedInAt, checkedOutAt }: VisitDto) =>
    checkedInAt && (
      <span className="visits__muted">
        {t('entered', { time: dayjs(checkedInAt).format('HH:mm') })}
        {checkedOutAt && `, ${t('exited', { time: dayjs(checkedOutAt).format('HH:mm') })}`}
      </span>
    );

  const confirmRun = async () => {
    if (!confirming) return;
    const { type, visit } = confirming;
    setConfirmError(null);
    try {
      if (type === 'cancel') await action.mutateAsync({ id: visit.id, action: 'cancel' });
      else await remove.mutateAsync(visit.id);
      notify.success(t(type === 'cancel' ? 'toast.cancelled' : 'toast.removed'));
      setConfirming(null);
    } catch (error) {
      setConfirmError(errorText(error, t('form.genericError')));
    }
  };

  const renderActions = (visit: VisitDto) => {
    const { id, visitorName: name } = visit;
    // The gate's own record of a finished visit is only erased by those who manage visits (the API enforces it too).
    const canRemove =
      can('DELETE') &&
      (visit.status === 'expected' ||
        visit.status === 'cancelled' ||
        (manages && visit.status === 'left'));
    const run = (value: 'check-in' | 'check-out') =>
      action.mutate(
        { id, action: value },
        {
          onSuccess: () =>
            notify.success(t(value === 'check-in' ? 'toast.checkedIn' : 'toast.checkedOut')),
          onError: (error) => notify.error(errorText(error, t('form.genericError'))),
        }
      );
    const busy = action.isPending && action.variables?.id === id;
    return (
      <div className="flex flex-wrap justify-end gap-2">
        {manages && visit.status === 'expected' && visit.visitDate === today && (
          <ButtonComponent
            type="primary"
            icon={<FiLogIn />}
            loading={busy}
            aria-label={t('actions.checkInOf', { name })}
            onClick={() => run('check-in')}
          >
            {t('actions.checkIn')}
          </ButtonComponent>
        )}
        {manages && visit.status === 'inside' && (
          <ButtonComponent
            type="primary"
            icon={<FiLogOut />}
            loading={busy}
            aria-label={t('actions.checkOutOf', { name })}
            onClick={() => run('check-out')}
          >
            {t('actions.checkOut')}
          </ButtonComponent>
        )}
        {can('EDIT') && visit.status === 'expected' && (
          <>
            <ButtonComponent
              color="primary"
              variant="outlined"
              icon={<FiEdit2 />}
              aria-label={t('actions.editOf', { name })}
              onClick={() => setEditing(visit)}
            />
            <ButtonComponent
              color="danger"
              variant="outlined"
              icon={<FiXCircle />}
              aria-label={t('actions.cancelOf', { name })}
              onClick={() => {
                setConfirmError(null);
                setConfirming({ type: 'cancel', visit });
              }}
            />
          </>
        )}
        {canRemove && (
          <ButtonComponent
            color="danger"
            variant="outlined"
            icon={<FiTrash2 />}
            aria-label={t('actions.removeOf', { name })}
            onClick={() => {
              setConfirmError(null);
              setConfirming({ type: 'remove', visit });
            }}
          />
        )}
      </div>
    );
  };

  const isFiltered = debouncedSearch.trim() !== '' || status !== undefined;
  const emptyState = <EmptyStateComponent description={isFiltered ? t('noResults') : t('empty')} />;

  const columns: TableColumnsType<VisitDto> = [
    {
      title: t('columns.visitor'),
      key: 'visitor',
      render: (_, visit) => (
        <div className="flex flex-col">
          <strong>{visit.visitorName}</strong>
          <span className="visits__muted">
            {[visit.visitorDocument, visit.vehiclePlate].filter(Boolean).join(', ')}
          </span>
        </div>
      ),
    },
    {
      title: t('columns.apartment'),
      key: 'apartment',
      width: 170,
      render: (_, { tower, number }) => t('apartment', { tower, number }),
    },
    { title: t('columns.date'), key: 'date', width: 120, render: (_, visit) => renderDay(visit) },
    {
      title: t('columns.status'),
      key: 'status',
      width: 190,
      render: (_, visit) => (
        <div className="flex flex-col items-start gap-1">
          {renderStatus(visit)}
          {renderTimes(visit)}
        </div>
      ),
    },
    { key: 'actions', width: 230, render: (_, visit) => renderActions(visit) },
  ];

  const renderContent = () => {
    if (isLoading) {
      return (
        <SkeletonComponent
          variant={isCompact ? 'cards' : 'table'}
          rows={SKELETON_ROWS}
          columns={['stack', 'text', 'narrow', 'tag', 'action']}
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
      if (visits.length === 0) return emptyState;
      return (
        <>
          <ul className="grid list-none grid-cols-1 gap-3 sm:grid-cols-2">
            {visits.map((visit) => (
              <li className="visits__card-item" key={visit.id}>
                <div className="flex items-start justify-between gap-2">
                  <strong>{visit.visitorName}</strong>
                  {renderStatus(visit)}
                </div>
                <p className="visits__muted">
                  {[visit.visitorDocument, visit.vehiclePlate].filter(Boolean).join(', ')}
                </p>
                <p>
                  {t('apartment', { tower: visit.tower, number: visit.number })}, {renderDay(visit)}
                </p>
                {renderTimes(visit)}
                {renderActions(visit)}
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
      <TableComponent<VisitDto>
        rowKey="id"
        columns={columns}
        dataSource={visits}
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
    <div className="visits">
      <PageCardComponent>
        <header className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <h1 className="visits__title">{t(manages ? 'gateTitle' : 'title')}</h1>
          <div className="flex flex-col gap-2 sm:flex-row">
            <InputMainComponent
              allowClear
              height="md"
              className="visits__search"
              prefix={<FiSearch />}
              placeholder={t('search')}
              aria-label={t('search')}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <SelectMainComponent
              allowClear
              className="visits__status"
              aria-label={t('columns.status')}
              placeholder={t('allStatuses')}
              value={status ?? null}
              options={VISIT_STATUSES.map((value) => ({ value, label: t(`status.${value}`) }))}
              onChange={(value: VisitStatus | undefined) =>
                setFilter('status', value ? [value] : [])
              }
            />
            {can('CREATE') && (
              <ButtonComponent type="primary" icon={<FiPlus />} onClick={() => setEditing(null)}>
                {t('create')}
              </ButtonComponent>
            )}
          </div>
        </header>
        {renderContent()}
      </PageCardComponent>

      {confirming && (
        <ConfirmModalComponent
          title={t(confirming.type === 'cancel' ? 'confirm.cancelTitle' : 'confirm.removeTitle')}
          message={t(
            confirming.type === 'cancel' ? 'confirm.cancelMessage' : 'confirm.removeMessage',
            { name: confirming.visit.visitorName }
          )}
          confirmLabel={t(confirming.type === 'cancel' ? 'confirm.cancelYes' : 'confirm.removeYes')}
          loading={action.isPending || remove.isPending}
          errorMessage={confirmError}
          onConfirm={() => void confirmRun()}
          onCancel={() => setConfirming(null)}
        />
      )}
      {editing !== undefined && (
        <VisitFormModal
          visit={editing}
          choosesApartment={manages}
          onClose={() => setEditing(undefined)}
        />
      )}
    </div>
  );
};
