import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { api } from '../lib/api';
import { clearSession } from '../lib/session';

export const restoreSession = createAsyncThunk('auth/restoreSession', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/accounts/auth/user/');
    return data || null;
  } catch (error) {
    return rejectWithValue(error.message || 'Session check failed.');
  }
});

export const signIn = createAsyncThunk('auth/signIn', async ({ email, password }, { rejectWithValue }) => {
  try {
    await api.post('/accounts/auth/login/', { email, password });
    const { data } = await api.get('/accounts/auth/user/');
    if (!data) throw new Error('Sign-in did not return a session.');
    return data;
  } catch (error) {
    return rejectWithValue(error.message || 'Unable to sign in.');
  }
});

export const signOut = createAsyncThunk('auth/signOut', async () => {
  try {
    await api.post('/accounts/auth/logout/');
  } catch {
    // A failed network call must not keep the local session alive.
  }
  await clearSession();
});

const initialState = {
  user: null,
  initialized: false,
  status: 'idle',
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(restoreSession.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(restoreSession.fulfilled, (state, action) => {
        state.user = action.payload;
        state.initialized = true;
        state.status = 'idle';
      })
      .addCase(restoreSession.rejected, (state) => {
        state.user = null;
        state.initialized = true;
        state.status = 'idle';
      })
      .addCase(signIn.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(signIn.fulfilled, (state, action) => {
        state.user = action.payload;
        state.status = 'idle';
      })
      .addCase(signIn.rejected, (state, action) => {
        state.status = 'idle';
        state.error = action.payload || 'Unable to sign in.';
      })
      .addCase(signOut.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(signOut.fulfilled, (state) => {
        state.user = null;
        state.status = 'idle';
        state.error = null;
      })
      .addCase(signOut.rejected, (state) => {
        state.user = null;
        state.status = 'idle';
      });
  },
});

export const { clearError } = authSlice.actions;
export const selectUser = (state) => state.auth.user;
export const selectIsAuthenticated = (state) => Boolean(state.auth.user);
export const selectAuthStatus = (state) => state.auth.status;
export default authSlice.reducer;
