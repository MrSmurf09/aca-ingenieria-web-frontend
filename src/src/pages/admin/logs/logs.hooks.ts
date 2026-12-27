// Libraries
import { useSearchParams } from 'react-router-dom';

// Utils
import { TAB_PARAM } from './logs.util';

// Clears the page, the search and every filter in ONE write (several writes in a row would each start from the old
// state and undo one another), keeping only the tab that is open.
export const useClearListParams = () => {
  const [, setSearchParams] = useSearchParams();
  return () =>
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams();
        const tab = previous.get(TAB_PARAM);
        if (tab) next.set(TAB_PARAM, tab);
        return next;
      },
      { replace: true }
    );
};
