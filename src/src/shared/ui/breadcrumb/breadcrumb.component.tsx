// Libraries
import { Breadcrumb } from 'antd';

// Style
import './breadcrumb.component.scss';

// Types
import type { BreadcrumbComponentProps } from './breadcrumb.component.type';

export const BreadcrumbComponent = (props: BreadcrumbComponentProps) => {
  const defaultProps: BreadcrumbComponentProps = {
    className: 'breadcrumb',
    separator: '>',
    ...(props.width !== undefined && { width: props.width }),
    ...(props.height !== undefined && { height: props.height }),
  };

  // The base class stays when a page adds its own, otherwise `.breadcrumb` would never match.
  const className = [defaultProps.className, props.className].filter(Boolean).join(' ');

  return <Breadcrumb {...defaultProps} {...props} className={className} />;
};
