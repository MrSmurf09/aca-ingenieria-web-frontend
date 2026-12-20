import { useEffect } from 'react';

// Libraries
import { useLocation } from 'react-router-dom';

// Analytics
import { page } from './analytics';

const NUMERIC = /^\d+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Ids identify people: numeric and UUID segments become `:id`. Query string and hash are never read.
export const sanitizePath = (pathname: string): string => {
  const path = pathname.split(/[?#]/)[0] ?? '';
  return path
    .split('/')
    .map((segment) => (NUMERIC.test(segment) || UUID.test(segment) ? ':id' : segment))
    .join('/');
};

// Call it once inside the router.
export const usePageTracking = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    page(sanitizePath(pathname));
  }, [pathname]);
};
