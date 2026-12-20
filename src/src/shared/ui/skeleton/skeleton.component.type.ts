// `table` and `cards` are the desktop and compact (≤ 1024 px) shapes of a list; `detail` is a page of titled
// blocks; `form` is a stack of labelled fields (a form page, modal or drawer).
export type SkeletonVariant = 'table' | 'cards' | 'detail' | 'form';

export interface SkeletonComponentProps {
  variant: SkeletonVariant;
  // How many table rows, cards or form fields to draw (default 5).
  rows?: number;
  // Wait before drawing anything, so a fast request never flashes a placeholder (default 300 ms, 0 = at once).
  delayMs?: number;
  className?: string;
}
