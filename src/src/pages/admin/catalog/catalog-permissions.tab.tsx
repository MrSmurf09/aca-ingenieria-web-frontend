// Components
import { EmptyStateComponent } from '@shared/ui/empty-state/empty-state.component';
import { SkeletonComponent } from '@shared/ui/skeleton/skeleton.component';
import { TableComponent } from '@shared/ui/table/table.component';
import { TagComponent } from '@shared/ui/tag/tag.component';
import { LoadError } from './catalog.components';

// Hooks
import { useDimensions } from '@shared/lib/hooks/dimensions.hooks';
import { COMPACT_MAX_WIDTH, indentDepth } from './catalog.hooks';

// Libraries
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { FiCheck } from 'react-icons/fi';

// Features
import {
  buildActivePermissionIndex,
  buildWorkspaceTreeRows,
  findActivePermission,
  flattenWorkspaceTree,
  useCatalogActionsQuery,
  useCatalogPermissionsQuery,
  useCatalogWorkspacesQuery,
} from '@features/user-administration';
import type { OrderedWorkspace } from '@features/user-administration';

// Types
import type { TableColumnsType } from 'antd';

// Workspaces × actions, read only: permissions are created in the database (D13); this view shows which ones
// exist so they can be granted from the Roles tab.
export const CatalogPermissionsTab = () => {
  const [t] = useTranslation('user-administration');
  const { widthSize } = useDimensions();
  const workspacesQuery = useCatalogWorkspacesQuery();
  const actionsQuery = useCatalogActionsQuery();
  const permissionsQuery = useCatalogPermissionsQuery();

  const rows = useMemo(
    () =>
      flattenWorkspaceTree(
        buildWorkspaceTreeRows((workspacesQuery.data ?? []).filter(({ isActive }) => isActive))
      ),
    [workspacesQuery.data]
  );
  const actions = useMemo(
    () => (actionsQuery.data ?? []).filter(({ isActive }) => isActive),
    [actionsQuery.data]
  );
  const index = useMemo(
    () => buildActivePermissionIndex(permissionsQuery.data ?? []),
    [permissionsQuery.data]
  );

  const queries = [workspacesQuery, actionsQuery, permissionsQuery];
  if (queries.some((query) => query.isLoading))
    return <SkeletonComponent variant={widthSize <= COMPACT_MAX_WIDTH ? 'cards' : 'table'} />;
  if (queries.some((query) => query.isError)) {
    return (
      <LoadError
        onRetry={() =>
          queries.filter((query) => query.isError).forEach((query) => void query.refetch())
        }
      />
    );
  }
  if (rows.length === 0 || actions.length === 0) {
    return <EmptyStateComponent description={t('catalog.permissions.emptyCatalog')} />;
  }

  const actionsOf = (workspaceId: number) =>
    actions.filter((action) => findActivePermission(index, workspaceId, action.id));

  const columns: TableColumnsType<OrderedWorkspace> = [
    {
      title: t('catalog.permissions.workspaceColumn'),
      key: 'workspace',
      fixed: 'left',
      width: 240,
      render: (_, { workspace, depth }) => (
        <span className={`catalog__name-label catalog__name-label--depth-${indentDepth(depth)}`}>
          {workspace.label}
        </span>
      ),
    },
    ...actions.map((action) => ({
      title: action.label,
      key: `action-${action.id}`,
      align: 'center' as const,
      width: 110,
      render: (_: unknown, { workspace }: OrderedWorkspace) =>
        findActivePermission(index, workspace.id, action.id) ? (
          <FiCheck
            className="catalog__matrix-check"
            role="img"
            aria-label={t('catalog.permissions.cellLabel', {
              action: action.label,
              workspace: workspace.label,
            })}
          />
        ) : (
          <span className="catalog__muted" aria-hidden>
            —
          </span>
        ),
    })),
  ];

  return (
    <div className="catalog__tab">
      <p className="catalog__section-description">{t('catalog.permissions.description')}</p>
      {widthSize <= COMPACT_MAX_WIDTH ? (
        <ul className="catalog__cards">
          {rows.map(({ workspace }) => {
            const available = actionsOf(workspace.id);
            return (
              <li key={workspace.id} className="catalog__card-item">
                <span className="catalog__name-label">{workspace.label}</span>
                <div className="catalog__matrix-tags">
                  {available.length > 0 ? (
                    available.map((action) => (
                      <TagComponent key={action.id} variant="primary">
                        {action.label}
                      </TagComponent>
                    ))
                  ) : (
                    <span className="catalog__muted">{t('catalog.permissions.none')}</span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <TableComponent<OrderedWorkspace>
          rowKey={(row) => row.workspace.id}
          columns={columns}
          dataSource={rows}
          scroll={{ x: 'max-content' }}
        />
      )}
    </div>
  );
};
