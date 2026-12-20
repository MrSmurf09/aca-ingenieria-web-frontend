// @vitest-environment jsdom
import { beforeAll, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';

import { i18n, i18nReady, loadLocales } from '@shared/translations/i18n';
import { installBrowserShims } from '../../../test/render-page';
import { TableComponent } from './table.component';

interface Row {
  id: number;
  name: string;
}

const COLUMNS = [{ title: 'Name', dataIndex: 'name', key: 'name' }];
const ROWS: Row[] = [{ id: 1, name: 'Ada' }];

beforeAll(async () => {
  installBrowserShims();
  await i18nReady;
  await i18n.changeLanguage('en');
  await loadLocales('en');
});

describe('TableComponent', () => {
  it('shows the range and the total under a paged table', () => {
    render(
      <TableComponent<Row>
        rowKey="id"
        columns={COLUMNS}
        dataSource={ROWS}
        pagination={{ current: 3, pageSize: 10, total: 36 }}
      />
    );

    expect(screen.getByText('21-30 of 36 total')).toBeTruthy();
  });

  it('shows no pager and no total when the table is not paged', () => {
    render(<TableComponent<Row> rowKey="id" columns={COLUMNS} dataSource={ROWS} />);

    expect(screen.queryByText(/ of \d+ total/)).toBeNull();
  });

  it('lets the caller pass its own showTotal', () => {
    render(
      <TableComponent<Row>
        rowKey="id"
        columns={COLUMNS}
        dataSource={ROWS}
        pagination={{ total: 36, showTotal: (total) => `custom ${total}` }}
      />
    );

    expect(screen.getByText('custom 36')).toBeTruthy();
  });
});
