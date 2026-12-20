// Libraries
import { combineReducers } from '@reduxjs/toolkit';

// Features
import { AuthenticationReducer } from '@features/authentication';

// Reducers
import { UiReducer } from './ui.reducer';

export const rootReducer = combineReducers({
  UiReducer,
  AuthenticationReducer,
});

export type RootState = ReturnType<typeof rootReducer>;
