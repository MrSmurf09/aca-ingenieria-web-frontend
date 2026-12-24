// Libraries
import { request } from '@playwright/test';
import type { APIRequestContext, APIResponse } from '@playwright/test';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

// Config
import { ACCOUNTS, API_URL, PASSWORD } from './config';

export type Role = 'admin' | 'porter' | 'resident';

const TOKENS_FILE = 'e2e/.auth/tokens.json';
// The API token lives 15 minutes; a longer run asks for a new one instead of failing with 401.
const MAX_AGE_MS = 10 * 60 * 1000;

interface TokenStore {
  savedAt: number;
  tokens: Record<Role, string>;
}

async function loginToken(email: string): Promise<string> {
  const api = await request.newContext({ baseURL: `${API_URL}/` });
  const response = await api.post('authentication/login', {
    data: { email },
    headers: { 'credential-auth': Buffer.from(PASSWORD).toString('base64') },
  });
  const body = (await response.json()) as { token?: string };
  await api.dispose();
  if (!body.token) throw new Error(`API login failed for ${email} (${response.status()})`);
  return body.token;
}

// One login per role per run (login is limited to 5 per minute per account): auth.setup.ts calls this once.
export async function saveApiTokens(): Promise<void> {
  const tokens = {} as Record<Role, string>;
  for (const role of ['admin', 'porter', 'resident'] as const) {
    tokens[role] = await loginToken(ACCOUNTS[role].email);
  }
  const store: TokenStore = { savedAt: Date.now(), tokens };
  writeFileSync(TOKENS_FILE, JSON.stringify(store));
}

async function tokenFor(role: Role): Promise<string> {
  if (!existsSync(TOKENS_FILE)) await saveApiTokens();
  let store = JSON.parse(readFileSync(TOKENS_FILE, 'utf8')) as TokenStore;
  if (Date.now() - store.savedAt > MAX_AGE_MS) {
    await saveApiTokens();
    store = JSON.parse(readFileSync(TOKENS_FILE, 'utf8')) as TokenStore;
  }
  return store.tokens[role];
}

// An API client signed in as `role`, used to prepare and clean data around the flow that the test drives by hand.
export async function apiAs(role: Role): Promise<APIRequestContext> {
  return request.newContext({
    baseURL: `${API_URL}/`,
    extraHTTPHeaders: { Authorization: `Bearer ${await tokenFor(role)}` },
  });
}

export async function jsonOf<T>(response: APIResponse): Promise<T> {
  if (!response.ok()) {
    throw new Error(`${response.url()} answered ${response.status()}: ${await response.text()}`);
  }
  return (await response.json()) as T;
}

// Today and a later day in Bogota, the clock the API uses (`daysFromToday(1)` is tomorrow).
export function daysFromToday(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toLocaleDateString('en-CA', {
    timeZone: 'America/Bogota',
  });
}

// A short number that makes the data of one run unique.
export const runId = (): string => String(Date.now()).slice(-6);
