import { describe, it, expect } from 'vitest';
import {
  UiReducer,
  resetStateUiReducer,
  setMultiStateUiReducer,
  setStateUiReducer,
} from './ui.reducer';
import type { UIStateReducer } from './ui.reducer.type';

const INITIAL_STATE: UIStateReducer = {};

describe('UiReducer', () => {
  it('returns the initial state', () => {
    expect(UiReducer(undefined, { type: '@@INIT' })).toEqual(INITIAL_STATE);
  });

  it('setStateUiReducer sets the notificationAlert field', () => {
    const alert: UIStateReducer['notificationAlert'] = {
      type: 'error',
      message: 'Something failed',
      description: 'Try again',
    };

    const state = UiReducer(INITIAL_STATE, setStateUiReducer('notificationAlert', alert));

    expect(state.notificationAlert).toEqual(alert);
  });

  it('setMultiStateUiReducer merges fields at once', () => {
    const state = UiReducer(
      INITIAL_STATE,
      setMultiStateUiReducer({ notificationAlert: { type: 'success' } })
    );

    expect(state.notificationAlert).toEqual({ type: 'success' });
  });

  it('resetStateUiReducer clears the notificationAlert back to the initial state', () => {
    const modified = UiReducer(
      INITIAL_STATE,
      setStateUiReducer('notificationAlert', { type: 'warning' })
    );

    const state = UiReducer(modified, resetStateUiReducer());

    expect(state).toEqual(INITIAL_STATE);
  });
});
