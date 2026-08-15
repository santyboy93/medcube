import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useWishlistStore from '../store/wishlistStore';
import useCartStore from '../store/cartStore';
import MedCubeLogo from '../components/MedCubeLogo';

export default function Wishlist() {
  const navigate = useNavigate();
  const { items, fetchWishlist, removeItem, loaded } = useWishlistStore();
  const { addItem } = useCartStore();

  useEffect(() => { fetchWishlist(); }, []);

  const handleMoveToCart = (item) => {
    if (!item.medicine) return;
    const variant = item.medicine.variants?.[0] ?? null;
    const price = variant?.price ?? item.medicine.base_price;
    addItem(item.medicine, variant, 1);
    removeItem(item.medicine_id);
  };

  return (
    <div className="flex-grow w-full max-w-app mx-auto px-4 md:px-12 py-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-on-surface flex items-center gap-2">
          <span className="material-symbols-outlined icon-filled text-error text-4xl">favorite</span>
          My Wishlist
        </h1>
        <p className="text-on-surface-variant mt-1">Saved medicines — add them to cart whenever you're ready.</p>
      </div>

      {!loaded ? (
        <div className="flex items-center justify-center py-20 text-on-surface-variant">
          <span className="material-symbols-outlined animate-spin text-4xl mr-3">progress_activity</span>Loading wishlist...
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-20 text-on-surface-variant">
          <span className="material-symbols-outlined text-7xl mb-4 text-outline opacity-40 block">favorite_border</span>
          <h2 className="text-xl font-bold text-on-surface mb-2">Your wishlist is empty</h2>
          <p className="text-sm mb-6">Browse medicines and click the heart icon to save them here.</p>
          <button onClick={() => navigate('/orders')} className="mc-btn-primary px-8">
            <MedCubeLogo size={18} /> Browse Medicines
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => {
            const med = item.medicine;
            const variant = med?.variants?.[0];
            const price = variant?.price ?? med?.base_price ?? 0;
            return (
              <div key={item.id} className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-level-1 hover:shadow-level-2 transition-shadow flex flex-col gap-3">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h3 className="text-base font-bold text-on-surface leading-tight">{med?.name ?? `Medicine #${item.medicine_id}`}</h3>
                    <p className="text-xs text-on-surface-variant mt-0.5">{med?.category}</p>
                    {med?.manufacturer && <p className="text-xs text-outline mt-0.5">{med.manufacturer}</p>}
                  </div>
                  <button onClick={() => removeItem(item.medicine_id)} title="Remove from wishlist"
                    className="p-1.5 rounded-full text-error hover:bg-error-container transition-colors ml-2 shrink-0">
                    <span className="material-symbols-outlined icon-filled text-xl">favorite</span>
                  </button>
                </div>

                {variant && (
                  <div className="text-xs text-on-surface-variant bg-surface-container rounded px-2 py-1 w-fit">
                    {variant.dosage} {variant.form}
                  </div>
                )}

                <div className="flex items-center justify-between mt-auto pt-3 border-t border-outline-variant/40">
                  <span className="text-lg font-bold text-primary">₹{price.toFixed(2)}</span>
                  <button
                    onClick={() => handleMoveToCart(item)}
                    className="bg-primary text-on-primary px-4 py-2 rounded-lg text-sm font-semibold hover:bg-primary-container hover:text-on-primary-container transition-colors flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-base">add_shopping_cart</span>
                    Add to Cart
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {items.length > 0 && (
        <div className="flex justify-end">
          <button
            onClick={() => { items.forEach((i) => handleMoveToCart(i)); }}
            className="bg-secondary text-on-secondary px-6 py-2.5 rounded-lg text-sm font-semibold hover:bg-on-secondary-container transition-colors flex items-center gap-2"
          >
            <span className="material-symbols-outlined">shopping_cart_checkout</span>
            Move All to Cart
          </button>
        </div>
      )}
    </div>
  );
}
