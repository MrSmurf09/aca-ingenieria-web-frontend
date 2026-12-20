import type { ReactNode } from 'react';

export interface EmptyStateComponentProps {
  // The message shown under the icon.
  description: ReactNode;
  // Replaces the default inbox icon.
  icon?: ReactNode;
  className?: string;
}
