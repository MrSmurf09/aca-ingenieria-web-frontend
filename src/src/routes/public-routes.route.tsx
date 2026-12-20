// Libraries
import { Navigate, Outlet } from 'react-router-dom';

// Features
import { getTokenAuthenticationService } from '@features/authentication';

const useAuth = () => {
  const token = getTokenAuthenticationService();
  if (token) {
    return true;
  }
  return false;
};

export const PublicRoutes = () => {
  const auth = useAuth();

  return auth ? <Navigate to="/home" /> : <Outlet />;
};
