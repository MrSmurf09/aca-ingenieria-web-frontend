// Libraries
import { Link } from 'react-router-dom';

// Styles
import './stat-tile.component.scss';

// Types
import type { ReactNode } from 'react';

interface StatTileComponentProps {
  to: string;
  label: string;
  value: number;
  icon: ReactNode;
  // Draws the tile as something that needs attention (a number above zero that someone has to act on).
  highlight?: boolean;
}

// A count that takes you to its module.
export const StatTileComponent = ({
  to,
  label,
  value,
  icon,
  highlight,
}: StatTileComponentProps) => (
  <Link className={`stat-tile${highlight ? ' stat-tile--attention' : ''}`} to={to}>
    <span className="stat-tile__icon" aria-hidden="true">
      {icon}
    </span>
    <span className="stat-tile__body">
      <span className="stat-tile__value">{value}</span>
      <span className="stat-tile__label">{label}</span>
    </span>
  </Link>
);
