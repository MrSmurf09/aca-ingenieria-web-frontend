import type { ReactNode } from 'react';
import type { ThemeUserId } from '@shared/lib/hooks/theme.hooks';

export interface ThemeProviderProps {
  children: ReactNode;
  // The signed-in account; without it (before login) the preference is the anonymous one.
  userId?: ThemeUserId;
}
