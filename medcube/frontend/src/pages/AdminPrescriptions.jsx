import { useEffect, useState } from 'react';
import api from '../api/client';
import { showToast } from '../utils/toast';

const STATUS_STYLE = {
  pending:   { label: 'Pending Review',  cls: 'bg-surface-container-high text-on-surface-variant' },
  approved:  { label: 'Approved',        cls: 'bg-secondary-container text-on-secondary-container' },
  rejected:  { label: 'Rejected',        cls: 'bg-error-container text-on-error-container' },
  paid:      { label: 'Paid',            cls: 'bg-primary-container text-on-primary-container' },
  valid:     { label: 'Valid',           cls: 'bg-secondary-container text-on-secondary-container' },
  expired:   { label: 'Expired',         cls: 'bg-error-container text-on-error-container' },
};

export default function AdminPrescriptions() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [expandedId, setExpandedId] = useState(null);
  const [medicines, setMedicines] = useState([]);
  const [addingToId, setAddingToId] = useState(null);
  const [itemForm, setItemForm] = useState({ medicine_id: '', quantity: 1, unit_price: '' });

  const load = () => {
    setLoading(true);
    api.get('/api/admin/prescriptions')
      .then((r) => setPrescriptions(r.data))
      .finally(() => setLoading(false));
  };

  const loadMedicines = () => {
    api.get('/api/medicines?limit=100').then((r) => setMedicines(r.data));
  };

  useEffect(() => { load(); loadMedicines(); }, []);

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/api/admin/prescriptions/${id}`, { status });
      showToast(`Prescription ${status}.`, 'success');
      load();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to update.', 'error');
    }
  };

  const addItem = async (id) => {
    if (!itemForm.medicine_id || !itemForm.unit_price) {
      showToast('Select a medicine and set a price.', 'error');
      return;
    }
    try {
      await api.post(`/api/admin/prescriptions/${id}/items`, {
        medicine_id: parseInt(itemForm.medicine_id),
        quantity: parseInt(itemForm.quantity) || 1,
        unit_price: parseFloat(itemForm.unit_price),
      });
      showToast('Item added to prescription.', 'success');
      setItemForm({ medicine_id: '', quantity: 1, unit_price: '' });
      setAddingToId(null);
      load();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to add item.', 'error');
    }
  };

  const removeItem = async (prescriptionId, itemId) => {
    try {
      await api.delete(`/api/admin/prescriptions/${prescriptionId}/items/${itemId}`);
      showToast('Item removed.', 'success');
      load();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to remove item.', 'error');
    }
  };

  const filtered = prescriptions.filter((p) => {
    if (filter === 'all') return true;
    return p.status === filter;
  });

  if (loading) return (
    <div className="flex-grow flex items-center justify-center">
      <span className="material-symbols-outlined animate-spin text-primary text-4xl">progress_activity</span>
    </div>
  );

  return (
    <div className="flex-grow w-full max-w-app mx-auto px-4 md:px-12 py-6 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-on-surface">Prescription Management</h1>
          <p className="text-on-surface-variant mt-1">Review uploaded prescriptions, add items, and notify customers for payment.</p>
        </div>
        {filter !== 'all' && (
          <button onClick={() => setFilter('all')} className="text-primary text-sm font-semibold hover:underline flex items-center gap-1">
            <span className="material-symbols-outlined text-base">close</span> Clear filter
          </button>
        )}
      </header>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        {['all', 'pending', 'approved', 'rejected', 'paid'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              filter === f ? 'bg-primary text-on-primary' : 'bg-surface-container-high text-on-surface-variant hover:bg-surface-container-highest'
            }`}
          >
            {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}
            {f !== 'all' && (
              <span className="ml-1.5 bg-white/20 px-1.5 py-0.5 rounded-full text-xs">
                {prescriptions.filter((p) => p.status === f).length}
              </span>
            )}
          </button>
        ))}
        <span className="text-sm text-on-surface-variant ml-auto">{filtered.length} prescription(s)</span>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-on-surface-variant">
          <span className="material-symbols-outlined text-6xl mb-3">description</span>
          <p className="font-semibold">No prescriptions match this filter.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((p) => {
            const s = STATUS_STYLE[p.status] || STATUS_STYLE.pending;
            const isExpanded = expandedId === p.id;
            return (
              <div key={p.id} className="bg-surface-container-lowest rounded-xl shadow-level-1 border border-outline-variant/30 overflow-hidden">
                {/* Header row */}
                <div className="p-5 flex flex-col md:flex-row md:items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="text-lg font-bold text-on-surface truncate">{p.medicine_name}</h3>
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full whitespace-nowrap ${s.cls}`}>{s.label}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-on-surface-variant">
                      {p.user_name && <span className="flex items-center gap-1"><span className="material-symbols-outlined text-base">person</span>{p.user_name}</span>}
                      {p.user_email && <span className="flex items-center gap-1"><span className="material-symbols-outlined text-base">email</span>{p.user_email}</span>}
                      {p.doctor_name && <span className="flex items-center gap-1"><span className="material-symbols-outlined text-base">medical_services</span>Dr. {p.doctor_name}</span>}
                      <span className="flex items-center gap-1"><span className="material-symbols-outlined text-base">calendar_today</span>{new Date(p.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                      {p.total_amount > 0 && <span className="font-semibold text-on-surface">Total: ₹{p.total_amount.toFixed(2)}</span>}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => setExpandedId(isExpanded ? null : p.id)}
                      className="bg-surface-container-high text-on-surface px-3 py-2 rounded-lg text-sm font-semibold hover:bg-surface-container-highest transition-colors flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-base">{isExpanded ? 'expand_less' : 'expand_more'}</span>
                      {isExpanded ? 'Collapse' : 'Details'}
                    </button>
                    {p.status === 'pending' && (
                      <>
                        <button
                          onClick={() => updateStatus(p.id, 'approved')}
                          className="bg-secondary text-on-secondary px-3 py-2 rounded-lg text-sm font-semibold hover:bg-secondary-container hover:text-on-secondary-container transition-colors flex items-center gap-1"
                        >
                          <span className="material-symbols-outlined text-base">check</span> Approve
                        </button>
                        <button
                          onClick={() => updateStatus(p.id, 'rejected')}
                          className="bg-error text-on-error px-3 py-2 rounded-lg text-sm font-semibold hover:bg-error-container hover:text-on-error-container transition-colors flex items-center gap-1"
                        >
                          <span className="material-symbols-outlined text-base">close</span> Reject
                        </button>
                      </>
                    )}
                    {p.file_path && (
                      <a
                        href={`http://localhost:8001/${p.file_path}`}
                        target="_blank"
                        rel="noreferrer"
                        className="bg-surface-container-high text-primary px-3 py-2 rounded-lg text-sm font-semibold hover:bg-primary-container hover:text-on-primary-container transition-colors flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-base">visibility</span> View
                      </a>
                    )}
                  </div>
                </div>

                {/* Expanded detail */}
                {isExpanded && (
                  <div className="border-t border-outline-variant/30 bg-surface-container-low p-5 space-y-4">
                    {/* Items list */}
                    <div>
                      <h4 className="text-sm font-bold text-on-surface mb-2 flex items-center gap-1">
                        <span className="material-symbols-outlined text-base">inventory_2</span> Prescription Items
                      </h4>
                      {p.items && p.items.length > 0 ? (
                        <div className="bg-surface-container-lowest rounded-lg border border-outline-variant/30 divide-y divide-outline-variant/20">
                          {p.items.map((it) => (
                            <div key={it.id} className="flex items-center justify-between px-4 py-3">
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-on-surface truncate">{it.medicine?.name || `Medicine #${it.medicine_id}`}</p>
                                <p className="text-xs text-on-surface-variant">Qty: {it.quantity} × ₹{it.unit_price.toFixed(2)}</p>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="text-sm font-semibold text-on-surface">₹{it.total_price.toFixed(2)}</span>
                                <button
                                  onClick={() => removeItem(p.id, it.id)}
                                  className="text-on-surface-variant hover:text-error transition-colors"
                                  title="Remove item"
                                >
                                  <span className="material-symbols-outlined text-base">delete</span>
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-on-surface-variant">No items added yet. Add medicines below.</p>
                      )}
                    </div>

                    {/* Add item form */}
                    {p.status !== 'paid' && p.status !== 'approved' && (
                      <div className="bg-surface-container-lowest rounded-lg border border-outline-variant/30 p-4">
                        <h4 className="text-sm font-bold text-on-surface mb-3 flex items-center gap-1">
                          <span className="material-symbols-outlined text-base">add_circle</span> Add Medicine
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                          <div className="md:col-span-2">
                            <label className="text-xs text-on-surface-variant font-semibold">Medicine</label>
                            <select
                              value={itemForm.medicine_id}
                              onChange={(e) => {
                                const med = medicines.find((m) => m.id === parseInt(e.target.value));
                                setItemForm((f) => ({ ...f, medicine_id: e.target.value, unit_price: med ? med.base_price.toString() : f.unit_price }));
                              }}
                              className="w-full mt-1 bg-surface-container-lowest border border-outline-variant rounded-lg px-3 py-2 text-sm text-on-surface focus:border-primary outline-none"
                            >
                              <option value="">Select medicine...</option>
                              {medicines.map((m) => (
                                <option key={m.id} value={m.id}>{m.name} (₹{m.base_price})</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="text-xs text-on-surface-variant font-semibold">Qty</label>
                            <input
                              type="number"
                              min="1"
                              value={itemForm.quantity}
                              onChange={(e) => setItemForm((f) => ({ ...f, quantity: e.target.value }))}
                              className="w-full mt-1 bg-surface-container-lowest border border-outline-variant rounded-lg px-3 py-2 text-sm text-on-surface focus:border-primary outline-none"
                            />
                          </div>
                          <div className="flex gap-2">
                            <div className="flex-1">
                              <label className="text-xs text-on-surface-variant font-semibold">Price (₹)</label>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={itemForm.unit_price}
                                onChange={(e) => setItemForm((f) => ({ ...f, unit_price: e.target.value }))}
                                className="w-full mt-1 bg-surface-container-lowest border border-outline-variant rounded-lg px-3 py-2 text-sm text-on-surface focus:border-primary outline-none"
                              />
                            </div>
                            <button
                              onClick={() => addItem(p.id)}
                              className="mt-1 bg-primary text-on-primary px-4 py-2 rounded-lg text-sm font-semibold hover:bg-primary-container hover:text-on-primary-container transition-colors flex items-center gap-1"
                            >
                              <span className="material-symbols-outlined text-base">add</span> Add
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}