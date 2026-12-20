// Types
import type { PermissionsSelection } from '../../lib/permissions-editor.util';
import type { WorkspaceAdminTreeItem } from '../../types';

export interface PermissionsEditorComponentProps {
  workspaceTree: WorkspaceAdminTreeItem[];
  // The mode travels with the value (`value.mode`: 'user' | 'role'), so the editor can never show user
  // overrides on a role or the other way around.
  value: PermissionsSelection;
  onChange: (next: PermissionsSelection) => void;
  disabled?: boolean;
}
