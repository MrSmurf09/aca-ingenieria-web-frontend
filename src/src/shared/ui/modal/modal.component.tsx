// Assets
import { SharedIcons } from '@assets/index';

// Libraries
import { Modal } from 'antd';

// Styles
import './modal.component.scss';

// Types
import type { ModalComponentProps } from './modal.component.type';

// One modal design for the whole app (DESIGN.md › Modals): blurred mask, divided title, scrolling body, actions in
// `footer`. A confirmation without title or footer only gets the mask and the body.
const MODAL_CLASS_NAMES = {
  mask: 'modal__mask',
  header: 'modal__header',
  title: 'modal__title',
  body: 'modal__body',
  footer: 'modal__footer',
  close: 'modal__close',
};

export const ModalComponent = (props: ModalComponentProps) => {
  const defaultProps: ModalComponentProps = {
    destroyOnHidden: true,
    closeIcon: <SharedIcons.IconError className="modal__close-icon" />,
  };

  return (
    <Modal
      {...defaultProps}
      {...props}
      // Merged, not replaced: a consumer adding a class keeps the shared design.
      classNames={{
        ...MODAL_CLASS_NAMES,
        ...(typeof props.classNames === 'object' ? props.classNames : {}),
      }}
    />
  );
};
