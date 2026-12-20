// Libraries
import { useEffect } from 'react';
import { notification } from 'antd';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

// Types
import type { AlertProviderProps } from './alert.provider.type';
import type { RootState } from '@/app/store/root-reducer.store';

export const AlertProvider = (props: AlertProviderProps) => {
  const { children } = props;
  const UiReducer = useSelector((state: RootState) => state.UiReducer);
  const [api, contextHolder] = notification.useNotification();
  const [t] = useTranslation('common');

  const createNotification = () => {
    if (!UiReducer.notificationAlert?.type) return;
    switch (UiReducer.notificationAlert.type) {
      case 'error':
        api.error({
          title: UiReducer?.notificationAlert?.message || t('notifications.error.title'),
          description:
            UiReducer?.notificationAlert?.description || t('notifications.error.description'),
          duration: 3,
          placement: 'topRight',
        });
        break;
      case 'success':
        api.success({
          title: UiReducer?.notificationAlert?.message || t('notifications.success.title'),
          description:
            UiReducer?.notificationAlert?.description || t('notifications.success.description'),
          duration: 3,
          placement: 'topRight',
        });
        break;
      case 'warning':
        api.warning({
          title: UiReducer?.notificationAlert?.message || t('notifications.warning.title'),
          description:
            UiReducer?.notificationAlert?.description || t('notifications.warning.description'),
          duration: 3,
          placement: 'topRight',
        });
        break;
    }
  };

  useEffect(() => {
    createNotification();
  }, [UiReducer.notificationAlert]);

  return (
    <>
      {contextHolder}
      {children}
    </>
  );
};
