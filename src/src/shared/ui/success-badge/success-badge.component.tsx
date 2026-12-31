// Styles
import './success-badge.component.scss';

// Types
import type { SuccessBadgeComponentProps } from './success-badge.component.type';

// A ring and a check that draw themselves, with a soft halo: the mark of a step that went well.
export const SuccessBadgeComponent = ({
  size = 'default',
  className = '',
}: SuccessBadgeComponentProps) => (
  <svg
    className={`success-badge success-badge--${size} ${className}`.trim()}
    viewBox="0 0 96 96"
    aria-hidden="true"
    focusable="false"
  >
    <circle className="success-badge__halo" cx="48" cy="48" r="44" />
    <circle className="success-badge__ring" cx="48" cy="48" r="38" />
    <path className="success-badge__check" d="M30 49l13 13 24-27" />
  </svg>
);
