// Constants
import { InfrastructureErrorsConst } from '@shared/lib/core/constants/infrastructure/errors/infrastructure-error.const';
import { InfrastructureErrorCodesConst } from '@shared/lib/core/constants/infrastructure/errors/infrastructure-error-codes.const';
import { ApiConst } from '@shared/lib/core/constants/infrastructure/api.const';
import { LocalStorageConst } from '@shared/lib/core/constants/infrastructure/local-storage.const';
import { MaintenanceConst } from '@shared/lib/core/constants/infrastructure/maintenance.const';

// Libraries
import axios from 'axios';

// Infrastructures
import { LocalStorageInfrastructure } from './local-storage.infrastructure';
import { MaintenanceInfrastructure } from './maintenance.infrastructure';

// Hooks
import { forgetLastTheme } from '@shared/lib/hooks/theme.hooks';

// Models
import { ErrorExternalAppModel } from '@shared/lib/models/aggregates/error-external-app.model';
import { ErrorInternalAppModel } from '@shared/lib/models/aggregates/error-internal-app.model';
import { createErrorInternalApp } from '@shared/lib/models/aggregates/build-error-internal-app/build-error-internal-app.dao';

// Observability
import { logError } from '@shared/lib/observability/logger';

// Translation
import { i18n } from '@/shared/translations/i18n';
import { toSupportedLanguage } from '@/shared/translations/languages.const';

// Types
import type { ICallExternalApiOptions, ICallExternalApiResponse } from './infrastructure.type';
import type { AxiosError, AxiosResponse } from 'axios';

// The backend's error body: { statusCode, message, errorCode?, requestId?, timestamp }. `errors` is the legacy
// shape of versiones anteriores del backend, still read as a fallback.
interface ApiErrorPayload {
  message?: string | string[];
  errorCode?: string;
  requestId?: string;
  errors?: {
    code?: string;
    description?: string;
  };
}

const REQUEST_TIMEOUT_MS = 10_000;

// The backend answers every route with this 503 while its maintenance mode is on.
const isMaintenanceError = (error: unknown): error is AxiosError<ApiErrorPayload> =>
  axios.isAxiosError<ApiErrorPayload>(error) &&
  error.response?.status === 503 &&
  error.response.data?.errorCode === MaintenanceConst.ERROR_CODE;

// Retry-After is exposed by the backend's CORS config; without it (or if it is not a number) the UI uses its default.
const readRetryAfterSeconds = (error: AxiosError<ApiErrorPayload>) => {
  const seconds = Number(error.response?.headers['retry-after']);
  return Number.isFinite(seconds) && seconds > 0 ? seconds : null;
};

// An account made by an administrator answers 403 to every route but the password change until it is replaced.
const PASSWORD_CHANGE_PATH = '/password-change-required';
const PASSWORD_CHANGE_ERROR_CODE = 'GLOBAL-005';
const isPasswordChangeRequiredError = (error: unknown) =>
  axios.isAxiosError<ApiErrorPayload>(error) &&
  error.response?.status === 403 &&
  error.response.data?.errorCode === PASSWORD_CHANGE_ERROR_CODE;

const apiClient = axios.create({
  baseURL: `${ApiConst.DOMAIN}${ApiConst.API}`,
  timeout: REQUEST_TIMEOUT_MS,
});

// A request that already carries its own Authorization (the password-recovery call, authorized by the
// verification-code token) keeps it; every other call gets the stored session token.
//
// Every request also says which language the UI is showing (user-roles-permissions spec, Flow 12): the browser's
// own Accept-Language follows the OS, not the in-app language switcher, so without this a Spanish UI on an English
// OS got English error messages from the backend.
apiClient.interceptors.request.use((config) => {
  const token = LocalStorageInfrastructure.get<string>(LocalStorageConst.TOKEN_SESSION, true);
  if (token && !config.headers.has('Authorization')) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  if (!config.headers.has('Accept-Language')) {
    config.headers.set('Accept-Language', toSupportedLanguage(i18n.language));
  }
  return config;
});

// Backend access tokens expire in 15 minutes max (see base-nestjs-ts's AGENTS.md). On a 401, this
// retries once after exchanging the refresh token for a new pair — self-contained in `shared/`
// (direct axios + LocalStorageInfrastructure, no import from `features/authentication`, which the
// dependency rule forbids from `shared/`) rather than reusing authentication.service.ts's helpers.
// Concurrent 401s while a refresh is already in flight queue behind the single in-progress attempt
// instead of each firing their own refresh call.
const REFRESH_URL = '/authentication/refresh';
// Never attempted for these: refreshing on the refresh call's own 401 would loop forever, a login 401
// (wrong credentials) is not an expired-session case, a recover-password 401 means the verification-code
// token is too old — the user restarts the recovery, there is no session to refresh — and a second-factor 401
// means the challenge expired or was used up: the user logs in again.
const SKIP_REFRESH_URLS = [
  REFRESH_URL,
  '/authentication/login',
  '/authentication/mfa',
  '/authentication/recover-password',
];

interface RefreshTokenResponse {
  token: string;
  refreshToken: string;
}

