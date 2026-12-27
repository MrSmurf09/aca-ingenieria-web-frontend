// @vitest-environment jsdom
// @vitest-environment-options { "url": "http://localhost:3001" }
// Libraries
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';

// Test support
import { env } from '@shared/lib/core/env';
import { apiServer } from '../../../test/api-handlers';
import { accessibilityViolations, renderPage } from '../../../test/render-page';
import texts from '@shared/translations/locales/es/logs.json';
import { LogsPage } from './logs.page';

const API = `${env.apiUrl}${env.api}`;

const ACTIVITY = {
  id: 1,
  createdAt: '2026-12-26T15:00:00.000Z',
  module: 'authentication',
  action: 'User login',
  method: 'POST',
  url: '/api/v1/authentication/login',
  status: 'failure',
  statusCode: 401,
  userId: null,
  userName: null,
  actor: 'ad***@example.com',
  durationMs: 12,
  requestId: 'req-1',
};
const ERROR_ITEM = {
  id: 7,
  createdAt: '2026-12-26T15:00:01.000Z',
  level: 'warn',
  message: 'Wrong credentials',
  errorCode: 'AUTH-001',
  context: 'POST /api/v1/authentication/login',
  method: 'POST',
  url: '/api/v1/authentication/login',
  statusCode: 401,
  userId: null,
  requestId: 'req-1',
};
const page = <T,>(items: T[]) => ({ items, total: items.length, page: 1, limit: 15 });

const answer = (list: unknown[] = [ACTIVITY], errors: unknown[] = [ERROR_ITEM]) => {
  const seen: URL[] = [];
  apiServer.use(
    http.get(`${API}/log/list`, ({ request }) => {
      seen.push(new URL(request.url));
      return HttpResponse.json(page(list));
    }),
    http.get(`${API}/log/modules`, () => HttpResponse.json(['authentication', 'visits'])),
    http.get(`${API}/log/errors`, ({ request }) => {
      seen.push(new URL(request.url));
      return HttpResponse.json(page(errors));
    })
  );
  return seen;
};

beforeAll(() => apiServer.listen({ onUnhandledFrame: 'error' }));
afterEach(() => apiServer.resetHandlers());
afterAll(() => apiServer.close());

describe('LogsPage', () => {
  it('lists the activity and has no axe violations', async () => {
    answer();
    const { container } = await renderPage(<LogsPage />, '/admin/logs');

    expect(await screen.findByText('User login')).toBeInTheDocument();
    expect(screen.getByText(`${texts.result.failure} 401`)).toBeInTheDocument();
    await waitFor(async () => expect(await accessibilityViolations(container)).toEqual([]));
  });

  it('sends the filters of the URL to the API', async () => {
    const seen = answer();
    await renderPage(
      <LogsPage />,
      '/admin/logs?module=authentication&result=failure&method=POST&days=2026-12-01..2026-12-05&q=login'
    );

    await screen.findByText('User login');

    await waitFor(() => {
      const last = seen[seen.length - 1]!.searchParams;
      expect(Object.fromEntries(last)).toMatchObject({
        module: 'authentication',
        result: 'failure',
        method: 'POST',
        from: '2026-12-01',
        to: '2026-12-05',
        search: 'login',
        page: '1',
        limit: '15',
      });
    });
  });

  it('ignores a day filter that is not a date', async () => {
    const seen = answer();
    await renderPage(<LogsPage />, '/admin/logs?days=yesterday..tomorrow');

    await screen.findByText('User login');

    const params = seen[seen.length - 1]!.searchParams;
    expect(params.has('from')).toBe(false);
    expect(params.has('to')).toBe(false);
  });

  it('opens the detail, shows the redacted data and jumps to the error of the same request', async () => {
    answer();
    apiServer.use(
      http.get(`${API}/log/1`, () =>
        HttpResponse.json({
          ...ACTIVITY,
          description: 'Why it happened',
          params: null,
          query: null,
          body: { email: 'ad@example.com', password: '[REDACTED]' }, // pragma: allowlist secret
          relatedErrors: [ERROR_ITEM],
        })
      ),
      http.get(`${API}/log/errors/7`, () =>
        HttpResponse.json({
          ...ERROR_ITEM,
          stack: 'Error: boom',
          request: null,
          additionalInfo: null,
          relatedActivity: [ACTIVITY],
        })
      )
    );
    await renderPage(<LogsPage />, '/admin/logs');
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: /User login/ }));

    expect(await screen.findByText(texts.detail.activityTitle)).toBeInTheDocument();
    expect(await screen.findByText(/\[REDACTED\]/)).toBeInTheDocument();
    expect(screen.getByText('Why it happened')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /AUTH-001: Wrong credentials/ }));

    expect(await screen.findByText(texts.detail.errorTitle)).toBeInTheDocument();
    expect(await screen.findByText('Error: boom')).toBeInTheDocument();
  });

  it('says so when no entry matches the filters and offers to clear them', async () => {
    answer([]);
    await renderPage(<LogsPage />, '/admin/logs?result=success');

    expect(await screen.findByText(texts.noResults)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: texts.clearFilters })).toBeInTheDocument();
  });

  it('shows the empty state of a trail without entries and no clear button', async () => {
    answer([]);
    await renderPage(<LogsPage />, '/admin/logs');

    expect(await screen.findByText(texts.emptyActivity)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: texts.clearFilters })).not.toBeInTheDocument();
  });

  it('lists the server errors in the errors tab', async () => {
    answer();
    await renderPage(<LogsPage />, '/admin/logs?tab=errors');

    expect(await screen.findByText('Wrong credentials')).toBeInTheDocument();
    expect(screen.getByText(texts.level.warn)).toBeInTheDocument();
    expect(screen.queryByText('User login')).not.toBeInTheDocument();
  });

  it('lets the user retry when the list cannot be loaded', async () => {
    apiServer.use(
      http.get(`${API}/log/list`, () => HttpResponse.json({ message: 'boom' }, { status: 500 })),
      http.get(`${API}/log/modules`, () => HttpResponse.json([]))
    );
    await renderPage(<LogsPage />, '/admin/logs');

    expect(
      await screen.findByText(texts.loadError, undefined, { timeout: 5000 })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: texts.retry })).toBeInTheDocument();
  });
});
