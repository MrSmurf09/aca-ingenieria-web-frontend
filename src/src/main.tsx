// Config
import './shared/lib/core/config/dayjs.config';

// libraries
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import * as Sentry from '@sentry/react';

// Components
import { ConfigErrorComponent } from './shared/ui/config-error/config-error.component';
import { ErrorFallbackComponent } from './shared/ui/error-fallback/error-fallback.component';

// Env
import { envProblems } from './shared/lib/core/env';

// Observability
import { initSentry } from './shared/lib/observability/sentry';

// Pages
import { AppPage } from './pages/app/app.page';
import { ProfileThemeProvider } from './pages/app/profile-theme.provider';

// Hooks
import { applyTheme, readInitialTheme } from './shared/lib/hooks/theme.hooks';

// Providers
import { AlertProvider } from './app/providers/alert/alert.provider';
import { AntdProvider } from './app/providers/antd/antd.provider';
import { QueryProvider } from './app/providers/query/query.provider';

// Redux
import { store } from './app/store/configure-store.prod.store';

// Styles
import './tailwind.css';
import './index.scss';
import './shared/styles/variables.module.scss';
import './shared/styles/theme.scss';
import './shared/styles/fonts/fonts.scss';

// Translations
import { i18nReady } from './shared/translations/i18n';

initSentry();

// Before the first render, so the page never paints in the wrong theme (an inline script would break the CSP).
applyTheme(readInitialTheme());

void i18nReady.then(() => {
  const root = createRoot(document.getElementById('root')!);

  // A build missing required settings shows the list of problems instead of a broken app.
  if (envProblems.length > 0) {
    root.render(<ConfigErrorComponent problems={envProblems} />);
    return;
  }

  root.render(
    <StrictMode>
      <Sentry.ErrorBoundary
        fallback={({ resetError }) => <ErrorFallbackComponent resetError={resetError} />}
      >
        <QueryProvider>
          <Provider store={store}>
            <ProfileThemeProvider>
              <AntdProvider>
                <AlertProvider>
                  <AppPage />
                </AlertProvider>
              </AntdProvider>
            </ProfileThemeProvider>
          </Provider>
        </QueryProvider>
      </Sentry.ErrorBoundary>
    </StrictMode>
  );
});
