// Libraries
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

// Types
import type { MultiUiStatePayload, SingleUiStatePayload, UIStateReducer } from './ui.reducer.type';

/**
 *  @param { Object } notificationAlert - Object for building alerts.
 */

const INITIAL_STATE: UIStateReducer = {};

const uiSlice = createSlice({
  name: 'ui',
  initialState: INITIAL_STATE,
  reducers: {
    setStateUiReducer: {
      reducer: <K extends keyof UIStateReducer>(
        state: UIStateReducer,
        action: PayloadAction<SingleUiStatePayload<K>>
      ) => {
        const { prop, value } = action.payload;
        state[prop] = value;
      },
      prepare: <K extends keyof UIStateReducer>(prop: K, value: UIStateReducer[K]) => {
        return { payload: { prop, value } };
      },
    },
    setMultiStateUiReducer: (state: UIStateReducer, action: PayloadAction<MultiUiStatePayload>) => {
      Object.assign(state, action.payload);
    },
    resetStateUiReducer: () => INITIAL_STATE,
  },
});

export const { setStateUiReducer, resetStateUiReducer, setMultiStateUiReducer } = uiSlice.actions;

export const UiReducer = uiSlice.reducer;
