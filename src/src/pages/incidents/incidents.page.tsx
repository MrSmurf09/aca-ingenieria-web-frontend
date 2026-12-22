// Components
import { ButtonComponent } from '@shared/ui/button/button.component';
import { ConfirmModalComponent } from '@shared/ui/confirm-modal/confirm-modal.component';
import { EmptyStateComponent } from '@shared/ui/empty-state/empty-state.component';
import { InputMainComponent } from '@shared/ui/inputs/input-main/input-main.component';
import { PageCardComponent } from '@shared/ui/page-card/page-card.component';
import { PaginationComponent } from '@shared/ui/pagination/pagination.component';
import { SelectMainComponent } from '@shared/ui/select/select-main/select-main.component';
import { SkeletonComponent } from '@shared/ui/skeleton/skeleton.component';
import { TableComponent } from '@shared/ui/table/table.component';
import { TagComponent } from '@shared/ui/tag/tag.component';

// Hooks
import { errorText, useNotify } from '@app/store/notify.hooks';
import { useDebouncedValue } from '@shared/lib/hooks/debounced-value.hooks';
import { useDimensions } from '@shared/lib/hooks/dimensions.hooks';
import { useListQueryParams } from '@shared/lib/hooks/list-query-params.hooks';

// Libraries
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiEdit2, FiPlus, FiSearch, FiTrash2 } from 'react-icons/fi';
import dayjs from 'dayjs';

// Features
import { useMyPermissionKeysQuery } from '@features/authentication';
import {
  INCIDENT_PRIORITIES,
  INCIDENT_STATUSES,
  IncidentDetailModal,
  IncidentFormModal,
  useIncidentsQuery,
  useRemoveIncidentMutation,
} from '@features/incidents';
import type { IncidentDto, IncidentPriority, IncidentStatus } from '@features/incidents';

// Styles
import './incidents.page.scss';

// Types
import type { TableColumnsType } from 'antd';

// Same breakpoint as the SCSS `media-query(desktop)`: at and below it the table becomes cards.
const COMPACT_MAX_WIDTH = 1024;
const PAGE_SIZE = 10;
// Fewer than a page: with few records a full page of placeholders makes the screen jump when the data arrives.
const SKELETON_ROWS = 6;
const SEARCH_DEBOUNCE_MS = 300;
const FILTER_KEYS = ['status', 'priority'] as const;
const STATUS_VARIANT = {
  open: 'info',
  in_progress: 'warning',
  resolved: 'success',
  closed: 'primary',
} as const;
const PRIORITY_VARIANT = { low: 'default', medium: 'warning', high: 'danger' } as const;

