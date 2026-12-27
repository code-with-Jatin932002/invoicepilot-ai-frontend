import { createSlice, nanoid, type PayloadAction } from '@reduxjs/toolkit';

export interface Toast {
  id: string;
  message: string;
  tone: 'success' | 'error';
}

const toastSlice = createSlice({
  name: 'toasts',
  initialState: [] as Toast[],
  reducers: {
    toastAdded: {
      reducer: (state, { payload }: PayloadAction<Toast>) => [...state.slice(-2), payload],
      prepare: (message: string, tone: Toast['tone'] = 'success') => ({ payload: { id: nanoid(), message, tone } }),
    },
    toastDismissed: (state, { payload }: PayloadAction<string>) => state.filter((t) => t.id !== payload),
  },
});

export const { toastAdded, toastDismissed } = toastSlice.actions;
export default toastSlice.reducer;
