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
import texts from '@shared/translations/locales/es/home.json';
import { HomePage } from './home.page';

const SUMMARY = {
  visits: {
    today: 2,
    inside: 1,
    upcoming: [
      {
        id: 1,
        visitorName: 'Carlos Ruiz',
        visitDate: '2999-01-01',
        status: 'expected',
        tower: 'A',
        number: '101',
      },
    ],
  },
  reservations: {
    pending: 3,
    today: 1,
    upcoming: [
      {
        id: 1,
        commonAreaName: 'Salón comunal',
        date: '2999-01-01',
        startTime: '10:00',
        endTime: '12:00',
        status: 'pending',
        tower: 'A',
        number: '202',
      },
    ],
  },
  incidents: {
    open: 4,
    inProgress: 1,
    recent: [
      {
        id: 1,
        title: 'Broken hallway light',
        priority: 'high',
        status: 'open',
        createdAt: '2026-12-21T15:00:00.000Z',
      },
    ],
  },
  apartments: { total: 10, withoutResidents: 2 },
};

const answer = (body: Parameters<typeof HttpResponse.json>[0]) =>
  apiServer.use(
    http.get(`${env.apiUrl}${env.api}/dashboard/summary`, () => HttpResponse.json(body))
  );

beforeAll(() => apiServer.listen({ onUnhandledFrame: 'error' }));
afterEach(() => apiServer.resetHandlers());
afterAll(() => apiServer.close());

describe('HomePage', () => {
  it('shows the counts and lists of every section and has no axe violations', async () => {
    answer(SUMMARY);
    const { container } = await renderPage(<HomePage />, '/home');

    expect(await screen.findByText('Carlos Ruiz')).toBeInTheDocument();
    expect(screen.getByText(texts.tiles.toApprove)).toBeInTheDocument();
    expect(screen.getByText('Salón comunal')).toBeInTheDocument();
    expect(screen.getByText('Broken hallway light')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: new RegExp(texts.tiles.openIncidents) })
    ).toHaveAttribute('href', '/incidents?status=open');
    // A tile that counts one status opens the list already filtered by it.
    expect(screen.getByRole('link', { name: new RegExp(texts.tiles.inside) })).toHaveAttribute(
      'href',
      '/visits?status=inside'
    );
    expect(screen.getByRole('link', { name: new RegExp(texts.tiles.toApprove) })).toHaveAttribute(
      'href',
      '/reservations?status=pending'
    );
    await waitFor(async () => expect(await accessibilityViolations(container)).toEqual([]));
  });

  it('draws only the sections the API sends', async () => {
    answer({ visits: SUMMARY.visits });
    await renderPage(<HomePage />, '/home');

    expect(await screen.findByText(texts.tiles.visitsToday)).toBeInTheDocument();
    expect(screen.queryByText(texts.tiles.openIncidents)).toBeNull();
    expect(screen.queryByText(texts.lists.reservations)).toBeNull();
  });

  it('says there is nothing to show when no section comes', async () => {
    answer({});
    await renderPage(<HomePage />, '/home');

    expect(await screen.findByText(texts.nothing)).toBeInTheDocument();
  });

  it('offers a retry when the summary fails', async () => {
    apiServer.use(
      http.get(`${env.apiUrl}${env.api}/dashboard/summary`, () =>
        HttpResponse.json({ message: 'boom' }, { status: 500 })
      )
    );
    await renderPage(<HomePage />, '/home');

    expect(await screen.findByText(texts.loadError)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: texts.retry })).toBeInTheDocument();
  });
});
