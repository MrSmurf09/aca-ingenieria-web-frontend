// Libraries
import { Table } from 'antd';

// Hooks
import { usePaginationTotal } from '@shared/lib/hooks/pagination-total.hooks';

// Styles
import '../pagination/pagination.component.scss';
import './table.component.scss';

// Types
import type { TableComponentProps } from './table.component.type';

export const TableComponent = <T,>(props: TableComponentProps<T>) => {
  const showTotal = usePaginationTotal();
  const defaultProps: TableComponentProps<T> = {
    locale: { emptyText: 'No data' },
    pagination: false,
    className: 'table',
  };
  // A paged table gets the standard total summary (bottom left, see pagination.component.scss) unless it passes
  // its own `showTotal`.
  const pagination = props.pagination
    ? {
        showTotal,
        ...props.pagination,
        className: ['pagination', props.pagination.className].filter(Boolean).join(' '),
      }
    : props.pagination;
  return <Table {...defaultProps} {...props} pagination={pagination ?? false} />;
};
