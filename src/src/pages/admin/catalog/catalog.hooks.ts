// Libraries
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';

// Reducers
import { setStateUiReducer } from '@app/store/ui.reducer';

// Same breakpoint as the SCSS `media-query(desktop)` and the users list: at and below it tables become cards.
export const COMPACT_MAX_WIDTH = 1024;

// Tree indentation goes through `--depth-<n>` modifier classes (catalog.page.scss), never inline styles; deeper
// levels share the last one.
export const MAX_INDENT_DEPTH = 4;
export const indentDepth = (depth: number) => Math.min(Math.max(depth, 0), MAX_INDENT_DEPTH);

// Success and error toasts; an API error carries the backend's catalog message in `description`.
export function useCatalogNotify() {
  const dispatch = useDispatch();
  const [t] = useTranslation('user-administration');

  return {
    success: () =>
      dispatch(
        setStateUiReducer('notificationAlert', {
          type: 'success',
          description: t('catalog.common.saveSuccess'),
        })
      ),
    info: (description: string) =>
      dispatch(setStateUiReducer('notificationAlert', { type: 'info', description })),
    error: (error: unknown) => {
      const apiError = error as { message?: string; description?: string } | undefined;
      dispatch(
        setStateUiReducer('notificationAlert', {
          type: 'error',
          description: apiError?.description ?? t('catalog.common.saveError'),
          ...(apiError?.message !== undefined && { message: apiError.message }),
        })
      );
    },
  };
}
