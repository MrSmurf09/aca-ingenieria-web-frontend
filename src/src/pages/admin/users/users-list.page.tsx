// Components
import { ButtonComponent } from '@shared/ui/button/button.component';
import { CollapseComponent } from '@shared/ui/collapse/collapse.component';
import { DrawerComponent } from '@shared/ui/drawer/drawer.component';
import { EmptyStateComponent } from '@shared/ui/empty-state/empty-state.component';
import { InputMainComponent } from '@shared/ui/inputs/input-main/input-main.component';
import { SkeletonComponent } from '@shared/ui/skeleton/skeleton.component';
import { PageCardComponent } from '@shared/ui/page-card/page-card.component';
import { PaginationComponent } from '@shared/ui/pagination/pagination.component';
import { SelectMainComponent } from '@shared/ui/select/select-main/select-main.component';
import { TableComponent } from '@shared/ui/table/table.component';
import { TagComponent } from '@shared/ui/tag/tag.component';

// Hooks
import { useDebouncedValue } from '@shared/lib/hooks/debounced-value.hooks';
import { useDimensions } from '@shared/lib/hooks/dimensions.hooks';
import { useListQueryParams } from '@shared/lib/hooks/list-query-params.hooks';

// Libraries
import { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiEye, FiFilter, FiMail, FiPlus, FiSearch, FiTrash2 } from 'react-icons/fi';

// Features
import { UserAvatarComponent } from '@features/user-avatar';
import { useMyPermissionKeysQuery } from '@features/authentication';
import { useMyProfileQuery } from '@features/settings-profile';
import {
  CreateUserModal,
  DeleteUserModal,
  InvitationModal,
  USERS_CREATE_PERMISSION_KEY,
  USERS_DELETE_PERMISSION_KEY,
  getRoleTagVariant,
  useRolesQuery,
  useUsersQuery,
} from '@features/user-administration';
import type { RoleDto, UserListItemDto } from '@features/user-administration';

// Styles
import './users-list.page.scss';

// Types
import type { TableColumnsType } from 'antd';

// Same breakpoint as the SCSS `media-query(desktop)`: at and below it the table becomes accordion cards.
const COMPACT_MAX_WIDTH = 1024;
const PAGE_SIZE = 10;
// Wait after the last keystroke before searching, so typing a name is one request, not one per letter.
const SEARCH_DEBOUNCE_MS = 300;
// Filters kept in the URL next to `page` and `q` (see `useListQueryParams`).
const FILTER_KEYS = ['role'] as const;

