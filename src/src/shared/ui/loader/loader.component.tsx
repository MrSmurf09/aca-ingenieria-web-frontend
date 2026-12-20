// Libraries
import { Spin } from 'antd';

// Styles
import './loader.component.scss';

// Types
import type { LoaderComponentProps } from './loader.component.type';

export const LoaderComponent = (props: LoaderComponentProps) => {
  const defaultProps: LoaderComponentProps = {
    size: 'large',
  };
  return (
    <div className="loader">
      <Spin {...defaultProps} {...props} />
    </div>
  );
};
