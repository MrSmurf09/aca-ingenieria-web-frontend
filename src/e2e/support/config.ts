// Everything the suite needs to know about the running stack. Override any value with the E2E_* variables.
const fromEnv = (name: string, fallback: string): string => process.env[name]?.trim() || fallback;

export const WEB_URL = fromEnv('E2E_WEB_URL', 'http://localhost:8080');
export const API_URL = fromEnv('E2E_API_URL', 'http://localhost:3002/api/v1');
// Mailpit (test-only mail sink in the backend's compose.local.yaml).
export const MAIL_URL = fromEnv('E2E_MAIL_URL', 'http://localhost:8025');

// The `local` seed (backend: infrastructure/database/seeds/user/user.local.data.ts) uses one password for every user.
export const PASSWORD = fromEnv('E2E_PASSWORD', 'Password2026*'); // pragma: allowlist secret

// One account per use, because login allows 5 attempts per minute per account: the shared sessions are the only ones
// that log in at the start of a run (auth.setup.ts); the others belong to the test that needs a fresh login.
export const ACCOUNTS = {
  admin: {
    email: fromEnv('E2E_ADMIN_EMAIL', 'admin.uno@example.com'),
    storage: 'e2e/.auth/admin.json',
  },
  member: {
    email: fromEnv('E2E_MEMBER_EMAIL', 'member.uno@example.com'),
    storage: 'e2e/.auth/member.json',
  },
  // Residential-complex roles (local seed): the porter works the gate, the resident lives in a seeded apartment.
  porter: {
    email: fromEnv('E2E_PORTER_EMAIL', 'porteria@example.com'),
    storage: 'e2e/.auth/porter.json',
  },
  resident: {
    email: fromEnv('E2E_RESIDENT_EMAIL', 'residente.dos@example.com'),
    storage: 'e2e/.auth/resident.json',
  },
  // Logs in and out through the form (login.e2e.ts).
  loginFlow: { email: fromEnv('E2E_LOGIN_EMAIL', 'usuario.ejemplo2@example.com') },
  // Recovers its password (recovery.e2e.ts); restored at the end.
  recovery: { email: fromEnv('E2E_RECOVERY_EMAIL', 'usuario.ejemplo3@example.com') },
  // Enrolls the second factor, logs in with it and disables it again (two-step-verification.e2e.ts). Nobody else uses
  // it: while enrolled, its login asks for a code, which would break any other test that signs in with it.
  mfa: { email: fromEnv('E2E_MFA_EMAIL', 'usuario.ejemplo4@example.com') },
} as const;
