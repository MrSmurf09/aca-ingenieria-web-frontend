// Libraries
import { Collapse } from 'antd';

// Styles
import './collapse.component.scss';

// Types
import type { CollapseComponentProps } from './collapse.component.type';

export const CollapseComponent = (props: CollapseComponentProps) => {
  const defaultProps: CollapseComponentProps = {
    bordered: false,
    className: 'collapse',
    expandIconPlacement: 'end',
  };
  return <Collapse {...defaultProps} {...props} />;
};
