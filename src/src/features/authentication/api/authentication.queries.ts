// Libraries
import { useMutation, useQuery } from '@tanstack/react-query';

// Services
import {
  getMyPermissionKeysService,
  getUserRolesAuthenticationService,
  validateSessionService,
  verifyMfaAuthenticationService,
} from './authentication.service';

// Types
import type { VerifyMfaDto } from '../types';

export const authenticationQueryKeys = {
  userRoles: ['authentication', 'user-roles'] as const,
  session: ['authentication', 'session'] as const,
  myPermissionKeys: ['authentication', 'my-permission-keys'] as const,
};

export function useUserRolesQuery() {
  return useQuery({
    queryKey: authenticationQueryKeys.userRoles,
    queryFn: async () => getUserRolesAuthenticationService(),
  });
}

// Fetched fresh (not from the login snapshot) so a permission change shows up without signing in again.
export function useMyPermissionKeysQuery() {
  return useQuery({
    queryKey: authenticationQueryKeys.myPermissionKeys,
    queryFn: async () => new Set(await getMyPermissionKeysService()),
  });
}

// `enabled` gates on the caller having a token at all (ProtectedRoutes passes it); `retry: false` so
// an expired/invalid token fails fast into the redirect-to-login branch instead of retrying a 401.
export function useValidateSessionQuery(enabled: boolean) {
  return useQuery({
    queryKey: authenticationQueryKeys.session,
    queryFn: async () => validateSessionService(),
    enabled,
    retry: false,
    staleTime: 0,
  });
}

// `gcTime: 0` so the answer (a token pair) is not kept in the mutation cache once the component is done with it.
export function useVerifyMfaMutation() {
  return useMutation({
    mutationFn: ({ body, persistSession }: { body: VerifyMfaDto; persistSession: boolean }) =>
      verifyMfaAuthenticationService(body, { persistSession }),
    gcTime: 0,
  });
}
