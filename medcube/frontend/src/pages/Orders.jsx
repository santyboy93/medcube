import { useEffect, useState, useRef } from 'react';
import { useNavigate, useSearchParams, Navigate } from 'react-router-dom';
import api from '../api/client';
import useCartStore from '../store/cartStore';
import useWishlistStore from '../store/wishlistStore';
import useAuthStore from '../store/authStore';
import MedCubeLogo from '../components/MedCubeLogo';

export default function Orders() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [medicines, setMedicines] = useState([]);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || '');
  const [loading, setLoading] = useState(false);
  const { items, addItem, removeItem, updateQty } = useCartStore();
  const { isWishlisted, toggle: toggleWishlist, fetchWishlist } = useWishlistStore();

  // Admins manage products from the admin panel, not the customer store.
  if (user?.role === 'admin') return <Navigate to="/admin" replace />;
  const [selectedVariants, setSelectedVariants] = useState({});
  const [quantities, setQuantities] = useState({});
  const [wishlistLoading, setWishlistLoading] = useState({});
  const [orderHistory, setOrderHistory] = useState([]);

  const fetchMedicines = async (q = '', sortBy = '') => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.append('search', q);
      const cat = searchParams.get('category');
      if (cat) params.append('category', cat);
      if (sortBy) params.append('sort', sortBy);
      const { data } = await api.get(`/api/medicines?${params}&limit=50`);
      setMedicines(data);
      const initVariants = {};
      const initQty = {};
      data.forEach((m) => {
        initVariants[m.id] = m.variants[0]?.id ?? null;
        initQty[m.id] = 1;
      });
      setSelectedVariants(initVariants);
      setQuantities(initQty);
    } catch (error) {
      console.error('Error fetching medicines:', error);
      setMedicines([]);
    } finally {
      setLoading(false);
    }
  };
  const orderStatusColor = (status) => {
    const colors = {
      accepted: 'text-primary',
      approved: 'text-primary',
      shipped: 'text-primary',
      out_for_delivery: 'text-primary',
      delivered: 'text-success',
      cancelled: 'text-error',
      refund_requested: 'text-warning',
      refunded: 'text-warning',
      returned: 'text-on-error',
    };
    return colors[status] || 'text-on-surface-variant';
  };

  const orderStatusLabel = (status) => {
    const labels = {
      accepted: 'Processing',
      approved: 'Approved',
      shipped: 'Shipped',
      out_for_delivery: 'Out for Delivery',
      delivered: 'Delivered',
      cancelled: 'Cancelled',
      refund_requested: 'Refund Requested',
      refunded: 'Refunded',
      returned: 'Returned',
    };
    return labels[status] || status;
  };
  useEffect(() => {
    fetchMedicines(search, sort);
    if (user) fetchWishlist();
  }, [searchParams.get('category')]);

  // Debounced search — triggers 400ms after the user stops typing
  const debounceRef = useRef(null);
  const handleSearchInput = (value) => {
    setSearch(value);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchMedicines(value, sort);
    }, 400);
  };
  useEffect(() => () => clearTimeout(debounceRef.current), []);

  const fetchOrderHistory = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/orders');
      setOrderHistory(data);
    } catch { setOrderHistory([]); } finally { setLoading(false); }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    clearTimeout(debounceRef.current);
    fetchMedicines(search, sort);
  };

  const handleSort = (newSort) => {
    setSort(newSort);
    fetchMedicines(search, newSort);
  };

  const getSelectedVariant = (m) => m.variants.find((v) => v.id === selectedVariants[m.id]) ?? null;

  const cartTotal = items.reduce((s, i) => s + i.unit_price * i.quantity, 0);

  return (
    <div className="flex-grow w-full max-w-app mx-auto px-4 md:px-12 py-6 flex flex-col md:flex-row gap-6">
      {/* Main: Search + Grid */}
      <section className="flex-grow flex flex-col gap-4">
        {/* Search Header */}
        <div className="glass-panel p-4 rounded-xl shadow-level-1 flex flex-col md:flex-row gap-3 items-center">
          <form onSubmit={handleSearch} className="relative w-full md:flex-1">
            <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-outline">search</span>
            <input
              className="w-full pl-12 pr-4 py-3 rounded-lg border border-outline-variant bg-surface-container-lowest focus:border-primary focus:ring-1 focus:ring-primary outline-none text-sm text-on-surface placeholder:text-outline transition-all"
              placeholder="Search medicines by name or composition..."
              value={search}
              onChange={(e) => handleSearchInput(e.target.value)}
            />
          </form>
          <div className="flex items-center gap-2 md:w-auto">
            <select
              value={sort}
              className="bg-surface-container-lowest border border-outline-variant rounded-lg px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              onChange={(e) => handleSort(e.target.value)}
            >
              <option value="">Sort by</option>
              <option value="name_asc">Name (A-Z)</option>
              <option value="name_desc">Name (Z-A)</option>
              <option value="price_asc">Price (Low to High)</option>
              <option value="price_desc">Price (High to Low)</option>
              <option value="stock">Stock (In Stock first)</option>
            </select>
          </div>
          <label className="w-full md:w-auto">
            <div className="flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-surface-container-high text-primary font-semibold text-sm cursor-pointer hover:bg-primary-fixed transition-colors">
              <span className="material-symbols-outlined icon-upload">upload_file</span>
              Upload Prescription
              <input type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => {
                const file = e.target.files[0];
                if (!file) return;
                const formData = new FormData();
                formData.append('file', file);
                formData.append('medicine_name', 'Prescription Medicine'); // placeholder
                api.post('/api/prescriptions/upload', formData, {
                  headers: { 'Content-Type': 'multipart/form-data' },
                }).then(() => {
                  alert('Prescription uploaded successfully');
                  fetchOrderHistory();
                }).catch((err) => {
                  alert('Upload failed: ' + (err.response?.data?.detail || err.message));
                });
              }} />
            </div>
          </label>
        </div>

        {/* Medicine Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="bg-surface-container-lowest rounded-xl p-5 border border-outline-variant animate-pulse">
                <div className="h-4 bg-surface-container rounded mb-2 w-2/3" />
                <div className="h-3 bg-surface-container rounded mb-4 w-1/3" />
                <div className="h-8 bg-surface-container rounded mb-3" />
                <div className="h-10 bg-surface-container rounded" />
              </div>
            ))}
          </div>
        ) : medicines.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-on-surface-variant">
            <MedCubeLogo size={64} className="mb-3 opacity-40" />
            <p className="text-lg font-semibold">No medicines found</p>
            <p className="text-sm mt-1">Try a different search term</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {medicines.map((m) => {
              const selVariant = getSelectedVariant(m);
              const price = selVariant?.price ?? m.base_price;
              const qty = quantities[m.id] ?? 1;
              const available = selVariant?.stock_qty ?? m.stock_qty;
              const outOfStock = available <= 0;
              return (
                <article key={m.id} className="bg-surface-container-lowest rounded-xl p-5 border border-outline-variant flex flex-col gap-3 shadow-level-1 hover:shadow-level-2 transition-shadow">
                  <div className="flex justify-between items-start">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-base font-bold text-on-surface leading-tight">{m.name}</h3>
                      <p className="text-sm text-on-surface-variant">{m.category}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0 ml-2">
                      <button
                        onClick={async () => {
                          if (!user) { navigate('/login'); return; }
                          setWishlistLoading((p) => ({ ...p, [m.id]: true }));
                          await toggleWishlist(m);
                          setWishlistLoading((p) => ({ ...p, [m.id]: false }));
                        }}
                        title={isWishlisted(m.id) ? 'Remove from wishlist' : 'Add to wishlist'}
                        className={`p-1.5 rounded-full transition-colors ${isWishlisted(m.id) ? 'text-error hover:bg-error-container' : 'text-outline hover:text-error hover:bg-error-container'}`}
                      >
                        <span className={`material-symbols-outlined text-xl ${isWishlisted(m.id) ? 'icon-filled' : ''}`}>
                          {wishlistLoading[m.id] ? 'progress_activity' : 'favorite'}
                        </span>
                      </button>
                      <span className={`text-xs font-semibold px-2 py-1 rounded-full ${m.stock_qty > 0 ? 'bg-secondary-container text-on-secondary-container' : 'bg-error-container text-on-error-container'}`}>
                        {m.stock_qty > 0 ? 'In Stock' : 'Out of Stock'}
                      </span>
                    </div>
                  </div>

                  {m.variants.length > 0 && (
                    <div>
                      <label className="text-xs text-on-surface-variant font-semibold mb-1 block">Variant</label>
                      <select
                        className="w-full p-2 rounded border border-outline-variant bg-surface focus:border-primary outline-none text-sm text-on-surface"
                        value={selectedVariants[m.id] ?? ''}
                        onChange={(e) => setSelectedVariants({ ...selectedVariants, [m.id]: Number(e.target.value) })}
                      >
                        {m.variants.map((v) => (
                          <option key={v.id} value={v.id}>{v.dosage} {v.form} — ₹{v.price.toFixed(2)}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="mt-auto pt-4 border-t border-outline-variant flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-3">
                      {/* Qty stepper */}
                      <div className="flex items-center border border-outline-variant rounded-lg overflow-hidden bg-surface">
                        <button
                          className="px-2.5 py-1.5 text-on-surface-variant hover:text-primary hover:bg-surface-container-low transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                          disabled={qty <= 1 || outOfStock}
                          onClick={() => setQuantities({ ...quantities, [m.id]: Math.max(1, qty - 1) })}
                        >
                          <span className="material-symbols-outlined text-xl">remove</span>
                        </button>
                        <span className="px-3 text-sm font-semibold tabular-nums">{qty}</span>
                        <button
                          className="px-2.5 py-1.5 text-on-surface-variant hover:text-primary hover:bg-surface-container-low transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                          disabled={outOfStock || qty >= available}
                          onClick={() => setQuantities({ ...quantities, [m.id]: Math.min(available, qty + 1) })}
                        >
                          <span className="material-symbols-outlined text-xl">add</span>
                        </button>
                      </div>

                      {/* Price */}
                      <span className="font-bold text-primary text-lg whitespace-nowrap tabular-nums">₹{(price * qty).toFixed(2)}</span>
                    </div>

                    <button
                      onClick={() => addItem(m, selVariant, qty)}
                      disabled={outOfStock}
                      className="w-full bg-primary text-on-primary px-3 py-2.5 rounded-lg text-sm font-semibold hover:bg-primary-container hover:text-on-primary-container transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <span className="material-symbols-outlined text-base">shopping_cart</span>
                      {outOfStock ? 'Out of Stock' : 'Add to Cart'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Sidebar: Cart */}
      <aside className="w-full md:w-80 flex-shrink-0">
        <div className="bg-surface-container-lowest rounded-xl p-5 border border-outline-variant shadow-level-1 md:sticky md:top-24">
          <h2 className="text-lg font-bold text-on-surface border-b border-outline-variant pb-3 mb-4 flex items-center gap-2">
            <span className="material-symbols-outlined">shopping_cart</span>
            Cart
            {items.length > 0 && (
              <span className="bg-primary text-on-primary text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center ml-auto">{items.length}</span>
            )}
          </h2>

          {items.length === 0 ? (
            <div className="text-center py-8 text-on-surface-variant">
              <span className="material-symbols-outlined text-4xl mb-2">shopping_cart</span>
              <p className="text-sm">Your cart is empty</p>
              <p className="text-xs mt-1">Add medicines to get started</p>
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-3 mb-4 max-h-[200px] overflow-y-auto pr-1">
                {items.slice(0, 3).map((item) => (
                  <div key={item.id ?? item.key} className="flex justify-between items-start">
                    <div className="flex-grow min-w-0">
                      <p className="text-sm font-semibold text-on-surface truncate">{item.medicine.name}</p>
                      <p className="text-xs text-on-surface-variant">
                        {item.variant ? `${item.variant.dosage} ${item.variant.form}` : ''} × {item.quantity}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-primary shrink-0 ml-2">₹{(item.unit_price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
                {items.length > 3 && (
                  <p className="text-xs text-on-surface-variant text-center">+{items.length - 3} more item(s)</p>
                )}
              </div>
              <div className="border-t border-outline-variant pt-3 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-on-surface-variant">Total ({items.reduce((s, i) => s + i.quantity, 0)} items)</span>
                  <span className="font-bold text-primary">₹{(cartTotal * 1.18).toFixed(2)}</span>
                </div>
              </div>
            </>
          )}
          <button
            onClick={() => navigate('/cart')}
            disabled={items.length === 0}
            className={`w-full py-3 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors ${items.length === 0
              ? 'bg-surface-container text-outline cursor-not-allowed'
              : 'bg-secondary text-on-secondary hover:bg-on-secondary-container'
              }`}
          >
            <span className="material-symbols-outlined text-base">shopping_cart</span>
            {items.length === 0 ? 'Cart is Empty' : 'View Cart'}
            {items.length > 0 && <span className="material-symbols-outlined text-base">arrow_forward</span>}
          </button>
        </div>
      </aside>
    </div>
  );
}