let refreshPromise: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  const refreshToken = LocalStorageInfrastructure.get<string>(
    LocalStorageConst.REFRESH_TOKEN,
    true
  );
  if (!refreshToken || typeof refreshToken !== 'string') {
    throw new Error('No refresh token available');
  }

  const response = await axios.post<RefreshTokenResponse>(
    `${ApiConst.DOMAIN}${ApiConst.API}${REFRESH_URL}`,
    { refreshToken }
  );

  LocalStorageInfrastructure.set(LocalStorageConst.TOKEN_SESSION, response.data.token);
  LocalStorageInfrastructure.set(LocalStorageConst.REFRESH_TOKEN, response.data.refreshToken);
  return response.data.token;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (isPasswordChangeRequiredError(error) && window.location.pathname !== PASSWORD_CHANGE_PATH) {
      window.location.assign(PASSWORD_CHANGE_PATH);
    }
    if (!axios.isAxiosError(error) || error.response?.status !== 401) throw error;

    const originalRequest = error.config as
      (AxiosError['config'] & { _retry?: boolean }) | undefined;
    const requestUrl = originalRequest?.url ?? '';

    if (!originalRequest || originalRequest._retry || SKIP_REFRESH_URLS.includes(requestUrl)) {
      throw error;
    }
    originalRequest._retry = true;

    let newToken: string;
    try {
      refreshPromise ??= refreshAccessToken().finally(() => {
        refreshPromise = null;
      });
      newToken = await refreshPromise;
    } catch (refreshError) {
      // Refused only because the backend is in maintenance: the session may still be valid, so keep the tokens and
      // throw the refresh's own error (the maintenance screen takes over) instead of a false 401.
      if (isMaintenanceError(refreshError)) throw refreshError;
      // Refresh itself failed (missing/expired refresh token, backend down) — re-throw the *original* 401, not
      // the refresh attempt's own error, so the caller still gets the backend's real message
      // instead of a generic "no refresh token available".
      LocalStorageInfrastructure.remove(LocalStorageConst.TOKEN_SESSION);
      LocalStorageInfrastructure.remove(LocalStorageConst.REFRESH_TOKEN);
      LocalStorageInfrastructure.remove(LocalStorageConst.ROL_USER);
      forgetLastTheme();
      throw error;
    }

    // The refresh succeeding doesn't guarantee the retry succeeds too (e.g. a real permission
    // issue, not an expired token) — if it fails again, that's a new, distinct error and
    // propagates as-is, no further handling needed here.
    originalRequest.headers = originalRequest.headers ?? {};
    originalRequest.headers.Authorization = `Bearer ${newToken}`;
    return apiClient(originalRequest);
  }
);

export const ExternalApiInfrastructure = async <T = unknown>(
  options: ICallExternalApiOptions
): Promise<ICallExternalApiResponse<T>> => {
  try {
    const response: AxiosResponse<T> = await apiClient(options.config);

    if (!response.status) {
      return {
        data: null,
        error: new ErrorExternalAppModel(response.status.toString(), response.statusText),
      };
    }

    return {
      data: response.data,
      error: null,
    };
  } catch (error: unknown) {
    // The caller aborted it on purpose (React Query cancels a query on unmount, StrictMode mounts twice in dev): not a
    // failure, so nothing is logged and nothing reaches Sentry.
    if (axios.isCancel(error)) {
      return {
        data: null,
        error: new ErrorInternalAppModel(InfrastructureErrorCodesConst.REQ_IFT_003, ''),
      };
    }

    logError(error, { url: options.config.url, method: options.config.method });

    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError<ApiErrorPayload>;

      if (isMaintenanceError(axiosError)) {
        MaintenanceInfrastructure.activate(readRetryAfterSeconds(axiosError));
      }

      if (axiosError.response) {
        const { data } = axiosError.response;

        let message = Array.isArray(data?.message) ? data.message[0] : (data?.message ?? '');
        if (!message) {
          message = i18n.t(
            `${InfrastructureErrorsConst.responseErrorAxiosFound.stringTranslate}.message`,
            { ns: 'common' }
          );
        }

        const code =
          data?.errorCode ?? data?.errors?.code ?? InfrastructureErrorCodesConst.RES_IFT_002;
        const headerRequestId: unknown = axiosError.response.headers['x-request-id'];
        const requestId =
          data?.requestId ?? (typeof headerRequestId === 'string' ? headerRequestId : '');
        // A 5xx hides its details from the client, so the only handle left is the id support finds in the logs.
        const description =
          data?.errors?.description ??
          (axiosError.response.status >= 500 && requestId
            ? i18n.t('errors.infrastructure.requestReference', { ns: 'common', requestId })
            : '');

        return {
          data: null,
          error: new ErrorExternalAppModel(
            code,
            message,
            description,
            requestId,
            axiosError.response.status
          ),
        };
      } else if (axiosError.request) {
        const { data, statusText } = axiosError.request;

        let message = data?.errors?.message ?? statusText ?? '';
        if (!message) {
          message = i18n.t(
            `${InfrastructureErrorsConst.responseErrorAxiosFound.stringTranslate}.message`,
            { ns: 'common' }
          );
        }

        const code = data?.errors?.code ?? InfrastructureErrorCodesConst.REQ_IFT_002;
        const description = data?.errors?.description ?? '';

        return {
          data: null,
          error: new ErrorExternalAppModel(code, message, description),
        };
      }
    }

    return {
      data: null,
      error: createErrorInternalApp(InfrastructureErrorsConst.responseOtherFail),
    };
  }
};
