import type { HTMLAttributes } from 'react';

// Semantic color pairs, all from the base palette (user-roles-permissions spec, Flow 21).
export type TagVariant = 'default' | 'primary' | 'info' | 'success' | 'warning' | 'danger';

export interface TagComponentProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: TagVariant;
}
