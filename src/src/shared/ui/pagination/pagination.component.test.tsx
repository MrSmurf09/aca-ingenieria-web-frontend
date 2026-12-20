// @vitest-environment jsdom
import { beforeAll, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';

import { i18n, i18nReady, loadLocales } from '@shared/translations/i18n';
import { installBrowserShims } from '../../../test/render-page';
import { PaginationComponent } from './pagination.component';

beforeAll(async () => {
  installBrowserShims();
  await i18nReady;
  await i18n.changeLanguage('en');
  await loadLocales('en');
});

describe('PaginationComponent', () => {
  it('shows the range being displayed and the total by default', () => {
    render(<PaginationComponent current={2} pageSize={10} total={36} />);

    expect(screen.getByText('11-20 of 36 total')).toBeTruthy();
  });

  it('caps the range on the last page', () => {
    render(<PaginationComponent current={4} pageSize={10} total={36} />);

    expect(screen.getByText('31-36 of 36 total')).toBeTruthy();
  });

  it('lets the caller pass its own showTotal', () => {
    render(<PaginationComponent total={36} showTotal={(total) => `custom ${total}`} />);

    expect(screen.getByText('custom 36')).toBeTruthy();
  });
});
