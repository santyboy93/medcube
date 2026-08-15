import { create } from 'zustand';
import api from '../api/client';

const useWishlistStore = create((set, get) => ({
  items: [],     // array of WishlistOut objects from API
  loaded: false,

  fetchWishlist: async () => {
    try {
      const { data } = await api.get('/api/wishlist');
      set({ items: data, loaded: true });
    } catch { set({ items: [], loaded: true }); }
  },

  isWishlisted: (medicineId) => get().items.some((i) => i.medicine_id === medicineId),

  toggle: async (medicine) => {
    const already = get().isWishlisted(medicine.id);
    if (already) {
      await api.delete(`/api/wishlist/${medicine.id}`);
      set((s) => ({ items: s.items.filter((i) => i.medicine_id !== medicine.id) }));
    } else {
      const { data } = await api.post('/api/wishlist', { medicine_id: medicine.id });
      // Attach medicine object for display
      data.medicine = medicine;
      set((s) => ({ items: [...s.items, data] }));
    }
  },

  removeItem: async (medicineId) => {
    await api.delete(`/api/wishlist/${medicineId}`);
    set((s) => ({ items: s.items.filter((i) => i.medicine_id !== medicineId) }));
  },

  clear: () => set({ items: [], loaded: false }),
}));

export default useWishlistStore;
