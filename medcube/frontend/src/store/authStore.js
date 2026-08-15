import { create } from 'zustand';
import useCartStore from './cartStore';

// Use sessionStorage for auth data — each browser tab gets its own
// sessionStorage automatically, so two tabs can be logged in as
// different personas (admin / customer) simultaneously.
const useAuthStore = create((set) => ({
  user: (() => {
    try { return JSON.parse(sessionStorage.getItem('mc_user')); } catch { return null; }
  })(),
  token: sessionStorage.getItem('mc_token') || null,

  login: async (user, token) => {
    sessionStorage.setItem('mc_token', token);
    sessionStorage.setItem('mc_user', JSON.stringify(user));
    set({ user, token });
    // Sync guest localStorage cart → DB, then load DB cart
    await useCartStore.getState().syncToServer();
    await useCartStore.getState().loadCart();
  },

  logout: async () => {
    sessionStorage.removeItem('mc_token');
    sessionStorage.removeItem('mc_user');
    set({ user: null, token: null });
    // Clear DB cart and reset to empty
    await useCartStore.getState().clear();
  },

  updateUser: (user) => {
    sessionStorage.setItem('mc_user', JSON.stringify(user));
    set({ user });
  },
}));

export default useAuthStore;
