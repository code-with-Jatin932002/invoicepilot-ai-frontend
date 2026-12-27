import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { SessionInfo } from './types';

interface AuthState {
  status: 'loading' | 'signedIn' | 'signedOut' | 'unreachable';
  session: SessionInfo | null;
}

const initialState: AuthState = { status: 'loading', session: null };

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    sessionLoaded: (_state, { payload }: PayloadAction<SessionInfo>): AuthState => ({
      status: 'signedIn',
      session: payload,
    }),
    signedOut: (): AuthState => ({ status: 'signedOut', session: null }),
    serverUnreachable: (): AuthState => ({ status: 'unreachable', session: null }),
  },
});

export const { sessionLoaded, signedOut, serverUnreachable } = authSlice.actions;
export default authSlice.reducer;
