// Components
import { ButtonComponent } from '@shared/ui/button/button.component';
import { CollapseComponent } from '@shared/ui/collapse/collapse.component';
import { EmptyStateComponent } from '@shared/ui/empty-state/empty-state.component';
import { TagComponent } from '@shared/ui/tag/tag.component';

// Libraries
import { Checkbox } from 'antd';
import { useTranslation } from 'react-i18next';
import { FiRotateCcw } from 'react-icons/fi';

// Utils
import {
  collectPermissionIds,
  getPermissionSource,
  getWorkspaceCheckState,
  hasAnyPermission,
  hasCustomPermissions,
  isPermissionChecked,
  resetToRole,
  setPermissionsChecked,
  togglePermission,
} from '../../lib/permissions-editor.util';

// Styles
import './permissions-editor.component.scss';

// Types
import type { CollapseProps } from 'antd';
import type { PermissionsEditorComponentProps } from './permissions-editor.component.type';
import type { WorkspaceAdminTreeItem } from '../../types';

// Modules and sub-modules start closed to keep the screen quiet; each header still shows its select-all state and
// `checked/total` counter, and opening a panel lists every action inline (se-21 hid them behind popovers).
export const PermissionsEditorComponent = (props: PermissionsEditorComponentProps) => {
  const { workspaceTree, value, onChange, disabled = false } = props;
  const [t] = useTranslation('user-administration');

  const buildItems = (workspaces: WorkspaceAdminTreeItem[]): NonNullable<CollapseProps['items']> =>
    workspaces.filter(hasAnyPermission).map((workspace) => {
      const state = getWorkspaceCheckState(value, workspace);
      const ids = collectPermissionIds(workspace);
      const showReset = hasCustomPermissions(value, workspace);
      const visibleChildren = workspace.children.filter(hasAnyPermission);

      return {
        key: String(workspace.id),
        // Only the arrow toggles the panel: the header holds a checkbox and a button, which cannot sit inside a
        // header that is itself a button (axe `nested-interactive`).
        collapsible: 'icon' as const,
        label: (
          <span className="permissions-editor__header">
            <Checkbox
              checked={state.all}
              indeterminate={state.indeterminate}
              disabled={disabled}
              aria-label={t('editor.selectAll', { module: workspace.label })}
              onClick={(event) => event.stopPropagation()}
              onChange={(event) =>
                onChange(setPermissionsChecked(value, ids, event.target.checked))
              }
            />
            <span className="permissions-editor__header-label">{workspace.label}</span>
          </span>
        ),
        extra: (
          <span className="permissions-editor__header-extra">
            {showReset && (
              <ButtonComponent
                type="link"
                size="small"
                icon={<FiRotateCcw />}
                disabled={disabled}
                className="permissions-editor__reset"
                aria-label={t('editor.resetToRole')}
                onClick={(event) => {
                  event.stopPropagation();
                  onChange(resetToRole(value, ids));
                }}
              >
                {t('editor.resetToRole')}
              </ButtonComponent>
            )}
            <span className="permissions-editor__counter">
              {t('editor.counter', { checked: state.checked, total: state.total })}
            </span>
          </span>
        ),
        children: (
          <div className="permissions-editor__body">
            {workspace.permissions.length > 0 && (
              <ul className="permissions-editor__list">
                {workspace.permissions.map((permission) => {
                  const source = getPermissionSource(value, permission.permissionId);
                  return (
                    <li key={permission.permissionId} className="permissions-editor__row">
                      <Checkbox
                        className="permissions-editor__checkbox"
                        checked={isPermissionChecked(value, permission.permissionId)}
                        disabled={disabled}
                        onChange={() => onChange(togglePermission(value, permission.permissionId))}
                      >
                        {permission.actionLabel}
                      </Checkbox>
                      {value.mode === 'user' && (
                        <TagComponent variant={source === 'custom' ? 'warning' : 'default'}>
                          {t(source === 'custom' ? 'editor.sourceCustom' : 'editor.sourceRole')}
                        </TagComponent>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            {visibleChildren.length > 0 && (
              <CollapseComponent
                className="collapse permissions-editor__children"
                items={buildItems(visibleChildren)}
              />
            )}
          </div>
        ),
      };
    });

  const modules = workspaceTree.filter(hasAnyPermission);
  if (modules.length === 0) return <EmptyStateComponent description={t('editor.empty')} />;

  return <CollapseComponent className="collapse permissions-editor" items={buildItems(modules)} />;
};
