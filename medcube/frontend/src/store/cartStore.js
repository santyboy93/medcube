import { create } from 'zustand';
import api from '../api/client';

const GUEST_CART_KEY = 'mc_guest_cart';

// ── Helpers ──────────────────────────────────────────────────
const readGuestCart = () => {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
};

const writeGuestCart = (items) => {
  localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
};

const clearGuestCart = () => {
  localStorage.removeItem(GUEST_CART_KEY);
};

const isLoggedIn = () => !!sessionStorage.getItem('mc_token');

// Build a stable key for deduplication (guest mode only).
const itemKey = (medicine, variant) => `${medicine.id}-${variant?.id ?? 0}`;

// ── Store ────────────────────────────────────────────────────
const useCartStore = create((set, get) => ({
  items: [],
  loading: false,

  // ── Load cart (call on mount / after login) ────────────────
  loadCart: async () => {
    if (isLoggedIn()) {
      try {
        set({ loading: true });
        const { data } = await api.get('/api/cart');
        set({ items: data.map((it) => ({ ...it, isOffer: it.is_offer })), loading: false });
      } catch {
        set({ items: [], loading: false });
      }
    } else {
      set({ items: readGuestCart() });
    }
  },

  // ── Add item ───────────────────────────────────────────────
  addItem: async (medicine, variant, quantity = 1, opts = {}) => {
    const unit_price = variant?.price ?? medicine.base_price;
    const isOffer = !!opts.isOffer;

    if (isLoggedIn()) {
      try {
        const { data } = await api.post('/api/cart', {
          medicine_id: medicine.id,
          variant_id: variant?.id ?? null,
          quantity,
          unit_price,
          is_offer: isOffer,
        });
        // Reload full cart to get correct merged state
        const { data: items } = await api.get('/api/cart');
        set({ items: items.map((it) => ({ ...it, isOffer: it.is_offer })) });
      } catch (err) {
        throw err;
      }
    } else {
      const items = get().items;
      const key = itemKey(medicine, variant);
      const available = variant?.stock_qty ?? medicine.stock_qty;
      const existing = items.find((i) => i.key === key);
      let updated;
      if (existing) {
        const merged = Math.min(existing.quantity + quantity, available > 0 ? available : existing.quantity);
        updated = items.map((i) => i.key === key ? { ...i, quantity: merged, isOffer: i.isOffer || isOffer } : i);
      } else {
        updated = [...items, {
          key,
          medicine,
          variant,
          quantity: Math.min(quantity, available > 0 ? available : 1),
          unit_price,
          isOffer,
        }];
      }
      set({ items: updated });
      writeGuestCart(updated);
    }
  },

  // ── Remove item ────────────────────────────────────────────
  removeItem: async (keyOrId) => {
    if (isLoggedIn()) {
      // keyOrId is the DB cart item id
      try {
        await api.delete(`/api/cart/${keyOrId}`);
        const { data: items } = await api.get('/api/cart');
        set({ items });
      } catch {
        // ignore
      }
    } else {
      const updated = get().items.filter((i) => i.key !== keyOrId);
      set({ items: updated });
      writeGuestCart(updated);
    }
  },

  // ── Update quantity ────────────────────────────────────────
  updateQty: async (keyOrId, quantity) => {
    if (isLoggedIn()) {
      if (quantity < 1) return get().removeItem(keyOrId);
      try {
        await api.patch(`/api/cart/${keyOrId}`, { quantity });
        const { data: items } = await api.get('/api/cart');
        set({ items });
      } catch {
        // ignore
      }
    } else {
      const items = get().items;
      const item = items.find((i) => i.key === keyOrId);
      if (!item) return;
      const available = item.variant?.stock_qty ?? item.medicine.stock_qty;
      const qty = Math.min(Math.max(1, quantity), available > 0 ? available : 1);
      const updated = items.map((i) => i.key === keyOrId ? { ...i, quantity: qty } : i);
      set({ items: updated });
      writeGuestCart(updated);
    }
  },

  // ── Clear cart ─────────────────────────────────────────────
  clear: async () => {
    if (isLoggedIn()) {
      try { await api.delete('/api/cart'); } catch { /* ignore */ }
    }
    clearGuestCart();
    set({ items: [] });
  },

  // ── Sync guest localStorage cart → DB (called on login) ────
  syncToServer: async () => {
    const guestItems = readGuestCart();
    if (guestItems.length === 0) return;
    try {
      const payload = guestItems.map((i) => ({
        medicine_id: i.medicine.id,
        variant_id: i.variant?.id ?? null,
        quantity: i.quantity,
        unit_price: i.unit_price,
        is_offer: !!i.isOffer,
      }));
      const { data: items } = await api.post('/api/cart/sync', { items: payload });
      set({ items });
      clearGuestCart();
    } catch {
      // keep guest cart in localStorage as fallback
    }
  },
}));

// ── Cross-tab sync for guest cart ────────────────────────────
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === GUEST_CART_KEY && !isLoggedIn()) {
      try {
        const parsed = JSON.parse(e.newValue);
        useCartStore.setState({ items: parsed || [] });
      } catch { /* ignore */ }
    }
  });
}

export default useCartStore;
