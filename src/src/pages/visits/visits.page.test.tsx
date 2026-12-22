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
import texts from '@shared/translations/locales/es/visits.json';
import { VisitsPage } from './visits.page';

const PAGE = {
  items: [
    {
      id: 1,
      apartmentId: 1,
      tower: 'A',
      number: '101',
      visitorName: 'Carlos Ruiz',
      visitorDocument: '1000000000',
      vehiclePlate: null,
      visitDate: '2999-01-01',
      status: 'expected',
      checkedInAt: null,
      checkedOutAt: null,
    },
  ],
  total: 1,
  page: 1,
  limit: 10,
};

beforeAll(() => apiServer.listen({ onUnhandledFrame: 'error' }));
afterEach(() => apiServer.resetHandlers());
afterAll(() => apiServer.close());

describe('VisitsPage', () => {
  it('lists the visits and has no axe violations', async () => {
    apiServer.use(http.get(`${env.apiUrl}${env.api}/visit/list`, () => HttpResponse.json(PAGE)));
    const { container } = await renderPage(<VisitsPage />, '/visits');

    expect(await screen.findByText('Carlos Ruiz')).toBeInTheDocument();
    expect(screen.getByText(texts.status.expected)).toBeInTheDocument();
    await waitFor(async () => expect(await accessibilityViolations(container)).toEqual([]));
  });
});
