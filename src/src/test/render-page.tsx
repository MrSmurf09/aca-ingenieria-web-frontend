// Libraries
import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import { axe } from 'vitest-axe';
import type { ReactElement } from 'react';

// Providers
import { ProfileThemeProvider } from '../pages/app/profile-theme.provider';

// Redux
import { rootReducer } from '@app/store/root-reducer.store';

// Translations
import { i18n, i18nReady, loadLocales } from '@shared/translations/i18n';

// jsdom has no layout engine, so contrast cannot be computed there: that single rule is off (the palette is checked
// in the browser); everything else stays on.
const AXE_OPTIONS = { rules: { 'color-contrast': { enabled: false } } };

// jsdom lacks these browser APIs and antd reads them on mount. They report "no match" / no observation.
export function installBrowserShims() {
  window.matchMedia ??= (query: string): MediaQueryList =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }) as MediaQueryList;
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

// Mounts a page with the real providers (store, router, query client, i18n in Spanish) and no network but MSW's.
export async function renderPage(page: ReactElement, route = '/') {
  installBrowserShims();
  await i18nReady;
  await i18n.changeLanguage('es');
  // changeLanguage starts loadLocales without awaiting it; awaiting it here keeps the bundles from loading after teardown.
  await loadLocales('es');
  const store = configureStore({ reducer: rootReducer });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  return render(
    <QueryClientProvider client={queryClient}>
      <Provider store={store}>
        <ProfileThemeProvider>
          <MemoryRouter initialEntries={[route]}>{page}</MemoryRouter>
        </ProfileThemeProvider>
      </Provider>
    </QueryClientProvider>
  );
}

// A known violation that is accepted for now. The reason is mandatory so an exception is never silent, and it is
// narrow: one rule and only the nodes whose HTML contains `nodeContains`.
export interface AcceptedViolation {
  rule: string;
  nodeContains: string;
  reason: string;
}

// Violations with their rule id and the offending nodes, so a failure says what to fix.
export async function accessibilityViolations(
  container: HTMLElement,
  accepted: AcceptedViolation[] = []
) {
  const { violations } = await axe(container, AXE_OPTIONS);
  return violations
    .map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      nodes: violation.nodes
        .map((node) => node.html)
        .filter(
          (html) =>
            !accepted.some(
              (entry) => entry.rule === violation.id && html.includes(entry.nodeContains)
            )
        ),
    }))
    .filter((violation) => violation.nodes.length > 0);
}
