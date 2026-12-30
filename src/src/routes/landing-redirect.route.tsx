// Libraries
import { Navigate } from 'react-router-dom';

// Features
import { getLandingRoute, getUserRolesAuthenticationService } from '@features/authentication';

// The site root: each person goes where they belong (the panel, or for a resident their first module).
export const LandingRedirect = () => (
  <Navigate replace to={getLandingRoute(getUserRolesAuthenticationService())} />
);
