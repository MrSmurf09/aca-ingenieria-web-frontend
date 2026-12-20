// Libraries
import { FiInbox } from 'react-icons/fi';

// Styles
import './empty-state.component.scss';

// Types
import type { EmptyStateComponentProps } from './empty-state.component.type';

export const EmptyStateComponent = (props: EmptyStateComponentProps) => {
  const defaultProps: Partial<EmptyStateComponentProps> = {
    icon: <FiInbox />,
    className: 'empty-state',
  };
  const { icon, description, className } = { ...defaultProps, ...props };

  return (
    <div className={className} role="status">
      <span className="empty-state__icon" aria-hidden="true">
        {icon}
      </span>
      <p className="empty-state__description">{description}</p>
    </div>
  );
};
