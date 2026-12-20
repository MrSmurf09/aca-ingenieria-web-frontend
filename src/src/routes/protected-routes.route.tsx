// Components
import { LoaderComponent } from '@shared/ui/loader/loader.component';

// Libraries
import { Navigate, Outlet } from 'react-router-dom';

// Features
import {
  clearKeysAuthenticationService,
  getTokenAuthenticationService,
  getUserRolesAuthenticationService,
  isMaintenanceSessionError,
  isContainedAnyRolesRequired,
  useValidateSessionQuery,
} from '@features/authentication';
import type { PermissionModule } from '@features/authentication';

const authProcess = () => {
  const token = getTokenAuthenticationService();
  const role = getUserRolesAuthenticationService();
  const resPermission: PermissionModule[] = JSON.parse(JSON.stringify(role));

  if (token) {
    return {
      isAuth: true,
      role: resPermission,
    };
  } else {
    return {
      isAuth: false,
      role: '' as const,
    };
  }
};

export const ProtectedRoutes = (props: { roleRequired?: string | string[] }) => {
  const { isAuth, role } = authProcess();
  // `enabled` only when a token is present at all — no point validating a session that doesn't exist,
  // and it would otherwise fire on every public route mount before the user ever logs in.
  const { isPending, isError, error } = useValidateSessionQuery(isAuth);

  if (!isAuth) return <Navigate to="/login" />;

  if (isPending) return <LoaderComponent />;

  // Any failed check ends the session (invalid token, backend down); only the maintenance 503 keeps it, the
  // maintenance screen takes over.
  if (isError && !isMaintenanceSessionError(error)) {
    clearKeysAuthenticationService();
    return <Navigate to="/login" />;
  }

  if (props.roleRequired) {
    const isValidRole = isContainedAnyRolesRequired(props.roleRequired, role);
    return isValidRole ? <Outlet /> : <Navigate replace to="/denied" />;
  }

  return <Outlet />;
};
