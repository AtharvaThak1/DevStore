// frontend/src/store/useAuthStore.js
import { create } from "zustand";
import client from "../api/client.js";

export const useAuthStore = create((set) => ({
  user: null,
  loading: true,

  fetchUser: async () => {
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
    try {
      await client.post("/auth/logout");
    } finally {
      set({ user: null });
    }
  },
}));
