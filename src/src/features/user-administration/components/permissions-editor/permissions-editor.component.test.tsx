// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PermissionsEditorComponent } from './permissions-editor.component';
import {
  createUserSelection,
  toGrantedIds,
  toOverridesDto,
} from '../../lib/permissions-editor.util';
import type { PermissionsSelection } from '../../lib/permissions-editor.util';
import type { WorkspaceAdminTreeItem } from '../../types';

vi.mock('react-i18next', () => ({
  useTranslation: () => [
    (key: string, options?: Record<string, unknown>) =>
      options ? `${key}:${Object.values(options).join('/')}` : key,
  ],
}));

const tree: WorkspaceAdminTreeItem[] = [
  {
    id: 1,
    key: 'ADMIN',
    label: 'Administration',
    group: 0,
    permissions: [],
    children: [
      {
        id: 2,
        key: 'USERS',
        label: 'Users',
        group: 0,
        permissions: [
          { permissionId: 10, actionKey: 'VIEW', actionLabel: 'View' },
          { permissionId: 11, actionKey: 'EDIT', actionLabel: 'Edit' },
        ],
        children: [],
      },
    ],
  },
  // Nothing to grant: never rendered.
  { id: 3, key: 'EMPTY', label: 'Empty module', group: 0, permissions: [], children: [] },
];

// Only the arrow toggles a panel (the header holds a checkbox, so it cannot be a button itself).
const toggleOf = (title: string): HTMLElement => {
  const header = screen.getByText(title).closest('.ant-collapse-header');
  const toggle = header?.querySelector<HTMLElement>('.ant-collapse-expand-icon');
  if (!toggle) throw new Error(`No toggle for "${title}"`);
  return toggle;
};

// Panels start closed: open the module, then its sub-module, to reach the permission rows.
const renderEditor = async (value: PermissionsSelection, { expand = true } = {}) => {
  const onChange = vi.fn();
  render(<PermissionsEditorComponent workspaceTree={tree} value={value} onChange={onChange} />);
  if (expand) {
    await userEvent.click(toggleOf('Administration'));
    await userEvent.click(toggleOf('Users'));
  }
  return onChange;
};

describe('PermissionsEditorComponent', () => {
  it('starts with every panel closed, the module header still showing its counter', async () => {
    await renderEditor(createUserSelection([10], []), { expand: false });

    expect(screen.queryByRole('checkbox', { name: 'View' })).not.toBeInTheDocument();
    expect(screen.getByText('editor.counter:1/2')).toBeInTheDocument();
  });

  it('lists the permissions once opened and hides modules with nothing to grant', async () => {
    await renderEditor(createUserSelection([10], []));

    expect(screen.getByRole('checkbox', { name: 'View' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Edit' })).not.toBeChecked();
    expect(screen.queryByText('Empty module')).not.toBeInTheDocument();
  });

  it('labels each row with where its value comes from (user mode)', async () => {
    await renderEditor(createUserSelection([10], [{ permissionId: 11, effect: 'grant' }]));

    const viewRow = screen.getByRole('checkbox', { name: 'View' }).closest('li')!;
    const editRow = screen.getByRole('checkbox', { name: 'Edit' }).closest('li')!;
    expect(within(viewRow).getByText('editor.sourceRole')).toBeInTheDocument();
    expect(within(editRow).getByText('editor.sourceCustom')).toBeInTheDocument();
  });

  it('reports a toggle as an override against the role default', async () => {
    const onChange = await renderEditor(createUserSelection([10], []));

    await userEvent.click(screen.getByRole('checkbox', { name: 'Edit' }));

    expect(toOverridesDto(onChange.mock.calls[0]![0])).toEqual([
      { permissionId: 11, effect: 'grant' },
    ]);
  });

  it('shows a partially checked module as indeterminate and selects all of it at once', async () => {
    const onChange = await renderEditor({ mode: 'role', granted: new Set([10]) });

    const selectAll = screen.getByRole('checkbox', { name: 'editor.selectAll:Administration' });
    expect(selectAll.closest('.ant-checkbox')).toHaveClass('ant-checkbox-indeterminate');
    // The module and its only child both hold permissions 10/11.
    expect(screen.getAllByText('editor.counter:1/2')).toHaveLength(2);

    await userEvent.click(selectAll);

    expect(toGrantedIds(onChange.mock.calls[0]![0])).toEqual([10, 11]);
  });

  it('offers "reset to role" only where overrides exist, and it clears them', async () => {
    const onChange = await renderEditor(
      createUserSelection([10], [{ permissionId: 10, effect: 'revoke' }])
    );

    // Exact name: each collapse header is itself a role="button" whose name contains the whole header text.
    const resetButtons = screen.getAllByRole('button', { name: 'editor.resetToRole' });
    await userEvent.click(resetButtons[0]!);

    expect(toOverridesDto(onChange.mock.calls[0]![0])).toEqual([]);
  });

  it('never shows sources or reset in role mode', async () => {
    await renderEditor({ mode: 'role', granted: new Set([10]) });

    expect(screen.queryByText('editor.sourceRole')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'editor.resetToRole' })).not.toBeInTheDocument();
  });
});
