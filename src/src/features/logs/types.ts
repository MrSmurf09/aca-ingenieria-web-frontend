export const LOG_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;
export type LogMethod = (typeof LOG_METHODS)[number];

export const LOG_RESULTS = ['success', 'failure'] as const;
export type LogResult = (typeof LOG_RESULTS)[number];

export const ERROR_LEVELS = ['error', 'warn'] as const;
export type ErrorLevel = (typeof ERROR_LEVELS)[number];

export interface LogItemDto {
  id: number;
  createdAt: string;
  module: string | null;
  action: string;
  method: string;
  url: string | null;
  status: LogResult;
  statusCode: number | null;
  userId: number | null;
  userName: string | null;
  actor: string | null;
  durationMs: number | null;
  requestId: string | null;
}

export interface LogErrorItemDto {
  id: number;
  createdAt: string;
  level: ErrorLevel;
  message: string;
  errorCode: string | null;
  context: string | null;
  method: string | null;
  url: string | null;
  statusCode: number | null;
  userId: number | null;
  requestId: string | null;
}

// `params`, `query` and `body` come already redacted by the API.
export interface LogDetailDto extends LogItemDto {
  description: string | null;
  params: unknown;
  query: unknown;
  body: unknown;
  relatedErrors: LogErrorItemDto[];
}

export interface LogErrorDetailDto extends LogErrorItemDto {
  stack: string | null;
  request: unknown;
  additionalInfo: unknown;
  relatedActivity: LogItemDto[];
}

export interface LogPageDto<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

// Days are sent as YYYY-MM-DD (Bogota time); an empty value means the filter is off.
export interface LogListQuery {
  page: number;
  limit: number;
  search: string;
  from: string | undefined;
  to: string | undefined;
}

export interface ActivityListQuery extends LogListQuery {
  module: string | undefined;
  result: LogResult | undefined;
  method: LogMethod | undefined;
}

export interface ErrorListQuery extends LogListQuery {
  level: ErrorLevel | undefined;
  errorCode: string | undefined;
}

// Which entry the detail drawer shows.
export type OpenedLog = { kind: 'activity' | 'error'; id: number };
