import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import useCartStore from '../store/cartStore';
import { showToast } from '../utils/toast';

const PAYMENT_OPTIONS = [
  { value: 'cash', label: 'Pay by Cash on Delivery', subtitle: 'Pay with cash when your order arrives.', icon: 'payments' },
  { value: 'demo', label: 'Demo Payment', subtitle: 'Simulated fast payment for testing purposes.', icon: 'account_balance_wallet' },
  { value: 'card', label: 'Credit / Debit Card', subtitle: 'Secure card payment (Dummy form).', icon: 'credit_score' },
];

function InputField({ label, value, onChange, type, placeholder, required, maxLength }) {
  const t = type || 'text';
  return (
    <div className="space-y-1">
      <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
        {label}{required && ' *'}
      </label>
      <input
        type={t}
        className="mc-input"
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        required={required}
        maxLength={maxLength}
      />
      {maxLength && (
        <p className="text-right text-[10px] text-outline">{(value || '').length}/{maxLength}</p>
      )}
    </div>
  );
}

export default function Checkout() {
  const navigate = useNavigate();
  const { items, clear } = useCartStore();
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [loading, setLoading] = useState(false);
  const [orderResult, setOrderResult] = useState(null);
  const [error, setError] = useState('');
  const [patient, setPatient] = useState({ patient_name: '', age: '', gender: '', doctor_name: '', hospital_name: '' });
  const [address, setAddress] = useState({ full_address: '', city: '', pincode: '', instructions: '' });
  const [card, setCard] = useState({ number: '', expiry: '', cvv: '' });
  const [promoCode, setPromoCode] = useState('');
  const [promo, setPromo] = useState(null);

  // Guard: prevent checkout with empty cart
  useEffect(() => {
    if (items.length === 0 && !orderResult) {
      navigate('/cart', { replace: true });
    }
  }, [items, orderResult, navigate]);

  const subtotal = items.reduce((s, i) => s + i.unit_price * i.quantity, 0);
  // Promo discount applies only to non-offer items (offer items are already discounted).
  const nonOfferSubtotal = items.reduce((s, i) => s + (i.isOffer ? 0 : i.unit_price * i.quantity), 0);
  const discount = promo?.discount_pct ? nonOfferSubtotal * (promo.discount_pct / 100) : 0;
  const taxableSubtotal = subtotal - discount;
  const tax = taxableSubtotal * 0.18;
  const total = taxableSubtotal + tax;
  const formatINR = (n) => `₹${Number(n).toFixed(2)}`;

  const applyPromo = async () => {
    if (!promoCode.trim()) return;
    try {
      const { data } = await api.get(`/api/offers/coupon?code=${encodeURIComponent(promoCode.trim())}`);
      setPromo(data);
      showToast(`Promo code ${data.coupon_code} applied — ${data.discount_pct}% off.`, 'success');
      if (items.some((i) => i.isOffer)) {
        showToast('Heads up: items already on an offer keep their price — the promo applies to the rest of your cart.', 'info');
      }
    } catch (err) {
      showToast(err.response?.data?.detail || 'Invalid or inactive promo code.', 'error');
      setPromo(null);
    }
  };

  const removePromo = () => { setPromo(null); setPromoCode(''); };

const upPatient = (k) => (e) => setPatient((p) => ({ ...p, [k]: e.target.value }));
  const upAddress = (k) => (e) => setAddress((p) => ({ ...p, [k]: e.target.value }));
  const upPincode = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 6);
    setAddress((p) => ({ ...p, pincode: value }));
  };

  const handleSubmit = async () => {
    if (!patient.patient_name || !address.full_address || !address.city || !address.pincode) {
      setError('Please fill in all required fields.'); return;
    }
    if (!/^\d{6}$/.test(address.pincode)) {
      setError('Pincode must be exactly 6 digits.'); return;
    }
    if (items.length === 0) { setError('Your cart is empty.'); return; }
    // Guard: reject if any item is out of stock or exceeds available stock.
    for (const it of items) {
      const available = it.variant?.stock_qty ?? it.medicine.stock_qty;
      if (!available || available <= 0) {
        setError(`${it.medicine.name} is out of stock and cannot be ordered.`); return;
      }
      if (it.quantity > available) {
        setError(`Only ${available} unit(s) of ${it.medicine.name} available — please reduce the quantity.`); return;
      }
    }
    setLoading(true); setError('');
    try {
      const payload = {
        payment_method: paymentMethod,
        items: items.map((i) => ({ medicine_id: i.medicine.id, variant_id: i.variant?.id ?? null, quantity: i.quantity, unit_price: i.unit_price, is_offer: !!i.isOffer })),
        patient: { ...patient, age: patient.age ? Number(patient.age) : null },
        delivery: address,
        promo_code: promo?.coupon_code || undefined,
      };
      const { data } = await api.post('/api/orders', payload);
      clear(); setOrderResult(data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to place order. Please try again.');
    } finally { setLoading(false); }
  };

  const handlePrintReceipt = () => {
    if (!orderResult) return;
    const items_html = orderResult.items?.map((i) =>
      `<tr><td>${i.medicine?.name ?? 'Medicine'}</td><td style='text-align:center'>${i.quantity}</td><td style='text-align:right'>&#8377;${(i.unit_price * i.quantity).toFixed(2)}</td></tr>`
    ).join('');
    const win = window.open('', '_blank', 'width=700,height=900');
    win.document.write(`<!DOCTYPE html><html><head><title>MedCube Receipt</title><style>body{font-family:Arial,sans-serif;padding:40px;color:#1a1a2e}h1{color:#003d9b}table{width:100%;border-collapse:collapse;margin:20px 0}th,td{padding:10px 8px;border-bottom:1px solid #eee;text-align:left}.total{font-size:1.3em;font-weight:bold;color:#003d9b}.footer{margin-top:40px;font-size:12px;color:#888}</style></head><body><h1>MedCube Order Receipt</h1><p><strong>Order ID:</strong> #${orderResult.id} | <strong>Tracking:</strong> ${orderResult.tracking_id}</p><table><thead><tr><th>Medicine</th><th>Qty</th><th>Amount</th></tr></thead><tbody>${items_html}</tbody></table><p class='total'>Total: Rs${orderResult.total_amount?.toFixed(2)}</p></body></html>`);
    win.document.close(); win.print();
  };

  return (
    <div className="flex-grow w-full max-w-3xl mx-auto px-4 md:px-12 py-6 md:py-8">

      {/* ── Order Success Overlay ── */}
      {orderResult && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full shadow-2xl text-center space-y-5 animate-slide-up">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto">
              <span className="material-symbols-outlined icon-filled text-green-600 text-5xl">check_circle</span>
            </div>
            <div>
              <h2 className="text-2xl font-bold text-on-surface">Order Placed!</h2>
              <p className="text-on-surface-variant text-sm mt-1">Your order has been received and is being processed.</p>
            </div>
            <div className="bg-surface-container rounded-xl p-4 text-left space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-on-surface-variant">Order ID</span>
                <span className="font-bold text-on-surface">#{orderResult.id}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-on-surface-variant">Tracking ID</span>
                <span className="font-bold text-primary">{orderResult.tracking_id}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-on-surface-variant">Total Paid</span>
                <span className="font-bold text-on-surface">&#8377;{orderResult.total_amount?.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-on-surface-variant">Payment</span>
                <span className="font-semibold capitalize">{orderResult.payment_method}</span>
              </div>
            </div>
            <div className="flex flex-col gap-3 pt-2">
              <button onClick={handlePrintReceipt}
                className="w-full border-2 border-primary text-primary py-2.5 rounded-xl font-semibold text-sm hover:bg-surface-container transition-colors flex items-center justify-center gap-2">
                <span className="material-symbols-outlined text-base">download</span>Download Receipt
              </button>
              <button onClick={() => navigate(`/order-tracking/${orderResult.id}`)}
                className="w-full bg-primary text-on-primary py-2.5 rounded-xl font-semibold text-sm hover:bg-primary-container hover:text-on-primary-container transition-colors flex items-center justify-center gap-2">
                <span className="material-symbols-outlined text-base">local_shipping</span>Track Order
              </button>
              <button onClick={() => navigate('/orders')}
                className="text-sm text-on-surface-variant hover:text-primary transition-colors">
                Continue Shopping
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-5">
        {error && (
          <div className="bg-error-container text-on-error-container rounded-lg px-4 py-3 flex items-center gap-2 text-sm">
            <span className="material-symbols-outlined text-base">error</span>{error}
          </div>
        )}
        <section className="bg-surface-container-lowest rounded-xl p-6 shadow-level-1 border border-outline-variant/30">
          <h2 className="text-2xl font-bold text-on-surface mb-5 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">person</span>Patient Details
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <InputField label="Full Name" value={patient.patient_name} onChange={upPatient('patient_name')} placeholder="e.g. John Doe" required maxLength={30} />
            <div className="grid grid-cols-2 gap-3">
              <InputField label="Age" value={patient.age} onChange={upPatient('age')} type="number" placeholder="e.g. 45" />
              <div className="space-y-1">
                <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Gender</label>
                <select className="mc-input" value={patient.gender} onChange={upPatient('gender')}>
                  <option value="">Select</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>
            <InputField label="Doctor Name" value={patient.doctor_name} onChange={upPatient('doctor_name')} placeholder="e.g. Dr. Smith" maxLength={30} />
            <InputField label="Hospital Name" value={patient.hospital_name} onChange={upPatient('hospital_name')} placeholder="e.g. City General Hospital" maxLength={30} />
          </div>
        </section>
        <section className="bg-surface-container-lowest rounded-xl p-6 shadow-level-1 border border-outline-variant/30">
          <h2 className="text-2xl font-bold text-on-surface mb-5 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">local_shipping</span>Delivery Address
          </h2>
          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Full Address *</label>
              <textarea className="mc-input resize-none" rows={3} placeholder="Enter street address, building, apartment..." value={address.full_address} onChange={upAddress('full_address')} required />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <InputField label="City" value={address.city} onChange={upAddress('city')} placeholder="City" required maxLength={30} />
<div className="space-y-1">
                <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Pincode *</label>
                <input type="text" inputMode="numeric" className="mc-input" placeholder="6-digit PIN code" value={address.pincode} onChange={upPincode} maxLength={6} required />
                <p className={`text-right text-[10px] ${address.pincode.length === 6 ? 'text-secondary' : 'text-outline'}`}>{address.pincode.length}/6</p>
              </div>
            </div>
          </div>
        </section>
        <section className="bg-surface-container-lowest rounded-xl p-6 shadow-level-1 border border-outline-variant/30">
          <h2 className="text-2xl font-bold text-on-surface mb-5 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">info</span>Delivery Instructions
          </h2>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Special Instructions (Optional)</label>
            <textarea className="mc-input resize-none" rows={2} placeholder="e.g. Leave at front desk, ring bell twice..." value={address.instructions} onChange={upAddress('instructions')} />
          </div>
        </section>
        <section className="bg-surface-container-lowest rounded-xl p-6 shadow-level-1 border border-outline-variant/30">
          <h2 className="text-2xl font-bold text-on-surface mb-5 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">receipt_long</span>Price Breakdown
          </h2>

          {/* Item details */}
          <ul className="divide-y divide-outline-variant/40 mb-4">
            {items.map((it) => (
              <li key={it.id ?? it.key} className="flex items-start justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-on-surface truncate">{it.medicine.name}</p>
                  <p className="text-xs text-on-surface-variant">
                    {it.variant ? `${it.variant.dosage} ${it.variant.form}` : 'Standard'}
                    {it.quantity > 1 && ` · Qty ${it.quantity}`}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-semibold text-on-surface">{formatINR(it.unit_price * it.quantity)}</p>
                  <p className="text-[11px] text-outline">{formatINR(it.unit_price)} ea</p>
                </div>
              </li>
            ))}
          </ul>

          {/* Totals */}
          <div className="space-y-2 border-t border-outline-variant pt-4">
            {/* Promo code */}
            <div>
              <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Promo / Offer Code</label>
              <div className="flex gap-2 mt-1">
                <input
                  type="text"
                  className="mc-input flex-1"
                  placeholder="e.g. SAVE20"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  maxLength={30}
                />
                {promo ? (
                  <button type="button" onClick={removePromo} className="px-3 py-1.5 text-xs font-semibold text-error border border-outline-variant rounded-lg hover:bg-error-container transition-colors">
                    <span className="material-symbols-outlined text-sm">close</span> Remove
                  </button>
                ) : (
                  <button type="button" onClick={applyPromo} disabled={!promoCode.trim()} className="px-3 py-1.5 text-xs font-semibold text-on-primary bg-secondary rounded-lg hover:bg-on-secondary-container transition-colors disabled:opacity-50">
                    <span className="material-symbols-outlined text-sm">local_offer</span> Apply
                  </button>
                )}
              </div>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-on-surface-variant">Subtotal ({items.reduce((s, i) => s + i.quantity, 0)} items)</span>
              <span className="font-semibold">{formatINR(subtotal)}</span>
            </div>
            {promo?.discount_pct != null && (
              <div className="flex justify-between text-sm">
                <span className="text-on-surface-variant">Discount ({promo.discount_pct}% off)</span>
                <span className="font-semibold text-secondary">−{formatINR(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm">
              <span className="text-on-surface-variant">GST (18%)</span>
              <span className="font-semibold">{formatINR(tax)}</span>
            </div>
            <div className="flex justify-between text-base font-bold pt-2 border-t border-outline-variant">
              <span className="text-on-surface">Total Amount</span>
              <span className="text-primary">{formatINR(total)}</span>
            </div>
          </div>
        </section>

        <section className="bg-surface-container-lowest rounded-xl p-6 shadow-level-1 border border-outline-variant/30">
          <h2 className="text-2xl font-bold text-on-surface mb-5 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">credit_card</span>Payment Method
          </h2>
          <div className="space-y-3">
            {PAYMENT_OPTIONS.map((opt) => (
              <label key={opt.value} className={`flex items-start gap-4 p-4 rounded-lg border cursor-pointer hover:bg-surface-container-low transition-colors ${paymentMethod === opt.value ? 'border-primary bg-surface-container-low' : 'border-outline-variant'}`}>
                <input type="radio" name="payment" value={opt.value} checked={paymentMethod === opt.value} onChange={() => setPaymentMethod(opt.value)} className="mt-1 w-5 h-5 text-primary" />
                <div className="flex-grow">
                  <div className={`font-semibold text-sm flex items-center gap-2 ${paymentMethod === opt.value ? 'text-primary' : 'text-on-surface'}`}>
                    <span className="material-symbols-outlined text-base">{opt.icon}</span>{opt.label}
                  </div>
                  <div className="text-xs text-on-surface-variant mt-0.5">{opt.subtitle}</div>
                  {opt.value === 'card' && paymentMethod === 'card' && (
                    <div className="mt-4 pt-4 border-t border-outline-variant/50 space-y-3" onClick={(e) => e.stopPropagation()}>
                      <div className="space-y-1">
                        <label className="text-xs text-on-surface-variant font-semibold">Card Number</label>
                        <div className="relative">
                          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-base">credit_card</span>
                          <input className="mc-input pl-10" placeholder="0000 0000 0000 0000" value={card.number} onChange={(e) => setCard({ ...card, number: e.target.value })} maxLength={19} />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-xs text-on-surface-variant font-semibold">Expiry</label>
                          <input className="mc-input" placeholder="MM/YY" value={card.expiry} onChange={(e) => setCard({ ...card, expiry: e.target.value })} maxLength={5} />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs text-on-surface-variant font-semibold">CVV</label>
                          <input className="mc-input" placeholder="123" type="password" value={card.cvv} onChange={(e) => setCard({ ...card, cvv: e.target.value })} maxLength={4} />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </label>
            ))}
          </div>
        </section>
      </div>
      <div className="sticky bottom-0 bg-surface border-t border-outline-variant p-4 -mx-4 md:-mx-12 mt-6 shadow-[0_-4px_16px_rgba(0,0,0,0.05)] z-40">
        <div className="max-w-3xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="text-center md:text-left">
            <div className="text-xs text-on-surface-variant">Total Amount</div>
            <div className="text-3xl font-bold text-on-surface">₹{total.toFixed(2)}</div>
            <div className="text-xs text-on-surface-variant">{items.length} item{items.length !== 1 ? 's' : ''} · GST (18%) incl.</div>
          </div>
          <button onClick={handleSubmit} disabled={loading} className="w-full md:w-auto mc-btn-primary px-8">
            {loading ? <span className="material-symbols-outlined animate-spin">progress_activity</span> : <span className="material-symbols-outlined">check_circle</span>}
            {loading ? 'Placing Order...' : 'Place Order'}
          </button>
        </div>
      </div>
    </div>
  );
}

