// Libraries
import { useDispatch } from 'react-redux';

// Store
import { setStateUiReducer } from './ui.reducer';

// Toast in the corner (the app's alert provider draws it). The title is the default one ("Perfecto" or "Error");
// the text says what happened. A new object each time, so the same message twice still shows twice.
export function useNotify() {
  const dispatch = useDispatch();
  return {
    success: (description: string) =>
      dispatch(setStateUiReducer('notificationAlert', { type: 'success', description })),
    error: (description: string) =>
      dispatch(setStateUiReducer('notificationAlert', { type: 'error', description })),
  };
}

// The message of an API error, or the fallback text when it carries none.
export const errorText = (error: unknown, fallback: string): string =>
  (error as { message?: string } | null)?.message || fallback;
