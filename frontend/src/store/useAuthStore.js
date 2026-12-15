import { create } from "zustand";
import client, { getToken, clearToken } from "../api/client.js";

export const useAuthStore = create((set) => ({
  user: null,
  loading: true,

  fetchUser: async () => {
    // no token = not logged in, skip the network call
    if (!getToken()) {
      set({ user: null, loading: false });
      return;
    }

    try {
      const res = await client.get("/auth/me");
      set({ user: res.data.user || null });
    } catch {
      set({ user: null });
    } finally {
      set({ loading: false });
    }
  },

  logout: async () => {
    clearToken();
    set({ user: null });
  },
}));
