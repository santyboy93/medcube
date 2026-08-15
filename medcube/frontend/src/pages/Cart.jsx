import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useCartStore from '../store/cartStore';
import useAuthStore from '../store/authStore';
import { showToast } from '../utils/toast';

const getItemId = (item) => item.id ?? item.key;

export default function Cart() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { items, updateQty, removeItem, clear, loading } = useCartStore();
  const [busyKey, setBusyKey] = useState(null);

  const subtotal = items.reduce((s, i) => s + i.unit_price * i.quantity, 0);
  const tax = subtotal * 0.18;
  const total = subtotal + tax;

  if (loading) return (
    <div className="flex-grow w-full max-w-app mx-auto px-4 md:px-12 py-10">
      <h1 className="text-3xl font-bold text-on-surface mb-6">Your Cart</h1>
      <div className="flex items-center justify-center py-20">
        <span className="material-symbols-outlined animate-spin text-primary text-4xl">progress_activity</span>
      </div>
    </div>
  );

  if (items.length === 0) {
    return (
      <div className="flex-grow w-full max-w-app mx-auto px-4 md:px-12 py-10">
        <h1 className="text-3xl font-bold text-on-surface mb-6">Your Cart</h1>
        <div className="flex flex-col items-center justify-center py-20 text-on-surface-variant">
          <span className="material-symbols-outlined text-6xl mb-3">shopping_cart</span>
          <p className="text-lg font-semibold">Your cart is empty</p>
          <p className="text-sm mt-1">Add some medicines to get started.</p>
          <button onClick={() => navigate('/orders')} className="mt-4 text-primary font-semibold hover:underline">
            Continue Shopping →
          </button>
        </div>
      </div>
    );
  }

  const handleQty = (item, qtyInput) => {
    const available = item.variant?.stock_qty ?? item.medicine.stock_qty;
    let qty = parseInt(qtyInput, 10);
    if (Number.isNaN(qty) || qty < 1) {
      showToast('Please enter a valid quantity (minimum 1).', 'error');
      return;
    }
    if (qty > available) {
      showToast(`Only ${available} unit(s) of ${item.medicine.name} available.`, 'warning');
      qty = available;
    }
    updateQty(getItemId(item), qty);
  };

  const goCheckout = () => {
    if (!user) {
      navigate('/login');
      return;
    }
    const problem = items.find((i) => {
      const avail = i.variant?.stock_qty ?? i.medicine.stock_qty;
      return !avail || i.quantity > avail;
    });
    if (problem) {
      showToast(`${problem.medicine.name} no longer has enough stock. Please adjust your cart.`, 'error');
      return;
    }
    navigate('/checkout');
  };

  return (
    <div className="flex-grow w-full max-w-app mx-auto px-4 md:px-12 py-6 space-y-6">
      <h1 className="text-3xl font-bold text-on-surface">Your Cart</h1>
      <div className="bg-surface-container-lowest rounded-xl shadow-level-1 border border-outline-variant/30 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-on-surface-variant border-b border-outline-variant bg-surface-container-low">
              <th className="py-3 px-4 font-semibold">Product</th>
              <th className="py-3 px-4 font-semibold">Variant</th>
              <th className="py-3 px-4 font-semibold text-right">Qty</th>
              <th className="py-3 px-4 font-semibold text-right">Price</th>
              <th className="py-3 px-4 font-semibold text-right">Total</th>
              <th className="py-3 px-2 font-semibold text-center">—</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const id = getItemId(item);
              const available = item.variant?.stock_qty ?? item.medicine.stock_qty;
              const outOfStock = available <= 0;
              return (
                <tr key={id} className="border-b border-outline-variant/20 align-top">
                  <td className="py-3 px-4 font-medium text-on-surface">{item.medicine.name}</td>
                  <td className="py-3 px-4 text-on-surface-variant max-w-[180px] truncate">
                    {item.variant ? `${item.variant.dosage} ${item.variant.form}` : 'Standard'}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1">
                      <input
                        type="number"
                        min="1"
                        max={available}
                        value={item.quantity}
                        onChange={(e) => handleQty(item, e.target.value)}
                        disabled={outOfStock || busyKey === id}
                        className="w-16 text-right bg-surface-container-lowest border border-outline-variant rounded px-2 py-1 text-sm text-on-surface focus:border-primary outline-none disabled:opacity-60"
                      />
                    </div>
                    {outOfStock && <span className="text-xs text-error font-semibold block mt-1">Out of stock</span>}
                  </td>
                  <td className="py-3 px-4 text-on-surface-variant text-right whitespace-nowrap">₹{item.unit_price.toFixed(2)}</td>
                  <td className="py-3 px-4 text-on-surface text-right whitespace-nowrap">₹{(item.unit_price * item.quantity).toFixed(2)}</td>
                  <td className="py-3 px-2 text-center">
                    <button
                      onClick={async () => {
                        setBusyKey(id);
                        await removeItem(id);
                        setBusyKey(null);
                      }}
                      className="p-1.5 rounded-lg text-error hover:bg-error-container transition-colors"
                      title="Remove"
                    >
                      <span className="material-symbols-outlined text-base">delete</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="bg-surface-container-lowest rounded-xl shadow-level-1 border border-outline-variant/30 p-5 space-y-3">
        <div className="flex justify-between text-sm">
          <span className="text-on-surface-variant">Subtotal ({items.reduce((s, i) => s + i.quantity, 0)} items)</span>
          <span className="font-semibold">₹{subtotal.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-on-surface-variant">GST (18%)</span>
          <span className="font-semibold">₹{tax.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-base font-bold pt-2 border-t border-outline-variant">
          <span className="text-on-surface">Total</span>
          <span className="text-primary">₹{total.toFixed(2)}</span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <button
          onClick={clear}
          className="text-sm text-on-surface-variant hover:text-error transition-colors"
        >
          Clear Cart
        </button>
        <button
          onClick={goCheckout}
          disabled={items.some((i) => (i.variant?.stock_qty ?? i.medicine.stock_qty) <= 0)}
          className="bg-secondary text-on-secondary px-6 py-3 rounded-lg text-sm font-semibold hover:bg-on-secondary-container transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-level-1"
        >
          <span className="material-symbols-outlined text-base">arrow_forward</span>
          Proceed to Checkout
        </button>
      </div>
    </div>
  );
}
