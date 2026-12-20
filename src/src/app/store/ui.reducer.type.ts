export interface UIStateReducer {
  notificationAlert?: {
    message?: string;
    description?: string;
    type: 'success' | 'info' | 'warning' | 'error';
  };
}

export type SingleUiStatePayload<K extends keyof UIStateReducer> = {
  prop: K;
  value: UIStateReducer[K];
};

export type MultiUiStatePayload = Partial<UIStateReducer>;
