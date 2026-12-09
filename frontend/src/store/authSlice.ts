import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { authApi } from './authApi';
import { usersApi } from './usersApi';
import type { User } from '@/types/api';

const ACCESS_TOKEN_STORAGE_KEY = 'job_portal_access_token';

function loadStoredAccessToken(): string | null {
  try {
    return localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function saveStoredAccessToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
}

const initialState: AuthState = {
  user: null,
  accessToken: loadStoredAccessToken(),
  isAuthenticated: false,
  isInitialized: false,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser(state, action: PayloadAction<User>) {
      state.user = action.payload;
      state.isAuthenticated = true;
      state.isInitialized = true;
    },
    setAccessToken(state, action: PayloadAction<string | null>) {
      state.accessToken = action.payload;
      saveStoredAccessToken(action.payload);
    },
    clearAuth(state) {
      state.user = null;
      state.accessToken = null;
      state.isAuthenticated = false;
      state.isInitialized = true;
      saveStoredAccessToken(null);
    },
    setInitialized(state, action: PayloadAction<boolean>) {
      state.isInitialized = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addMatcher(authApi.endpoints.signup.matchFulfilled, (state, action) => {
        state.user = action.payload.data.user;
        if (action.payload.data.accessToken) {
          state.accessToken = action.payload.data.accessToken;
          saveStoredAccessToken(action.payload.data.accessToken);
        }
        state.isAuthenticated = true;
        state.isInitialized = true;
      })
      .addMatcher(authApi.endpoints.login.matchFulfilled, (state, action) => {
        state.user = action.payload.data.user;
        if (action.payload.data.accessToken) {
          state.accessToken = action.payload.data.accessToken;
          saveStoredAccessToken(action.payload.data.accessToken);
        }
        state.isAuthenticated = true;
        state.isInitialized = true;
      })
      .addMatcher(authApi.endpoints.refresh.matchFulfilled, (state, action) => {
        state.user = action.payload.data.user;
        if (action.payload.data.accessToken) {
          state.accessToken = action.payload.data.accessToken;
          saveStoredAccessToken(action.payload.data.accessToken);
        }
        state.isAuthenticated = true;
        state.isInitialized = true;
      })
      .addMatcher(authApi.endpoints.getMe.matchFulfilled, (state, action) => {
        state.user = action.payload.data.user;
        state.isAuthenticated = true;
        state.isInitialized = true;
      })
      .addMatcher(authApi.endpoints.getMe.matchRejected, (state) => {
        state.user = null;
        state.accessToken = null;
        state.isAuthenticated = false;
        state.isInitialized = true;
        saveStoredAccessToken(null);
      })
      .addMatcher(authApi.endpoints.logout.matchFulfilled, (state) => {
        state.user = null;
        state.accessToken = null;
        state.isAuthenticated = false;
        state.isInitialized = true;
        saveStoredAccessToken(null);
      })
      .addMatcher(usersApi.endpoints.updateMe.matchFulfilled, (state, action) => {
        state.user = action.payload.data.user;
      });
  },
});

export const { setUser, setAccessToken, clearAuth, setInitialized } =
  authSlice.actions;
export default authSlice.reducer;
