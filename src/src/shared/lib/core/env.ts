// Libraries
import * as Yup from 'yup';

export interface Env {
  apiUrl: string;
  api: string;
  sentryDsn: string | undefined;
  // 0 disables tracing (no integration is registered).
  sentryTracesSampleRate: number;
  mode: string;
  isDev: boolean;
}

// Thrown with one entry per problem. Entries name the variable and never its value.
export class EnvError extends Error {
  readonly problems: string[];

  constructor(problems: string[]) {
    super(`Invalid environment: ${problems.join('; ')}`);
    this.name = 'EnvError';
    this.problems = problems;
  }
}

const DEFAULT_API_PATH = '/api/v1';
const PRODUCTION_TRACES_SAMPLE_RATE = 0.1;

// Not Yup's url(): its pattern wants a dotted host, so it rejects http://localhost:3002 and http://api:3002.
const isHttpUrl = (value: string | undefined): boolean => {
  if (value === undefined) return true;
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

const schema = Yup.object({
  VITE_API_URL: Yup.string()
    .test('http-url', 'VITE_API_URL must be an absolute http(s) URL', isHttpUrl)
    .required('VITE_API_URL is required'),
  VITE_API: Yup.string().default(DEFAULT_API_PATH),
  VITE_SENTRY_DSN: Yup.string().test(
    'http-url',
    'VITE_SENTRY_DSN must be an absolute http(s) URL',
    isHttpUrl
  ),
  VITE_SENTRY_TRACES_SAMPLE_RATE: Yup.number()
    .typeError('VITE_SENTRY_TRACES_SAMPLE_RATE must be a number between 0 and 1')
    .min(0, 'VITE_SENTRY_TRACES_SAMPLE_RATE must be between 0 and 1')
    .max(1, 'VITE_SENTRY_TRACES_SAMPLE_RATE must be between 0 and 1'),
});

// An empty variable (`VITE_SENTRY_DSN=` in .env) counts as absent.
const read = (source: Record<string, unknown>, key: string): string | undefined => {
  const value = source[key];
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;
};

// Pure on purpose: the tests feed it a plain object. Throws EnvError listing every problem, not only the first.
export function parseEnv(source: Record<string, unknown>): Env {
  let values: Yup.InferType<typeof schema>;
  try {
    values = schema.validateSync(
      {
        VITE_API_URL: read(source, 'VITE_API_URL'),
        VITE_API: read(source, 'VITE_API'),
        VITE_SENTRY_DSN: read(source, 'VITE_SENTRY_DSN'),
        VITE_SENTRY_TRACES_SAMPLE_RATE: read(source, 'VITE_SENTRY_TRACES_SAMPLE_RATE'),
      },
      { abortEarly: false }
    );
  } catch (error) {
    if (error instanceof Yup.ValidationError) throw new EnvError(error.errors);
    throw error;
  }

  const mode = read(source, 'MODE') ?? 'production';
  return {
    apiUrl: values.VITE_API_URL,
    api: values.VITE_API,
    sentryDsn: values.VITE_SENTRY_DSN,
    sentryTracesSampleRate:
      values.VITE_SENTRY_TRACES_SAMPLE_RATE ??
      (mode === 'production' ? PRODUCTION_TRACES_SAMPLE_RATE : 0),
    mode,
    isDev: source['DEV'] === true,
  };
}

const EMPTY_ENV: Env = {
  apiUrl: '',
  api: DEFAULT_API_PATH,
  sentryDsn: undefined,
  sentryTracesSampleRate: 0,
  mode: 'production',
  isDev: false,
};

function load(): { env: Env; problems: string[] } {
  try {
    // The only place that reads import.meta.env (ESLint enforces it): the rest of the app imports `env`.
    return { env: parseEnv(import.meta.env as unknown as Record<string, unknown>), problems: [] };
  } catch (error) {
    if (error instanceof EnvError) return { env: EMPTY_ENV, problems: error.problems };
    throw error;
  }
}

// `problems` is empty when the build is configured; main.tsx shows the error screen instead of the app otherwise.
export const { env, problems: envProblems } = load();
