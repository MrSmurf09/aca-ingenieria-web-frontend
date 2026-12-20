// Libraries
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

// Styles
import './skeleton.component.scss';

// Types
import type { SkeletonComponentProps } from './skeleton.component.type';

const DEFAULT_ROWS = 5;
const DEFAULT_DELAY_MS = 300;
const TABLE_COLUMNS = 3;
const DETAIL_BLOCKS = 3;

const range = (count: number) => Array.from({ length: count }, (_, index) => index);

const Bar = ({ modifier }: { modifier?: string }) => (
  <span className={`skeleton__bar${modifier ? ` skeleton__bar--${modifier}` : ''}`} />
);

const TableShapes = ({ rows }: { rows: number }) => (
  <div className="skeleton__table">
    <div className="skeleton__row skeleton__row--head">
      {range(TABLE_COLUMNS).map((column) => (
        <span key={column} className="skeleton__cell">
          <Bar modifier="label" />
        </span>
      ))}
    </div>
    {range(rows).map((row) => (
      <div key={row} className="skeleton__row">
        {range(TABLE_COLUMNS).map((column) => (
          <Bar key={column} modifier="cell" />
        ))}
      </div>
    ))}
  </div>
);

const CardShapes = ({ rows }: { rows: number }) =>
  range(rows).map((row) => (
    <div key={row} className="skeleton__card">
      <Bar modifier="medium" />
      <Bar />
      <Bar modifier="short" />
    </div>
  ));

const DetailShapes = () =>
  range(DETAIL_BLOCKS).map((block) => (
    <div key={block} className="skeleton__block">
      <Bar modifier="title" />
      <Bar />
      <Bar />
      <Bar modifier="medium" />
    </div>
  ));

const FormShapes = ({ rows }: { rows: number }) =>
  range(rows).map((row) => (
    <div key={row} className="skeleton__field">
      <Bar modifier="short" />
      <Bar modifier="input" />
    </div>
  ));

// Placeholder with the shape of the content that is loading, so the page does not jump when the data arrives.
// Spinner (`LoaderComponent`) is only for short actions or when the layout is unknown (see DESIGN.md "Loading").
export const SkeletonComponent = (props: SkeletonComponentProps) => {
  const defaultProps = { rows: DEFAULT_ROWS, delayMs: DEFAULT_DELAY_MS };
  const { variant, rows, delayMs, className } = { ...defaultProps, ...props };
  const [t] = useTranslation('common');
  const [isVisible, setIsVisible] = useState(delayMs <= 0);

  useEffect(() => {
    if (delayMs <= 0) return undefined;
    const timer = setTimeout(() => setIsVisible(true), delayMs);
    return () => clearTimeout(timer);
  }, [delayMs]);

  if (!isVisible) return null;

  return (
    <div
      className={`skeleton skeleton--${variant}${className ? ` ${className}` : ''}`}
      aria-busy="true"
    >
      <span className="skeleton__status" role="status">
        {t('skeleton.loading')}
      </span>
      <div className="skeleton__shapes" aria-hidden="true">
        {variant === 'table' && <TableShapes rows={rows} />}
        {variant === 'cards' && <CardShapes rows={rows} />}
        {variant === 'detail' && <DetailShapes />}
        {variant === 'form' && <FormShapes rows={rows} />}
      </div>
    </div>
  );
};