export const UsersListPage = () => {
  const [t] = useTranslation('user-administration');
  const navigate = useNavigate();
  const location = useLocation();
  const { widthSize } = useDimensions();
  const isCompact = widthSize <= COMPACT_MAX_WIDTH;

  // Page, search and role filter live in the URL, so coming back from a user lands on the same view.
  const {
    page,
    search,
    filters,
    setPage,
    setSearch: changeSearch,
    setFilter,
  } = useListQueryParams(FILTER_KEYS);
  const roleKeys = filters.role;
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<UserListItemDto | null>(null);
  const [userToInvite, setUserToInvite] = useState<UserListItemDto | null>(null);
  const { data: permissionKeys } = useMyPermissionKeysQuery();
  const canCreate = permissionKeys?.has(USERS_CREATE_PERMISSION_KEY) ?? false;
  const canDelete = permissionKeys?.has(USERS_DELETE_PERMISSION_KEY) ?? false;
  // Your own row never offers Delete (the backend refuses it anyway).
  const { data: myProfile } = useMyProfileQuery(canDelete);
  const [draftRoleKeys, setDraftRoleKeys] = useState<string[]>([]);
  const debouncedSearch = useDebouncedValue(search, SEARCH_DEBOUNCE_MS);

  // The backend pages, searches and filters; this page only keeps the query.
  const {
    data: usersPage,
    isLoading,
    isError,
    refetch,
  } = useUsersQuery({ page, limit: PAGE_SIZE, search: debouncedSearch, roleKeys });
  const users = usersPage?.items ?? [];
  const isFiltered = debouncedSearch.trim() !== '' || roleKeys.length > 0;
  // The roles only feed labels and the filter; the list still works if they fail to load.
  const { data: roles = [] } = useRolesQuery();

  const changeRoleKeys = (value: string[]) => setFilter('role', value);

  const roleLabels = useMemo(
    () => new Map(roles.map((role: RoleDto) => [role.key, role.label])),
    [roles]
  );

  // `from` lets the detail's Back and breadcrumb return to this exact page, search and filter.
  const openUser = (user: UserListItemDto) =>
    navigate(`/admin/users/${user.id}`, {
      state: { from: `${location.pathname}${location.search}` },
    });

  const renderRole = (roleKey: string | null) => (
    <TagComponent variant={getRoleTagVariant(roleKey)}>
      {roleKey ? (roleLabels.get(roleKey) ?? roleKey) : t('list.noRole')}
    </TagComponent>
  );

  const renderStatus = (isState: boolean, pendingActivation = false) =>
    pendingActivation ? (
      <TagComponent variant="warning">{t('invitation.pendingTag')}</TagComponent>
    ) : (
      <TagComponent variant={isState ? 'success' : 'danger'}>
        {t(isState ? 'list.statusActive' : 'list.statusInactive')}
      </TagComponent>
    );

  // Only for accounts that never chose a password, and only for who can create users (the backend asks the same).
  const renderInviteButton = (user: UserListItemDto) =>
    canCreate && user.pendingActivation ? (
      <ButtonComponent
        color="primary"
        variant="outlined"
        size="small"
        className="users-list__view-button"
        icon={<FiMail />}
        aria-label={t('invitation.action', { name: user.name })}
        onClick={() => setUserToInvite(user)}
      />
    ) : null;

  const renderViewButton = (user: UserListItemDto) => (
    <ButtonComponent
      color="primary"
      variant="outlined"
      size="small"
      className="users-list__view-button"
      icon={<FiEye />}
      aria-label={t('list.viewAction', { name: user.name })}
      onClick={() => openUser(user)}
    />
  );

  const renderDeleteButton = (user: UserListItemDto) =>
    canDelete && user.id !== myProfile?.id ? (
      <ButtonComponent
        color="danger"
        variant="outlined"
        size="small"
        className="users-list__view-button"
        icon={<FiTrash2 />}
        aria-label={t('delete.action', { name: user.name })}
        onClick={() => setUserToDelete(user)}
      />
    ) : null;

  const emptyState = (
    <EmptyStateComponent description={isFiltered ? t('list.noResults') : t('list.empty')} />
  );

  const columns: TableColumnsType<UserListItemDto> = [
    {
      title: t('list.columns.user'),
      key: 'user',
      width: '34%',
      ellipsis: true,
      render: (_, user) => (
        <div className="users-list__person">
          <UserAvatarComponent
            userId={user.id}
            avatarFileId={user.avatarFileId}
            name={user.name}
            size={32}
          />
          <div className="users-list__person-text">
            <span className="users-list__person-name">{user.name}</span>
            <span className="users-list__person-nickname">{user.nickName}</span>
          </div>
        </div>
      ),
    },
    { title: t('list.columns.email'), dataIndex: 'email', key: 'email', ellipsis: true },
    {
      title: t('list.columns.role'),
      dataIndex: 'roleKey',
      key: 'roleKey',
      align: 'center',
      width: 170,
      filters: roles.map((role) => ({ text: role.label, value: role.key })),
      filteredValue: roleKeys,
      filterIcon: (filtered: boolean) => (
        <FiFilter
          role="img"
          aria-label={t('list.filtersButton')}
          className={filtered ? 'users-list__filter-icon--active' : undefined}
        />
      ),
      render: renderRole,
    },
    {
      title: t('list.columns.status'),
      dataIndex: 'isState',
      key: 'isState',
      align: 'center',
      width: 120,
      render: (_, user) => renderStatus(user.isState, user.pendingActivation),
    },
    {
      key: 'actions',
      align: 'center',
      width: canDelete || canCreate ? 136 : 70,
      render: (_, user) => (
        <div className="users-list__row-actions">
          {renderInviteButton(user)}
          {renderViewButton(user)}
          {renderDeleteButton(user)}
        </div>
      ),
    },
  ];

  const renderContent = () => {
    if (isLoading) {
      return <SkeletonComponent variant={isCompact ? 'cards' : 'table'} rows={PAGE_SIZE} />;
    }
    if (isError) {
      return (
        <div className="users-list__error">
          <p className="users-list__error-text">{t('list.loadErrorMessage')}</p>
          <ButtonComponent color="primary" variant="outlined" onClick={() => refetch()}>
            {t('list.retryButton')}
          </ButtonComponent>
        </div>
      );
    }

    if (isCompact) {
      if (users.length === 0) return emptyState;
      return (
        <>
          <CollapseComponent
            accordion
            className="collapse users-list__cards"
            items={users.map((user) => ({
              key: String(user.id),
              label: (
                <div className="users-list__person">
                  <UserAvatarComponent
                    userId={user.id}
                    avatarFileId={user.avatarFileId}
                    name={user.name}
                    size={36}
                  />
                  <span className="users-list__person-name">{user.name}</span>
                </div>
              ),
              children: (
                <div className="users-list__card-body">
                  <dl className="users-list__card-fields">
                    <div className="users-list__card-field">
                      <dt>{t('list.columns.email')}</dt>
                      <dd className="users-list__card-email">{user.email}</dd>
                    </div>
                    <div className="users-list__card-field">
                      <dt>{t('list.columns.role')}</dt>
                      <dd>{renderRole(user.roleKey)}</dd>
                    </div>
                    <div className="users-list__card-field">
                      <dt>{t('list.columns.status')}</dt>
                      <dd>{renderStatus(user.isState, user.pendingActivation)}</dd>
                    </div>
                  </dl>
                  <div className="users-list__card-footer">
                    {renderDeleteButton(user)}
                    {renderInviteButton(user)}
                    {renderViewButton(user)}
                  </div>
                </div>
              ),
            }))}
          />
          <PaginationComponent
            simple
            className="users-list__pager"
            current={page}
            pageSize={PAGE_SIZE}
            total={usersPage?.total ?? 0}
            hideOnSinglePage
            onChange={setPage}
          />
        </>
      );
    }

    return (
      <TableComponent<UserListItemDto>
        rowKey="id"
        columns={columns}
        dataSource={users}
        locale={{ emptyText: emptyState }}
        pagination={{
          current: page,
          pageSize: PAGE_SIZE,
          total: usersPage?.total ?? 0,
          showSizeChanger: false,
          hideOnSinglePage: true,
        }}
        onChange={(pagination, filters) => {
          const nextRoleKeys = (filters['roleKey'] as string[] | null) ?? [];
          if (nextRoleKeys.join() !== roleKeys.join()) changeRoleKeys(nextRoleKeys);
          else setPage(pagination.current ?? 1);
        }}
      />
    );
  };

  return (
    <div className="users-list">
      <PageCardComponent className="users-list__card">
        <header className="users-list__header">
          <h1 className="users-list__title">{t('list.title')}</h1>
          <div className="users-list__header-actions">
            <InputMainComponent
              allowClear
              height="md"
              className="users-list__search"
              prefix={<FiSearch className="users-list__search-icon" />}
              placeholder={t('list.searchPlaceholder')}
              aria-label={t('list.searchPlaceholder')}
              value={search}
              onChange={(event) => changeSearch(event.target.value)}
            />
            {canCreate && (
              <ButtonComponent
                type="primary"
                className="users-list__create-button"
                icon={<FiPlus />}
                onClick={() => setIsCreateOpen(true)}
              >
                {t('create.button')}
              </ButtonComponent>
            )}
            {isCompact && (
              <ButtonComponent
                color="primary"
                variant="outlined"
                className="users-list__filters-button"
                icon={<FiFilter />}
                onClick={() => {
                  setDraftRoleKeys(roleKeys);
                  setIsDrawerOpen(true);
                }}
              >
                {t('list.filtersButton')}
                {roleKeys.length > 0 && (
                  <span className="users-list__filters-badge">{roleKeys.length}</span>
                )}
              </ButtonComponent>
            )}
          </div>
        </header>
        {renderContent()}
      </PageCardComponent>

      {isCreateOpen && <CreateUserModal onClose={() => setIsCreateOpen(false)} />}
      {userToInvite && (
        <InvitationModal user={userToInvite} onClose={() => setUserToInvite(null)} />
      )}
      {userToDelete && (
        <DeleteUserModal
          user={userToDelete}
          onClose={() => setUserToDelete(null)}
          onDeleted={() => {
            setUserToDelete(null);
            // The last row of the last page is gone: step back so the list does not show an empty page.
            if (users.length === 1 && page > 1) setPage(page - 1);
          }}
        />
      )}

      {isCompact && (
        <DrawerComponent
          size={widthSize < 768 ? '100%' : 380}
          title={t('list.filtersTitle')}
          open={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          footer={
            <>
              <ButtonComponent
                color="primary"
                variant="outlined"
                onClick={() => setDraftRoleKeys([])}
              >
                {t('list.clearFilters')}
              </ButtonComponent>
              <ButtonComponent
                type="primary"
                onClick={() => {
                  changeRoleKeys(draftRoleKeys);
                  setIsDrawerOpen(false);
                }}
              >
                {t('list.applyFilters')}
              </ButtonComponent>
            </>
          }
        >
          <div className="users-list__drawer">
            <label className="users-list__drawer-field" htmlFor="users-role-filter">
              <span className="users-list__drawer-label">{t('list.roleFilterLabel')}</span>
              <SelectMainComponent
                id="users-role-filter"
                mode="multiple"
                height="md"
                maxTagCount="responsive"
                placeholder={t('list.roleFilterPlaceholder')}
                value={draftRoleKeys}
                options={roles.map((role) => ({ label: role.label, value: role.key }))}
                onChange={(value) => setDraftRoleKeys(value as string[])}
              />
            </label>
          </div>
        </DrawerComponent>
      )}
    </div>
  );
};
