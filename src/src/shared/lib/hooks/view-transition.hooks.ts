// Libraries
import { useCallback } from 'react';
import { flushSync } from 'react-dom';
import { useNavigate } from 'react-router-dom';

type ViewTransitionDocument = Document & { startViewTransition?: (update: () => void) => unknown };

// Navigates like `useNavigate`, but the screen cross-fades into the next one where the browser supports View
// Transitions, instead of cutting. With "reduce motion" on, or without support, it is a plain navigation.
export const useNavigateWithTransition = () => {
  const navigate = useNavigate();

  return useCallback(
    (to: string, options?: { replace?: boolean }) => {
      const doc = document as ViewTransitionDocument;
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (!doc.startViewTransition || reduceMotion) {
        navigate(to, options);
        return;
      }
      doc.startViewTransition(() => flushSync(() => navigate(to, options)));
    },
    [navigate]
  );
};
