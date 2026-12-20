// Assets
import { SharedIcons } from '@assets/index';

// Libraries
import { Drawer } from 'antd';

// Styles
import './drawer.component.scss';

// Types
import type { DrawerComponentProps } from './drawer.component.type';

// One drawer design for the whole app (DESIGN.md › Drawers): padded section, divided header, actions in `footer`.
const DRAWER_CLASS_NAMES = {
  mask: 'drawer__mask',
  section: 'drawer__section',
  header: 'drawer__header',
  body: 'drawer__body',
  footer: 'drawer__footer',
};

export const DrawerComponent = (props: DrawerComponentProps) => {
  const defaultProps: DrawerComponentProps = {
    size: 'large',
    open: false,
    placement: 'right',
    closeIcon: <SharedIcons.IconError className="drawer__close-icon" />,
  };

  return (
    <Drawer
      {...defaultProps}
      {...props}
      // Merged, not replaced: a consumer adding a class keeps the shared design.
      classNames={{
        ...DRAWER_CLASS_NAMES,
        ...(typeof props.classNames === 'object' ? props.classNames : {}),
      }}
    >
      {props.children}
    </Drawer>
  );
};
