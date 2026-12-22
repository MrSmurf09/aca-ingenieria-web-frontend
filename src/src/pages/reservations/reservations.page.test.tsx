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
import texts from '@shared/translations/locales/es/reservations.json';
import { ReservationsPage } from './reservations.page';

const PAGE = {
  items: [
    {
      id: 1,
      commonAreaId: 1,
      commonAreaName: 'BBQ',
      tower: 'A',
      number: '101',
      date: '2999-01-10',
      startTime: '10:00',
      endTime: '12:00',
      status: 'pending',
    },
  ],
  total: 1,
  page: 1,
  limit: 10,
};

beforeAll(() => apiServer.listen({ onUnhandledFrame: 'error' }));
afterEach(() => apiServer.resetHandlers());
afterAll(() => apiServer.close());

describe('ReservationsPage', () => {
  it('lists the reservations and has no axe violations', async () => {
    apiServer.use(
      http.get(`${env.apiUrl}${env.api}/reservation/list`, () => HttpResponse.json(PAGE))
    );
    const { container } = await renderPage(<ReservationsPage />, '/reservations');

    expect(await screen.findByText('BBQ')).toBeInTheDocument();
    expect(screen.getByText(texts.status.pending)).toBeInTheDocument();
    await waitFor(async () => expect(await accessibilityViolations(container)).toEqual([]));
  });
});
