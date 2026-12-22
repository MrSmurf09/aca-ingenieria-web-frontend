// @vitest-environment jsdom
// @vitest-environment-options { "url": "http://localhost:3001" }
// Libraries
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

// Test support
import { env } from '@shared/lib/core/env';
import { apiServer } from '../../test/api-handlers';
import { accessibilityViolations, renderPage } from '../../test/render-page';
import texts from '@shared/translations/locales/es/apartments.json';
import { ApartmentsPage } from './apartments.page';

const PAGE = {
  items: [
    {
      id: 1,
      tower: 'A',
      number: '402',
      floor: 4,
      isActive: true,
      residents: [{ userId: 7, name: 'Ada Lovelace', email: 'ada@example.com', relation: 'owner' }],
    },
  ],
  total: 1,
  page: 1,
  limit: 10,
};

beforeAll(() => apiServer.listen({ onUnhandledFrame: 'error' }));
afterEach(() => apiServer.resetHandlers());
afterAll(() => apiServer.close());

const useList = () =>
  apiServer.use(http.get(`${env.apiUrl}${env.api}/apartment/list`, () => HttpResponse.json(PAGE)));

describe('ApartmentsPage', () => {
  it('lists each apartment with its residents and has no axe violations', async () => {
    useList();
    const { container } = await renderPage(<ApartmentsPage />, '/apartments');

    expect(await screen.findByText('Ada Lovelace')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: texts.title })).toBeInTheDocument();
    await waitFor(async () => expect(await accessibilityViolations(container)).toEqual([]));
  });
});
