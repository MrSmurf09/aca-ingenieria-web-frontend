import { useEffect } from 'react';
import { useImmer } from 'use-immer';

export const useDimensions = () => {
  const [windowSize, setWindowSize] = useImmer({
    widthSize: window.innerWidth,
    heightSize: window.innerHeight,
  });

  useEffect(() => {
    const handleResize = () => {
      setWindowSize((draft) => {
        draft.widthSize = window.innerWidth;
        draft.heightSize = window.innerHeight;
      });
    };

    window.addEventListener('resize', handleResize);

    return () => window.removeEventListener('resize', handleResize);
  }, [setWindowSize]);

  return windowSize;
};
