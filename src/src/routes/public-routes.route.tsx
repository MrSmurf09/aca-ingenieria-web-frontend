// Libraries
import { Navigate, Outlet } from 'react-router-dom';

// Features
import {
  getLandingRoute,
  getTokenAuthenticationService,
  getUserRolesAuthenticationService,
} from '@features/authentication';

const useAuth = () => {
  const token = getTokenAuthenticationService();
  if (token) {
    return true;
  }
  return false;
};

export const PublicRoutes = () => {
  const auth = useAuth();

  return auth ? <Navigate to={getLandingRoute(getUserRolesAuthenticationService())} /> : <Outlet />;
};
