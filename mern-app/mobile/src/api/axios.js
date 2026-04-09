import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

// ─── Config ───────────────────────────────────────────────────────────────────
// Change this to your backend URL:
// - Android emulator: http://10.0.2.2:5000/api
// - iOS simulator:    http://localhost:5000/api
// - Physical device:  http://YOUR_LAN_IP:5000/api
// - Production:       https://api.yourapp.com/api
const BASE_URL = process.env.API_BASE_URL || 'http://192.168.29.53:5000/api';

const ACCESS_TOKEN_KEY  = 'access_token';
const REFRESH_TOKEN_KEY = 'refresh_token';

// ─── Token storage (encrypted on device) ─────────────────────────────────────
export const tokenStorage = {
  getAccess:    () => SecureStore.getItemAsync(ACCESS_TOKEN_KEY),
  setAccess:    (t) => SecureStore.setItemAsync(ACCESS_TOKEN_KEY, t),
  clearAccess:  () => SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),

  getRefresh:   () => SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
  setRefresh:   (t) => SecureStore.setItemAsync(REFRESH_TOKEN_KEY, t),
  clearRefresh: () => SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),

  clearAll: async () => {
    await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
  },
};

// ─── Axios instance ───────────────────────────────────────────────────────────
const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// ─── Request: attach access token ────────────────────────────────────────────
api.interceptors.request.use(async (config) => {
  const token = await tokenStorage.getAccess();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─── Response: silent refresh on 401 ─────────────────────────────────────────
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach(({ resolve, reject }) =>
    error ? reject(error) : resolve(token)
  );
  failedQueue = [];
};

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const is401 = error.response?.status === 401;
    const isNotRetry = !original._retry;
    const isNotRefreshRoute = !original.url?.includes('/auth/refresh');
    const isNotLoginRoute   = !original.url?.includes('/auth/login');

    if (is401 && isNotRetry && isNotRefreshRoute && isNotLoginRoute) {
      original._retry = true;

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          original.headers.Authorization = `Bearer ${token}`;
          return api(original);
        });
      }

      isRefreshing = true;
      try {
        const refreshToken = await tokenStorage.getRefresh();
        if (!refreshToken) throw new Error('No refresh token');

        const { data } = await api.post('/auth/refresh', { refreshToken });
        const { accessToken, refreshToken: newRefreshToken } = data;

        await tokenStorage.setAccess(accessToken);
        if (newRefreshToken) await tokenStorage.setRefresh(newRefreshToken);

        api.defaults.headers.common.Authorization = `Bearer ${accessToken}`;
        processQueue(null, accessToken);
        original.headers.Authorization = `Bearer ${accessToken}`;
        return api(original);
      } catch (refreshError) {
        processQueue(refreshError, null);
        await tokenStorage.clearAll();
        // Signal app to navigate to login (handled in store)
        return Promise.reject({ ...refreshError, isAuthError: true });
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);  

export const getErrorMessage = (error) =>
  error?.response?.data?.message || error?.message || 'Something went wrong.';

export const getErrorCode = (error) =>
  error?.response?.data?.code || 'UNKNOWN_ERROR';

export default api;
