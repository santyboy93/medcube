import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';

const CATEGORIES = ['Antibiotic', 'Allergy', 'Cardiac Health', 'Daily Essentials', 'Diabetes', 'Derma', 'Gastric', 'Pain Relief', 'Respiratory', 'Vitamins'];

const emptyVariant = () => ({ dosage: '', form: '', price: '', stock_qty: '' });

export default function AddProduct() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    category: CATEGORIES[0],
    description: '',
    base_price: '',
    stock_qty: '',
    tax_percentage: '18',
    requires_prescription: false,
    manufacturer: '',
  });
  const [variants, setVariants] = useState([]);
  const [withOffer, setWithOffer] = useState(false);
  const [offer, setOffer] = useState({
    title: '',
    description: '',
    discount_pct: '',
    coupon_code: '',
    offer_type: 'percent',
    sale_price: '',
    image_url: '',
    product_subtitle: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setOff = (k, v) => setOffer((o) => ({ ...o, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!form.name.trim() || !form.base_price || form.stock_qty === '') {
      setError('Product name, base price and stock quantity are required.');
      return;
    }
    const payload = {
      name: form.name.trim(),
      category: form.category,
      description: form.description || null,
      base_price: Number(form.base_price),
      stock_qty: Number(form.stock_qty),
      tax_percentage: Number(form.tax_percentage || 18),
      requires_prescription: form.requires_prescription,
      manufacturer: form.manufacturer || null,
      variants: variants
        .filter((v) => v.dosage && v.form && v.price !== '')
        .map((v) => ({ dosage: v.dosage, form: v.form, price: Number(v.price), stock_qty: Number(v.stock_qty || 0) })),
      offer: withOffer
        ? {
            title: offer.title.trim(),
            description: offer.description || null,
            discount_pct: offer.discount_pct ? Number(offer.discount_pct) : null,
            coupon_code: offer.coupon_code || null,
            offer_type: offer.offer_type,
            sale_price: offer.sale_price ? Number(offer.sale_price) : null,
            image_url: offer.image_url || null,
            product_subtitle: offer.product_subtitle || null,
          }
        : null,
    };

    setSubmitting(true);
    try {
      await api.post('/api/admin/products', payload);
      setSuccess('Product created successfully!');
      setTimeout(() => navigate('/admin'), 1200);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to create product.');
    } finally {
      setSubmitting(false);
    }
  };

  const field = 'w-full p-2.5 rounded-lg border border-outline-variant bg-surface-container-lowest focus:border-primary focus:ring-1 focus:ring-primary outline-none text-sm text-on-surface';
  const labelCls = 'block text-xs font-semibold text-on-surface-variant uppercase tracking-wide mb-1';

  return (
    <div className="flex-grow w-full max-w-app mx-auto px-4 md:px-12 py-6">
      <header className="mb-6">
        <h1 className="text-3xl font-bold text-on-surface">Add Product</h1>
        <p className="text-on-surface-variant mt-1">Create a new medicine and optionally list it as an offer.</p>
      </header>

      {error && <div className="mb-4 bg-error-container text-on-error-container px-4 py-3 rounded-lg text-sm font-semibold">{error}</div>}
      {success && <div className="mb-4 bg-secondary-container text-on-secondary-container px-4 py-3 rounded-lg text-sm font-semibold">{success}</div>}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Product details */}
        <section className="bg-surface-container-lowest rounded-xl shadow-level-1 border border-outline-variant/30 p-5 space-y-4">
          <h2 className="text-lg font-bold text-on-surface">Product Information</h2>
          <div>
            <label className={labelCls}>Product Name *</label>
            <input className={field} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Paracetamol 500mg" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Category *</label>
              <select className={field} value={form.category} onChange={(e) => set('category', e.target.value)}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Manufacturer</label>
              <input className={field} value={form.manufacturer} onChange={(e) => set('manufacturer', e.target.value)} placeholder="e.g. MedLife" />
            </div>
          </div>
          <div>
            <label className={labelCls}>Description</label>
            <textarea rows={3} className={field} value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Short description of the product" />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Base Price (₹) *</label>
              <input type="number" min="0" step="0.01" className={field} value={form.base_price} onChange={(e) => set('base_price', e.target.value)} placeholder="0.00" />
            </div>
            <div>
              <label className={labelCls}>Stock Qty *</label>
              <input type="number" min="0" className={field} value={form.stock_qty} onChange={(e) => set('stock_qty', e.target.value)} placeholder="0" />
            </div>
            <div>
              <label className={labelCls}>Tax %</label>
              <input type="number" min="0" step="0.1" className={field} value={form.tax_percentage} onChange={(e) => set('tax_percentage', e.target.value)} placeholder="18" />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-on-surface cursor-pointer">
            <input type="checkbox" checked={form.requires_prescription} onChange={(e) => set('requires_prescription', e.target.checked)} className="rounded border-outline-variant text-primary w-4 h-4" />
            Requires prescription
          </label>
        </section>

        {/* Variants + Offer */}
        <div className="space-y-6">
          <section className="bg-surface-container-lowest rounded-xl shadow-level-1 border border-outline-variant/30 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-on-surface">Variants</h2>
              <button type="button" onClick={() => setVariants((v) => [...v, emptyVariant()])} className="text-primary text-sm font-semibold flex items-center gap-1 hover:underline">
                <span className="material-symbols-outlined text-base">add</span> Add Variant
              </button>
            </div>
            {variants.length === 0 && <p className="text-sm text-on-surface-variant">No variants. The product will be sold at its base price.</p>}
            {variants.map((v, i) => (
              <div key={i} className="grid grid-cols-4 gap-2 items-end">
                <div><label className={labelCls}>Dosage</label><input className={field} value={v.dosage} onChange={(e) => setVariants((vs) => vs.map((x, j) => j === i ? { ...x, dosage: e.target.value } : x))} placeholder="500mg" /></div>
                <div><label className={labelCls}>Form</label><input className={field} value={v.form} onChange={(e) => setVariants((vs) => vs.map((x, j) => j === i ? { ...x, form: e.target.value } : x))} placeholder="Tablet" /></div>
                <div><label className={labelCls}>Price ₹</label><input type="number" min="0" className={field} value={v.price} onChange={(e) => setVariants((vs) => vs.map((x, j) => j === i ? { ...x, price: e.target.value } : x))} placeholder="0" /></div>
                <div className="flex items-end gap-1">
                  <div className="flex-grow"><label className={labelCls}>Stock</label><input type="number" min="0" className={field} value={v.stock_qty} onChange={(e) => setVariants((vs) => vs.map((x, j) => j === i ? { ...x, stock_qty: e.target.value } : x))} placeholder="0" /></div>
                  <button type="button" onClick={() => setVariants((vs) => vs.filter((_, j) => j !== i))} className="mb-0.5 p-2 rounded-lg text-error hover:bg-error-container"><span className="material-symbols-outlined text-base">delete</span></button>
                </div>
              </div>
            ))}
          </section>

          <section className="bg-surface-container-lowest rounded-xl shadow-level-1 border border-outline-variant/30 p-5 space-y-4">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-lg font-bold text-on-surface">Add Offer Details</span>
              <input type="checkbox" checked={withOffer} onChange={(e) => setWithOffer(e.target.checked)} className="rounded border-outline-variant text-primary w-5 h-5" />
            </label>
            {withOffer && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div><label className={labelCls}>Offer Title *</label><input className={field} value={offer.title} onChange={(e) => setOff('title', e.target.value)} placeholder="Summer Sale" /></div>
                  <div><label className={labelCls}>Subtitle</label><input className={field} value={offer.product_subtitle} onChange={(e) => setOff('product_subtitle', e.target.value)} placeholder="Trusted pain relief" /></div>
                </div>
                <div><label className={labelCls}>Description</label><textarea rows={2} className={field} value={offer.description} onChange={(e) => setOff('description', e.target.value)} /></div>
                <div className="grid grid-cols-3 gap-4">
                  <div><label className={labelCls}>Discount %</label><input type="number" min="0" className={field} value={offer.discount_pct} onChange={(e) => setOff('discount_pct', e.target.value)} placeholder="20" /></div>
                  <div><label className={labelCls}>Sale Price ₹</label><input type="number" min="0" className={field} value={offer.sale_price} onChange={(e) => setOff('sale_price', e.target.value)} placeholder="optional" /></div>
                  <div><label className={labelCls}>Coupon</label><input className={field} value={offer.coupon_code} onChange={(e) => setOff('coupon_code', e.target.value)} placeholder="SAVE20" /></div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className={labelCls}>Offer Type</label><select className={field} value={offer.offer_type} onChange={(e) => setOff('offer_type', e.target.value)}><option value="percent">Percent</option><option value="bogo">BOGO</option><option value="bundle">Bundle</option></select></div>
                  <div><label className={labelCls}>Image URL</label><input className={field} value={offer.image_url} onChange={(e) => setOff('image_url', e.target.value)} placeholder="https://..." /></div>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Actions */}
        <div className="lg:col-span-2 flex justify-end gap-3">
          <button type="button" onClick={() => navigate('/admin')} className="px-5 py-2.5 rounded-lg border border-outline-variant text-on-surface font-semibold hover:bg-surface-container transition-colors">Cancel</button>
          <button type="submit" disabled={submitting} className="bg-primary text-on-primary px-6 py-2.5 rounded-lg text-sm font-semibold hover:bg-primary-container hover:text-on-primary-container transition-colors disabled:opacity-60 flex items-center gap-2">
            <span className="material-symbols-outlined text-base">{submitting ? 'progress_activity' : 'save'}</span>
            {submitting ? 'Saving…' : 'Create Product'}
          </button>
        </div>
      </form>
    </div>
  );
}
