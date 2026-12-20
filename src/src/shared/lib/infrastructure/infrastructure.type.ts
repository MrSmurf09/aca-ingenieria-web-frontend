import type { createErrorInternalApp } from '@shared/lib/models/aggregates/build-error-internal-app/build-error-internal-app.dao';
import type { ErrorExternalAppModel } from '@shared/lib/models/aggregates/error-external-app.model';
import type { AxiosRequestConfig } from 'axios';

export type IHttpHeaders = Record<string, string>;
export type IHttpBody = object | FormData | null;
export type HttpVerb = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';

export interface IHttpResponse<T> {
  data: T | null;
  error: ErrorExternalAppModel | ReturnType<typeof createErrorInternalApp> | null;
}

export interface IHttpVerbRequest {
  url: string;
  body?: IHttpBody;
  headers?: IHttpHeaders;
  isContainFiles?: boolean;
  signal?: AbortSignal;
}

// The backend is closed for maintenance (`retryAfterSeconds` is its Retry-After, when it could be read).
export interface MaintenanceState {
  active: boolean;
  retryAfterSeconds: number | null;
}

export interface ICallExternalApiOptions {
  config: AxiosRequestConfig;
}

export interface ICallExternalApiResponse<T> {
  data: T | null;
  error: ErrorExternalAppModel | ReturnType<typeof createErrorInternalApp> | null;
}