export const IncidentsPage = () => {
  const [t] = useTranslation('incidents');
  const { widthSize } = useDimensions();
  const isCompact = widthSize <= COMPACT_MAX_WIDTH;
  const { page, search, filters, setPage, setSearch, setFilter } = useListQueryParams(FILTER_KEYS);
  const status = filters.status[0] as IncidentStatus | undefined;
  const priority = filters.priority[0] as IncidentPriority | undefined;
  const debouncedSearch = useDebouncedValue(search, SEARCH_DEBOUNCE_MS);
  const { data, isLoading, isError, refetch } = useIncidentsQuery({
    page,
    limit: PAGE_SIZE,
    search: debouncedSearch,
    status,
    priority,
  });
  const { data: permissionKeys } = useMyPermissionKeysQuery();
  const can = (action: string) => permissionKeys?.has(`INCIDENTS.${action}`) ?? false;
  const manages = can('MANAGE');
  // `undefined` keeps the form closed; `null` opens it empty.
  const [editing, setEditing] = useState<IncidentDto | null | undefined>(undefined);
  const [openedId, setOpenedId] = useState<number | null>(null);
  const remove = useRemoveIncidentMutation();
  const notify = useNotify();
  const [removing, setRemoving] = useState<IncidentDto | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);

  const confirmRemove = async () => {
    if (!removing) return;
    setRemoveError(null);
    try {
      await remove.mutateAsync(removing.id);
      notify.success(t('toast.removed'));
      setRemoving(null);
    } catch (error) {
      setRemoveError(errorText(error, t('form.genericError')));
    }
  };

  const incidents = data?.items ?? [];
  const isFiltered =
    debouncedSearch.trim() !== '' || status !== undefined || priority !== undefined;
  const emptyState = <EmptyStateComponent description={isFiltered ? t('noResults') : t('empty')} />;

  const renderTags = ({ status: state, priority: level }: IncidentDto) => (
    <div className="flex flex-wrap gap-1">
      <TagComponent variant={STATUS_VARIANT[state]}>{t(`status.${state}`)}</TagComponent>
      <TagComponent variant={PRIORITY_VARIANT[level]}>{t(`priority.${level}`)}</TagComponent>
    </div>
  );
  const renderOpen = (incident: IncidentDto) => (
    <button type="button" className="incidents__open" onClick={() => setOpenedId(incident.id)}>
      {incident.title}
    </button>
  );
  // Never while it is being worked on; the API enforces it too.
  const canRemove = (incident: IncidentDto) => can('DELETE') && incident.status !== 'in_progress';
  const renderEdit = (incident: IncidentDto) => (
    <div className="flex gap-2">
      {can('EDIT') && incident.status === 'open' && (
        <ButtonComponent
          color="primary"
          variant="outlined"
          icon={<FiEdit2 />}
          aria-label={t('editOf', { title: incident.title })}
          onClick={() => setEditing(incident)}
        />
      )}
      {canRemove(incident) && (
        <ButtonComponent
          color="danger"
          variant="outlined"
          icon={<FiTrash2 />}
          aria-label={t('removeOf', { title: incident.title })}
          onClick={() => {
            setRemoveError(null);
            setRemoving(incident);
          }}
        />
      )}
    </div>
  );
  const renderWhere = ({ tower, number }: IncidentDto) =>
    tower && number ? t('apartment', { tower, number }) : t('noApartment');

  const columns: TableColumnsType<IncidentDto> = [
    {
      title: t('columns.incident'),
      key: 'incident',
      render: (_, incident) => (
        <div className="flex flex-col">
          {renderOpen(incident)}
          <span className="incidents__meta">{incident.reporterName}</span>
        </div>
      ),
    },
    { title: t('columns.where'), key: 'where', width: 170, render: (_, item) => renderWhere(item) },
    {
      title: t('columns.date'),
      key: 'date',
      width: 120,
      render: (_, { createdAt }) => dayjs(createdAt).format('DD/MM/YYYY'),
    },
    {
      title: t('columns.status'),
      key: 'status',
      width: 210,
      render: (_, item) => renderTags(item),
    },
    { key: 'actions', width: 110, render: (_, item) => renderEdit(item) },
  ];

  const renderContent = () => {
    if (isLoading) {
      return (
        <SkeletonComponent
          variant={isCompact ? 'cards' : 'table'}
          rows={SKELETON_ROWS}
          columns={['stack', 'text', 'narrow', 'tag', 'action']}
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
      if (incidents.length === 0) return emptyState;
      return (
        <>
          <ul className="grid list-none grid-cols-1 gap-3 sm:grid-cols-2">
            {incidents.map((incident) => (
              <li className="incidents__card-item" key={incident.id}>
                <div className="flex items-start justify-between gap-2">
                  {renderOpen(incident)}
                  {renderEdit(incident)}
                </div>
                {renderTags(incident)}
                <p className="incidents__meta">
                  {incident.reporterName}, {renderWhere(incident)},{' '}
                  {dayjs(incident.createdAt).format('DD/MM/YYYY')}
                </p>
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
      <TableComponent<IncidentDto>
        rowKey="id"
        columns={columns}
        dataSource={incidents}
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
    <div className="incidents">
      <PageCardComponent>
        <header className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <h1 className="incidents__title">{t(manages ? 'manageTitle' : 'title')}</h1>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <InputMainComponent
              allowClear
              height="md"
              className="incidents__search"
              prefix={<FiSearch />}
              placeholder={t('search')}
              aria-label={t('search')}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <SelectMainComponent
              allowClear
              className="incidents__filter"
              aria-label={t('columns.status')}
              placeholder={t('allStatuses')}
              value={status ?? null}
              options={INCIDENT_STATUSES.map((value) => ({ value, label: t(`status.${value}`) }))}
              onChange={(value: IncidentStatus | undefined) =>
                setFilter('status', value ? [value] : [])
              }
            />
            <SelectMainComponent
              allowClear
              className="incidents__filter"
              aria-label={t('form.priority')}
              placeholder={t('allPriorities')}
              value={priority ?? null}
              options={INCIDENT_PRIORITIES.map((value) => ({
                value,
                label: t(`priority.${value}`),
              }))}
              onChange={(value: IncidentPriority | undefined) =>
                setFilter('priority', value ? [value] : [])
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

      {editing !== undefined && (
        <IncidentFormModal incident={editing} onClose={() => setEditing(undefined)} />
      )}
      {removing && (
        <ConfirmModalComponent
          title={t('confirm.removeTitle')}
          message={t('confirm.removeMessage', { title: removing.title })}
          confirmLabel={t('confirm.removeYes')}
          loading={remove.isPending}
          errorMessage={removeError}
          onConfirm={() => void confirmRemove()}
          onCancel={() => setRemoving(null)}
        />
      )}
      {openedId !== null && (
        <IncidentDetailModal id={openedId} manages={manages} onClose={() => setOpenedId(null)} />
      )}
    </div>
  );
};
