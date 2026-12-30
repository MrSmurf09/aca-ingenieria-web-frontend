// Libraries
import { useMutation, useQuery } from '@tanstack/react-query';

// Services
import {
  activateAccountAuthenticationService,
  getMyPermissionKeysService,
  getPermissionsAuthenticationService,
  getUserRolesAuthenticationService,
  setRolesAuthenticationService,
  validateSessionService,
  verifyMfaAuthenticationService,
} from './authentication.service';

// Types
import type { ActivateAccountDto, VerifyMfaDto } from '../types';

export const authenticationQueryKeys = {
  userRoles: ['authentication', 'user-roles'] as const,
  session: ['authentication', 'session'] as const,
  myPermissionKeys: ['authentication', 'my-permission-keys'] as const,
};

export function useUserRolesQuery() {
  return useQuery({
    queryKey: authenticationQueryKeys.userRoles,
    // The stored tree paints the menu at once; the current one replaces it (and the stored copy the route guards read)
    // every time the app is opened or reloaded. If the request fails, the stored tree stays.
    queryFn: async () => {
      try {
        const tree = await getPermissionsAuthenticationService();
        setRolesAuthenticationService(tree);
        return tree;
      } catch {
        return getUserRolesAuthenticationService();
      }
    },
    initialData: getUserRolesAuthenticationService,
    refetchOnMount: 'always',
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

// The page of the invitation link. The token and the password live only in the form: nothing goes to the query cache.
export function useActivateAccountMutation() {
  return useMutation({
    mutationFn: (body: ActivateAccountDto) => activateAccountAuthenticationService(body),
  });
}
