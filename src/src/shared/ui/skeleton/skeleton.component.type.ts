// `stats` is the home summary: a row of count tiles and two short lists. `table` and `cards` are the desktop and compact (≤ 1024 px) shapes of a list; `detail` is a page of titled
// blocks; `form` is a stack of labelled fields (a form page, modal or drawer).
export type SkeletonVariant = 'table' | 'cards' | 'detail' | 'form' | 'stats';

// The shape of one table column, so the placeholder looks like the real row: `text` one line, `stack` a title with a
// second line under it, `narrow` a short value (a date, a floor), `tag` a status pill, `action` the row's buttons.
export type SkeletonColumn = 'text' | 'stack' | 'narrow' | 'tag' | 'action';

export interface SkeletonComponentProps {
  variant: SkeletonVariant;
  // How many table rows, cards or form fields to draw (default 5).
  rows?: number;
  // Wait before drawing anything, so a fast request never flashes a placeholder (default 300 ms, 0 = at once).
  delayMs?: number;
  // `table`: one entry per column, in order (default: three `text` columns).
  columns?: SkeletonColumn[];
  // `cards`: draw a status pill next to the title and/or a row of action buttons, as the real card has.
  cardBadge?: boolean;
  cardActions?: boolean;
  className?: string;
}
