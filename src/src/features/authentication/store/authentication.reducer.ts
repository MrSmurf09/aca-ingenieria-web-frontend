// Libraries
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

// Types
import type {
  AuthenticationStateReducer,
  MultiAuthenticationStatePayload,
  SingleAuthenticationStatePayload,
} from '../types';

/**
 * @param { Object } userLogged - Information about the authenticated user.
 * @param { boolean }isLogged - Indicates whether the user is currently logged in.
 * @param { boolean } isError - Indicates whether an error occurred during the authentication process.
 * @param { Object } error - Object representing the error that occurred during login or session validation.
 * @param { boolean } isCheckingSession - Flag indicating that the app is verifying the session with the backend.
 * @param { boolean } isValidSession - Indicates whether the current session is valid according to the backend.
 * @param { string } uidUserRecoveryPassword - Temporary UID used for the password recovery flow.
 * @param { string } recoveryToken - Verification-code token for POST /authentication/recover-password (memory only).
 * @param { boolean } isDrawer - Controls whether the global Drawer is open or closed.
 */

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

const authenticationSlice = createSlice({
  name: 'authentication',
  initialState: INITIAL_STATE,
  reducers: {
    setStateAuthenticationReducer: {
      reducer: <K extends keyof AuthenticationStateReducer>(
        state: AuthenticationStateReducer,
        action: PayloadAction<SingleAuthenticationStatePayload<K>>
      ) => {
        const { prop, value } = action.payload;
        state[prop] = value;
      },
      prepare: <K extends keyof AuthenticationStateReducer>(
        prop: K,
        value: AuthenticationStateReducer[K]
      ) => {
        return { payload: { prop, value } };
      },
    },
    setMultiStateAuthenticationReducer: (
      state: AuthenticationStateReducer,
      action: PayloadAction<MultiAuthenticationStatePayload>
    ) => {
      Object.assign(state, action.payload);
    },
    resetStateAuthenticationReducer: () => INITIAL_STATE,
  },
});

export const {
  setStateAuthenticationReducer,
  resetStateAuthenticationReducer,
  setMultiStateAuthenticationReducer,
} = authenticationSlice.actions;

export const AuthenticationReducer = authenticationSlice.reducer;
