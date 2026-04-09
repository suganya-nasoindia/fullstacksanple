import { create } from 'zustand';
import api, { tokenStorage, getErrorMessage } from '../api/axios';

const useAuthStore = create((set, get) => ({
  user:    null,
  loading: true,   // bootstrapping
  error:   null,

  // ── Bootstrap on app launch ───────────────────────────────────────────────
  bootstrap: async () => {
    set({ loading: true });
    try {
      const accessToken = await tokenStorage.getAccess();
      if (!accessToken) return set({ loading: false });

      const { data } = await api.get('/auth/me');
      set({ user: data.user, loading: false });
    } catch {
      // Try refresh
      try {
        const refreshToken = await tokenStorage.getRefresh();
        if (!refreshToken) throw new Error('no token');
        const { data } = await api.post('/auth/refresh', { refreshToken });
        await tokenStorage.setAccess(data.accessToken);
        if (data.refreshToken) await tokenStorage.setRefresh(data.refreshToken);
        const me = await api.get('/auth/me');
        set({ user: me.data.user, loading: false });
      } catch {
        await tokenStorage.clearAll();
        set({ user: null, loading: false });
      }
    }
  },

  // ── Signup ─────────────────────────────────────────────────────────────────
  signup: async (formData) => {
    set({ error: null });
    const { data } = await api.post('/auth/signup', formData);
    await tokenStorage.setAccess(data.accessToken);
    if (data.refreshToken) await tokenStorage.setRefresh(data.refreshToken);
    set({ user: data.user });
    return data;
  },

  // ── Login ──────────────────────────────────────────────────────────────────
  login: async (credentials) => {
    set({ error: null });
    const { data } = await api.post('/auth/login', credentials);
    await tokenStorage.setAccess(data.accessToken);
    if (data.refreshToken) await tokenStorage.setRefresh(data.refreshToken);
    set({ user: data.user });
    return data;
  },

  // ── Logout ─────────────────────────────────────────────────────────────────
  logout: async () => {
    try { await api.post('/auth/logout'); } catch {}
    await tokenStorage.clearAll();
    set({ user: null });
  },

  logoutAll: async () => {
    try { await api.post('/auth/logout-all'); } catch {}
    await tokenStorage.clearAll();
    set({ user: null });
  },

  setError:   (error) => set({ error }),
  clearError: ()      => set({ error: null }),
  isAuthenticated: () => !!get().user,
}));

export default useAuthStore;
