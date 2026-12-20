import { describe, it, expect } from 'vitest';
import {
  AuthenticationReducer,
  resetStateAuthenticationReducer,
  setMultiStateAuthenticationReducer,
  setStateAuthenticationReducer,
} from './authentication.reducer';
import type { AuthenticationStateReducer } from '../types';

const INITIAL_STATE: AuthenticationStateReducer = {
  userLogged: undefined,
  isLogged: false,
  isError: false,
  error: undefined,
  isCheckingSession: false,
  isValidSession: false,
  uidUserRecoveryPassword: '',
  recoveryToken: '',
  isDrawer: true,
};

describe('AuthenticationReducer', () => {
  it('returns the initial state', () => {
    expect(AuthenticationReducer(undefined, { type: '@@INIT' })).toEqual(INITIAL_STATE);
  });

  it('setStateAuthenticationReducer updates a single field', () => {
    const state = AuthenticationReducer(
      INITIAL_STATE,
      setStateAuthenticationReducer('isDrawer', false)
    );

    expect(state.isDrawer).toBe(false);
    expect(state.isLogged).toBe(false);
  });

  it('setMultiStateAuthenticationReducer merges several fields at once', () => {
    const state = AuthenticationReducer(
      INITIAL_STATE,
      setMultiStateAuthenticationReducer({ isLogged: true, isCheckingSession: true })
    );

    expect(state.isLogged).toBe(true);
    expect(state.isCheckingSession).toBe(true);
    expect(state.isDrawer).toBe(true);
  });

  it('resetStateAuthenticationReducer restores the initial state', () => {
    const modified = AuthenticationReducer(
      INITIAL_STATE,
      setStateAuthenticationReducer('isLogged', true)
    );

    const state = AuthenticationReducer(modified, resetStateAuthenticationReducer());

    expect(state).toEqual(INITIAL_STATE);
  });
});
