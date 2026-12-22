// Libraries
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

// Styles
import './skeleton.component.scss';

// Types
import type { SkeletonColumn, SkeletonComponentProps } from './skeleton.component.type';

const DEFAULT_ROWS = 5;
const DEFAULT_DELAY_MS = 300;
const DEFAULT_COLUMNS: SkeletonColumn[] = ['text', 'text', 'text'];
const DETAIL_BLOCKS = 3;

const range = (count: number) => Array.from({ length: count }, (_, index) => index);

const Bar = ({ modifier }: { modifier?: string }) => (
  <span className={`skeleton__bar${modifier ? ` skeleton__bar--${modifier}` : ''}`} />
);

const CellShape = ({ shape }: { shape: SkeletonColumn }) => {
  if (shape === 'stack') {
    return (
      <>
        <Bar modifier="medium" />
        <Bar modifier="short" />
      </>
    );
  }
  if (shape === 'tag') return <Bar modifier="pill" />;
  if (shape === 'action') {
    return (
      <>
        <Bar modifier="button" />
        <Bar modifier="button" />
      </>
    );
  }
  return <Bar />;
};

const TableShapes = ({ rows, columns }: { rows: number; columns: SkeletonColumn[] }) => (
  <div className="skeleton__table">
    <div className="skeleton__row skeleton__row--head">
      {columns.map((shape, column) => (
        <span key={column} className={`skeleton__col skeleton__col--${shape}`}>
          {shape !== 'action' && <Bar modifier="label" />}
        </span>
      ))}
    </div>
    {range(rows).map((row) => (
      <div key={row} className="skeleton__row">
        {columns.map((shape, column) => (
          <span key={column} className={`skeleton__col skeleton__col--${shape}`}>
            <CellShape shape={shape} />
          </span>
        ))}
      </div>
    ))}
  </div>
);

const CardShapes = ({
  rows,
  badge,
  actions,
}: {
  rows: number;
  badge?: boolean | undefined;
  actions?: boolean | undefined;
}) =>
  range(rows).map((row) => (
    <div key={row} className="skeleton__card">
      <div className="skeleton__card-head">
        <Bar modifier="medium" />
        {badge && <Bar modifier="pill" />}
      </div>
      <Bar />
      <Bar modifier="short" />
      {actions && (
        <div className="skeleton__card-actions">
          <Bar modifier="button" />
          <Bar modifier="button" />
        </div>
      )}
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

const STAT_TILES = 4;
const STAT_LISTS = 2;
const LIST_ROWS = 4;

const StatsShapes = () => (
  <>
    <div className="skeleton__tiles">
      {range(STAT_TILES).map((tile) => (
        <div key={tile} className="skeleton__tile">
          <Bar modifier="icon" />
          <div className="skeleton__tile-text">
            <Bar modifier="title" />
            <Bar modifier="medium" />
          </div>
        </div>
      ))}
    </div>
    <div className="skeleton__lists">
      {range(STAT_LISTS).map((list) => (
        <div key={list} className="skeleton__block">
          <Bar modifier="title" />
          {range(LIST_ROWS).map((row) => (
            <Bar key={row} modifier="line" />
          ))}
        </div>
      ))}
    </div>
  </>
);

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
  const { variant, rows, delayMs, className, columns, cardBadge, cardActions } = {
    ...defaultProps,
    ...props,
  };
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
        {variant === 'table' && <TableShapes rows={rows} columns={columns ?? DEFAULT_COLUMNS} />}
        {variant === 'cards' && <CardShapes rows={rows} badge={cardBadge} actions={cardActions} />}
        {variant === 'detail' && <DetailShapes />}
        {variant === 'form' && <FormShapes rows={rows} />}
        {variant === 'stats' && <StatsShapes />}
      </div>
    </div>
  );
};
