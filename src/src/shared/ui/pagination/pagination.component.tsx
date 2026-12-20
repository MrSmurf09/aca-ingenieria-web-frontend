// Libraries
import { Pagination } from 'antd';

// Hooks
import { usePaginationTotal } from '@shared/lib/hooks/pagination-total.hooks';

// Styles
import './pagination.component.scss';

// Types
import type { PaginationComponentProps } from './pagination.component.type';

export const PaginationComponent = (props: PaginationComponentProps) => {
  const showTotal = usePaginationTotal();
  const defaultProps: PaginationComponentProps = {
    defaultCurrent: 1,
    showTotal,
  };
  return (
    <Pagination
      {...defaultProps}
      {...props}
      className={['pagination', props.className].filter(Boolean).join(' ')}
    />
  );
};
