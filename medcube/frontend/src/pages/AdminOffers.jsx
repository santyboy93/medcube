import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { showToast } from '../utils/toast';

const CATEGORIES = ['Antibiotic', 'Allergy', 'Cardiac Health', 'Daily Essentials', 'Diabetes', 'Derma', 'Gastric', 'Pain Relief', 'Respiratory', 'Vitamins'];

const emptyForm = (mode) => ({
  mode, // 'existing' | 'new'
  product_id: '',
  title: '',
  description: '',
  category: CATEGORIES[0],
  discount_pct: '',
  offer_type: 'percent',
  sale_price: '',
  image_url: '',
  product_subtitle: '',
  in_stock: true,
  // new product fields
  name: '',
  base_price: '',
  stock_qty: '',
  tax_percentage: '18',
  manufacturer: '',
  requires_prescription: false,
});

export default function AdminOffers() {
  const navigate = useNavigate();
  const [offers, setOffers] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm('existing'));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Global promo / coupon config (not product specific)
  const [promo, setPromo] = useState({ code: '', discount_pct: '', active: true });
  const [promoSaving, setPromoSaving] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([api.get('/api/admin/offers'), api.get('/api/medicines?limit=500')])
      .then(([o, m]) => { setOffers(o.data); setMedicines(m.data); })
      .catch(() => { setOffers([]); setMedicines([]); })
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const loadPromo = () => {
    api.get('/api/admin/promo')
      .then((r) => setPromo({ code: r.data.code || '', discount_pct: r.data.discount_pct ?? '', active: r.data.active }))
      .catch(() => {});
  };
  useEffect(loadPromo, []);

  const savePromo = async () => {
    if (!promo.code.trim()) { showToast('Please enter a coupon code.', 'error'); return; }
    if (promo.discount_pct === '' || Number(promo.discount_pct) <= 0) { showToast('Discount must be greater than 0.', 'error'); return; }
    setPromoSaving(true);
    try {
      await api.put('/api/admin/promo', { code: promo.code.trim(), discount_pct: Number(promo.discount_pct), active: promo.active });
      showToast('Global coupon updated successfully.', 'success');
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to update coupon.', 'error');
    } finally { setPromoSaving(false); }
  };

  const openAdd = (mode) => { setEditing(null); setForm(emptyForm(mode)); setError(''); setShowForm(true); };
  const openEdit = (o) => {
    setEditing(o);
    setForm({
      mode: o.product_name && medicines.some((m) => m.name === o.product_name) ? 'existing' : 'existing',
      product_id: '',
      title: o.title || '',
      description: o.description || '',
      category: o.category || CATEGORIES[0],
      discount_pct: o.discount_pct ?? '',
      offer_type: o.offer_type || 'percent',
      sale_price: o.sale_price ?? '',
      image_url: o.image_url || '',
      product_subtitle: o.product_subtitle || '',
      in_stock: o.in_stock,
      name: '',
      base_price: '',
      stock_qty: '',
      tax_percentage: '18',
      manufacturer: '',
      requires_prescription: false,
    });
    setError('');
    setShowForm(true);
  };

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.title.trim()) { setError('Offer title is required.'); return; }
    const payload = {
      title: form.title.trim(),
      description: form.description || null,
      category: form.mode === 'existing' && form.product_id ? (medicines.find((m) => m.id === Number(form.product_id))?.category || form.category) : form.category,
      discount_pct: form.discount_pct ? Number(form.discount_pct) : null,
      offer_type: form.offer_type,
      sale_price: form.sale_price ? Number(form.sale_price) : null,
      image_url: form.image_url || null,
      product_subtitle: form.product_subtitle || null,
      in_stock: form.in_stock,
    };
    if (form.mode === 'existing') {
      if (!form.product_id) { setError('Select a product to offer.'); return; }
      payload.product_id = Number(form.product_id);
    } else {
      if (!form.name.trim() || !form.base_price || form.stock_qty === '') { setError('Product name, base price and stock are required.'); return; }
      payload.new_product = {
        name: form.name.trim(),
        category: form.category,
        description: form.description || null,
        base_price: Number(form.base_price),
        stock_qty: Number(form.stock_qty),
        tax_percentage: Number(form.tax_percentage || 18),
        requires_prescription: form.requires_prescription,
        manufacturer: form.manufacturer || null,
      };
    }
    setSaving(true);
    try {
      if (editing) await api.patch(`/api/admin/offers/${editing.id}`, payload);
      else await api.post('/api/admin/offers', payload);
      setShowForm(false);
      load();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to save offer.');
    } finally { setSaving(false); }
  };

   const handleDelete = async (id) => {
    if (!window.confirm('Delete this offer?')) return;
    try { await api.delete(`/api/admin/offers/${id}`); load(); }
    catch (err) { alert(err.response?.data?.detail || 'Delete failed.'); }
  };

  const toggleActive = async (o) => {
    try {
      await api.patch(`/api/admin/offers/${o.id}`, { in_stock: !o.in_stock });
      load();
    } catch (err) {
      alert(err.response?.data?.detail || 'Update failed.');
    }
  };

  if (loading) return (
    <div className="flex-grow flex items-center justify-center">
      <span className="material-symbols-outlined animate-spin text-primary text-4xl">progress_activity</span>
    </div>
  );

  return (
    <div className="flex-grow w-full max-w-app mx-auto px-4 md:px-12 py-6 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-on-surface">Offers</h1>
          <p className="text-on-surface-variant mt-1">Manage promotional offers and run discounts on existing or new products.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => openAdd('existing')} className="bg-secondary text-on-secondary px-4 py-2.5 rounded-lg text-sm font-semibold hover:opacity-90 transition-colors flex items-center gap-2 shadow-level-1">
            <span className="material-symbols-outlined text-base">link</span> Offer Existing Product
          </button>
          <button onClick={() => openAdd('new')} className="bg-primary text-on-primary px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-primary-container hover:text-on-primary-container transition-colors flex items-center gap-2 shadow-level-1">
            <span className="material-symbols-outlined text-base">add_box</span> New Product + Offer
          </button>
        </div>
      </header>

      {/* Global Promo / Coupon (configurable, applies to the whole cart) */}
      <div className="bg-surface-container-lowest rounded-xl shadow-level-1 border border-outline-variant/30 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-bold text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">sell</span> Global Coupon Code
            </h2>
            <p className="text-sm text-on-surface-variant mt-0.5">One coupon for your whole store — applied to non-offer items at checkout.</p>
          </div>
          <label className="flex items-center gap-2 text-sm text-on-surface">
            <input type="checkbox" checked={promo.active} onChange={(e) => setPromo((p) => ({ ...p, active: e.target.checked }))} className="rounded border-outline-variant text-primary w-5 h-5" />
            {promo.active ? 'Active' : 'Inactive'}
          </label>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide block mb-1">Coupon Code *</label>
            <input value={promo.code} onChange={(e) => setPromo((p) => ({ ...p, code: e.target.value }))} placeholder="e.g. MEDCUBE20" className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-2.5 text-sm text-on-surface focus:border-primary outline-none uppercase" />
          </div>
          <div>
            <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide block mb-1">Discount % *</label>
            <input type="number" min="0" max="100" value={promo.discount_pct} onChange={(e) => setPromo((p) => ({ ...p, discount_pct: e.target.value }))} placeholder="e.g. 20" className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-2.5 text-sm text-on-surface focus:border-primary outline-none" />
          </div>
        </div>
        <div className="flex justify-end mt-4">
          <button onClick={savePromo} disabled={promoSaving} className="bg-primary text-on-primary px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-primary-container hover:text-on-primary-container transition-colors disabled:opacity-60 flex items-center gap-2">
            <span className="material-symbols-outlined text-base">{promoSaving ? 'progress_activity' : 'save'}</span>{promoSaving ? 'Saving…' : 'Save Coupon'}
          </button>
        </div>
      </div>

      {offers.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-on-surface-variant">
          <span className="material-symbols-outlined text-6xl mb-3">sell</span>
          <p className="font-semibold">No offers created yet.</p>
        </div>
      ) : (
        <div className="bg-surface-container-lowest rounded-xl shadow-level-1 border border-outline-variant/30 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-on-surface-variant border-b border-outline-variant bg-surface-container-low">
                <th className="py-3 px-4 font-semibold">Product</th>
                <th className="py-3 px-4 font-semibold">Category</th>
                <th className="py-3 px-4 font-semibold">Discount</th>
                <th className="py-3 px-4 font-semibold">Price</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {offers.map((o) => (
                <tr key={o.id} className="border-b border-outline-variant/20 hover:bg-surface-container transition-colors">
                  <td className="py-3 px-4">
                    <p className="font-medium text-on-surface">{o.product_name}</p>
                    <p className="text-xs text-on-surface-variant">{o.title}</p>
                  </td>
                  <td className="py-3 px-4 text-on-surface-variant">{o.category}</td>
                  <td className="py-3 px-4 text-secondary font-semibold">{o.discount_pct != null ? `${o.discount_pct}%` : '—'}</td>
                  <td className="py-3 px-4 text-on-surface">
                    {o.original_price != null && <span className="text-xs text-outline line-through mr-1">₹{o.original_price.toFixed(2)}</span>}
                    <span className="font-semibold text-primary">₹{o.sale_price?.toFixed(2) ?? '–'}</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${o.in_stock ? 'bg-secondary-container text-on-secondary-container' : 'bg-error-container text-on-error-container'}`}>
                      {o.in_stock ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex justify-end gap-2">
                       <button onClick={() => openEdit(o)} className="p-2 rounded-lg text-primary hover:bg-surface-container-high transition-colors" title="Edit">
                        <span className="material-symbols-outlined text-base">edit</span>
                      </button>
                      <button onClick={() => toggleActive(o)} className="p-2 rounded-lg text-on-surface-variant hover:bg-surface-container-high transition-colors" title={o.in_stock ? 'Deactivate' : 'Activate'}>
                        <span className="material-symbols-outlined text-base">{o.in_stock ? 'visibility' : 'visibility_off'}</span>
                      </button>
                      <button onClick={() => handleDelete(o.id)} className="p-2 rounded-lg text-error hover:bg-error-container transition-colors" title="Delete">
                        <span className="material-symbols-outlined text-base">delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Form modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="bg-surface-container-lowest rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-on-surface">{editing ? 'Edit Offer' : 'Create Offer'}</h2>
              <button onClick={() => setShowForm(false)} className="p-1 rounded-full hover:bg-surface-container"><span className="material-symbols-outlined">close</span></button>
            </div>

            {error && <div className="bg-error-container text-on-error-container px-4 py-2.5 rounded-lg text-sm font-semibold mb-4">{error}</div>}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex gap-2">
                {['existing', 'new'].map((m) => (
                  <button type="button" key={m} onClick={() => set('mode', m)}
                    className={`flex-1 py-2 rounded-lg text-sm font-semibold border ${form.mode === m ? 'border-primary bg-surface-container text-primary' : 'border-outline-variant text-on-surface-variant'}`}>
                    {m === 'existing' ? 'Offer Existing Product' : 'New Product + Offer'}
                  </button>
                ))}
              </div>

              {form.mode === 'existing' ? (
                <div>
                  <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide block mb-1">Select Product *</label>
                  <select value={form.product_id} onChange={(e) => set('product_id', e.target.value)} className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-2.5 text-sm text-on-surface focus:border-primary outline-none">
                    <option value="">— Choose a product —</option>
                    {medicines.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.category})</option>)}
                  </select>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2"><label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide block mb-1">Product Name *</label>
                    <input value={form.name} onChange={(e) => set('name', e.target.value)} className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-2.5 text-sm text-on-surface focus:border-primary outline-none" /></div>
                  <div><label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide block mb-1">Category *</label>
                    <select value={form.category} onChange={(e) => set('category', e.target.value)} className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-2.5 text-sm text-on-surface focus:border-primary outline-none">
                      {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
                  <div><label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide block mb-1">Manufacturer</label>
                    <input value={form.manufacturer} onChange={(e) => set('manufacturer', e.target.value)} className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-2.5 text-sm text-on-surface focus:border-primary outline-none" /></div>
                  <div><label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide block mb-1">Base Price ₹ *</label>
                    <input type="number" min="0" value={form.base_price} onChange={(e) => set('base_price', e.target.value)} className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-2.5 text-sm text-on-surface focus:border-primary outline-none" /></div>
                  <div><label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide block mb-1">Stock Qty *</label>
                    <input type="number" min="0" value={form.stock_qty} onChange={(e) => set('stock_qty', e.target.value)} className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-2.5 text-sm text-on-surface focus:border-primary outline-none" /></div>
                  <div><label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide block mb-1">Tax %</label>
                    <input type="number" min="0" value={form.tax_percentage} onChange={(e) => set('tax_percentage', e.target.value)} className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-2.5 text-sm text-on-surface focus:border-primary outline-none" /></div>
                  <label className="flex items-center gap-2 text-sm text-on-surface"><input type="checkbox" checked={form.requires_prescription} onChange={(e) => set('requires_prescription', e.target.checked)} className="rounded border-outline-variant text-primary" /> Requires prescription</label>
                </div>
              )}

              <div className="border-t border-outline-variant pt-4 grid grid-cols-2 gap-3">
                <div className="col-span-2"><label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide block mb-1">Offer Title *</label>
                  <input value={form.title} onChange={(e) => set('title', e.target.value)} className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-2.5 text-sm text-on-surface focus:border-primary outline-none" /></div>
                <div><label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide block mb-1">Discount %</label>
                  <input type="number" min="0" value={form.discount_pct} onChange={(e) => set('discount_pct', e.target.value)} className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-2.5 text-sm text-on-surface focus:border-primary outline-none" placeholder="20" /></div>
                <div><label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide block mb-1">Sale Price ₹ (optional)</label>
                  <input type="number" min="0" value={form.sale_price} onChange={(e) => set('sale_price', e.target.value)} className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-2.5 text-sm text-on-surface focus:border-primary outline-none" placeholder="auto from discount" /></div>
                <div><label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide block mb-1">Offer Type</label>
                  <select value={form.offer_type} onChange={(e) => set('offer_type', e.target.value)} className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-2.5 text-sm text-on-surface focus:border-primary outline-none">
                    <option value="percent">Percent</option><option value="bogo">BOGO</option><option value="bundle">Bundle</option></select></div>
                <div className="col-span-2"><label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide block mb-1">Subtitle</label>
                  <input value={form.product_subtitle} onChange={(e) => set('product_subtitle', e.target.value)} className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-2.5 text-sm text-on-surface focus:border-primary outline-none" /></div>
                <div className="col-span-2"><label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide block mb-1">Image URL</label>
                  <input value={form.image_url} onChange={(e) => set('image_url', e.target.value)} className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-2.5 text-sm text-on-surface focus:border-primary outline-none" /></div>
                <label className="flex items-center gap-2 text-sm text-on-surface col-span-2"><input type="checkbox" checked={form.in_stock} onChange={(e) => set('in_stock', e.target.checked)} className="rounded border-outline-variant text-primary" /> Active (visible to customers)</label>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2.5 rounded-lg border border-outline-variant text-on-surface font-semibold hover:bg-surface-container transition-colors">Cancel</button>
                <button type="submit" disabled={saving} className="bg-primary text-on-primary px-6 py-2.5 rounded-lg text-sm font-semibold hover:bg-primary-container hover:text-on-primary-container transition-colors disabled:opacity-60 flex items-center gap-2">
                  <span className="material-symbols-outlined text-base">{saving ? 'progress_activity' : 'save'}</span>{saving ? 'Saving…' : 'Save Offer'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
