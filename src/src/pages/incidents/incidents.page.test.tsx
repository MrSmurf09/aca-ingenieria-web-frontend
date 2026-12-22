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
import texts from '@shared/translations/locales/es/incidents.json';
import { IncidentsPage } from './incidents.page';

const PAGE = {
  items: [
    {
      id: 1,
      title: 'Broken hallway light',
      description: 'The hallway light does not turn on.',
      priority: 'high',
      status: 'open',
      apartmentId: 1,
      tower: 'A',
      number: '101',
      reportedById: 3,
      reporterName: 'Ana Resident',
      createdAt: '2026-12-21T15:00:00.000Z',
    },
  ],
  total: 1,
  page: 1,
  limit: 10,
};

beforeAll(() => apiServer.listen({ onUnhandledFrame: 'error' }));
afterEach(() => apiServer.resetHandlers());
afterAll(() => apiServer.close());

describe('IncidentsPage', () => {
  it('lists the incidents and has no axe violations', async () => {
    apiServer.use(http.get(`${env.apiUrl}${env.api}/incident/list`, () => HttpResponse.json(PAGE)));
    const { container } = await renderPage(<IncidentsPage />, '/incidents');

    expect(await screen.findByText('Broken hallway light')).toBeInTheDocument();
    expect(screen.getByText(texts.status.open)).toBeInTheDocument();
    expect(screen.getByText(texts.priority.high)).toBeInTheDocument();
    await waitFor(async () => expect(await accessibilityViolations(container)).toEqual([]));
  });
});
