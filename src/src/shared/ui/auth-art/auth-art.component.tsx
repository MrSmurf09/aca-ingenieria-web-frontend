// libraries
import { useTranslation } from 'react-i18next';

// Styles
import './auth-art.component.scss';

// The blocks of the drawing: [x, y, width, height]; the lit windows are drawn over the tallest one.
const BLOCKS: [number, number, number, number][] = [
  [60, 420, 150, 200],
  [240, 330, 150, 290],
  [420, 480, 140, 140],
];

// Side panel of the sign-in screens: the brand gradient with rings and three blocks. The drawing is decorative; only the
// sentence is read.
export const AuthArtComponent = () => {
  const [t] = useTranslation('authentication');

  return (
    <div className="auth-art">
      <svg
        className="auth-art__drawing"
        viewBox="0 0 640 640"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
      >
        <g className="auth-art__rings">
          <circle cx="560" cy="60" r="230" />
          <circle cx="560" cy="60" r="160" />
          <circle cx="560" cy="60" r="90" />
        </g>
        {BLOCKS.map(([x, y, width, height], index) => (
          <rect
            key={x}
            className={`auth-art__block auth-art__block--${index + 1}`}
            x={x}
            y={y}
            width={width}
            height={height}
            rx="12"
          />
        ))}
        {[0, 1, 2].map((row) =>
          [0, 1].map((column) => (
            <rect
              key={`${row}-${column}`}
              className={`auth-art__lit${(row + column) % 2 === 0 ? ' auth-art__lit--on' : ''}`}
              x={266 + column * 56}
              y={360 + row * 56}
              width="30"
              height="30"
              rx="6"
            />
          ))
        )}
      </svg>
      <p className="auth-art__text">{t('login.tagline')}</p>
    </div>
  );
};
