import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/client';
import { showToast } from '../utils/toast';

const STATUS_FLOW = ['accepted', 'approved', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'refund_requested', 'refunded', 'returned'];
const STATUS_ORDER = ['accepted', 'approved', 'shipped', 'out_for_delivery', 'delivered', 'refund_requested', 'refunded', 'returned', 'cancelled'];

const LOCKED = ['delivered', 'cancelled', 'refunded', 'returned'];
const isLocked = (s) => LOCKED.includes(s);

const orderStatusColor = (status) => {
  const colors = {
    accepted: 'text-primary', approved: 'text-primary', shipped: 'text-primary', out_for_delivery: 'text-primary',
    delivered: 'text-success', cancelled: 'text-error', refund_requested: 'text-warning', refunded: 'text-warning', returned: 'text-on-error',
  };
  return colors[status] || 'text-on-surface-variant';
};
const orderStatusLabel = (status) => {
  const labels = {
    accepted: 'Processing', approved: 'Approved', shipped: 'Shipped', out_for_delivery: 'Out for Delivery',
    delivered: 'Delivered', cancelled: 'Cancelled', refund_requested: 'Refund Requested', refunded: 'Refunded', returned: 'Returned',
  };
  return labels[status] || status;
};

const FILTERS = [
  { value: 'all', label: 'All Orders' },
  { value: 'revenue', label: 'Revenue (All Non-Cancelled)', match: ['accepted', 'approved', 'shipped', 'out_for_delivery', 'delivered'] },
  { value: 'pending', label: 'Pending', match: ['accepted', 'approved', 'shipped', 'out_for_delivery'] },
  { value: 'completed', label: 'Completed', match: ['delivered'] },
  { value: 'delivered', label: 'Delivered', match: ['delivered'] },
  { value: 'cancelled', label: 'Cancelled', match: ['cancelled'] },
  { value: 'refund_requested', label: 'Refund Requested', match: ['refund_requested'] },
  { value: 'refunded', label: 'Refunded', match: ['refunded'] },
  { value: 'returned', label: 'Returned', match: ['returned'] },
];

export default function AdminOrders() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [drafts, setDrafts] = useState({});
  const [filter, setFilter] = useState(searchParams.get('filter') || 'all');
  const [sort, setSort] = useState('newest');
  const focusOrderId = searchParams.get('order') ? Number(searchParams.get('order')) : null;
  const focusedOrder = focusOrderId ? orders.find((o) => o.id === focusOrderId) : null;

  const load = () => {
    setLoading(true);
    api.get('/api/admin/orders')
      .then((r) => setOrders(r.data))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const changeStatus = async (id) => {
    const next = drafts[id];
    if (!next) return;
    setBusyId(id);
    try {
      await api.patch(`/api/admin/orders/${id}/status`, { status: next });
      setDrafts((d) => { const n = { ...d }; delete n[id]; return n; });
      load();
    } catch (e) {
      showToast(e.response?.data?.detail || 'We couldn’t update the order status. Please try again.', 'error');
    } finally { setBusyId(null); }
  };

  const onFilter = (v) => {
    setFilter(v);
    if (v === 'all') setSearchParams({});
    else setSearchParams({ filter: v });
  };

  const visible = orders
    .filter((o) => {
      if (filter === 'all') return true;
      const f = FILTERS.find((x) => x.value === filter);
      return f?.match?.includes(o.status);
    })
    .sort((a, b) => {
      if (sort === 'newest') return new Date(b.created_at) - new Date(a.created_at);
      if (sort === 'oldest') return new Date(a.created_at) - new Date(b.created_at);
      if (sort === 'total_desc') return b.total_amount - a.total_amount;
      if (sort === 'total_asc') return a.total_amount - b.total_amount;
      if (sort === 'status') return STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status);
      return 0;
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
          <h1 className="text-3xl font-bold text-on-surface">Order Management</h1>
          <p className="text-on-surface-variant mt-1">View incoming orders, filter/sort, and update fulfillment status.</p>
        </div>
        {filter !== 'all' && (
          <button onClick={() => onFilter('all')} className="text-primary text-sm font-semibold hover:underline flex items-center gap-1">
            <span className="material-symbols-outlined text-base">close</span> Clear filter
          </button>
        )}
      </header>

      {/* Focused order detail (opened from dashboard / Details) */}
      {focusedOrder && (
        <div className="bg-surface-container-lowest rounded-xl shadow-level-2 border-2 border-primary/40 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-on-surface">Order #{focusedOrder.tracking_id}</h2>
              <p className="text-xs text-on-surface-variant">{focusedOrder.customer_email || 'Customer'} · {new Date(focusedOrder.created_at).toLocaleString()}</p>
            </div>
            <span className={`text-sm font-semibold capitalize ${orderStatusColor(focusedOrder.status)}`}>{orderStatusLabel(focusedOrder.status)}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Patient</p>
              <p className="text-sm text-on-surface">{focusedOrder.patient?.patient_name || '—'}{focusedOrder.patient?.age ? ` (${focusedOrder.patient.age})` : ''}</p>
              {focusedOrder.patient?.doctor_name && <p className="text-xs text-on-surface-variant">Dr. {focusedOrder.patient.doctor_name}</p>}
              {focusedOrder.patient?.hospital_name && <p className="text-xs text-on-surface-variant">{focusedOrder.patient.hospital_name}</p>}
            </div>
            <div className="space-y-1">
              <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Delivery Address</p>
              <p className="text-sm text-on-surface">{focusedOrder.delivery?.full_address || '—'}</p>
              {(focusedOrder.delivery?.city || focusedOrder.delivery?.pincode) && (
                <p className="text-xs text-on-surface-variant">{focusedOrder.delivery.city}{focusedOrder.delivery.pincode ? ` — ${focusedOrder.delivery.pincode}` : ''}</p>
              )}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider mb-1">Items</p>
            <ul className="divide-y divide-outline-variant/20 border border-outline-variant/30 rounded-lg">
              {focusedOrder.items?.map((it, i) => (
                <li key={i} className="py-2 px-3 flex justify-between gap-2 text-sm">
                  <span className="truncate">{it.medicine?.name ?? 'Medicine'} ×{it.quantity}</span>
                  <span className="whitespace-nowrap">₹{it.total_price?.toFixed(2)}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-outline-variant/30">
            <p className="text-lg font-bold text-on-surface">Total: ₹{focusedOrder.total_amount?.toFixed(2)}</p>
            <button onClick={() => { const p = new URLSearchParams(searchParams); p.delete('order'); setSearchParams(p); }} className="text-primary text-sm font-semibold hover:underline flex items-center gap-1">
              <span className="material-symbols-outlined text-base">arrow_back</span> Back to all orders
            </button>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <select value={filter} onChange={(e) => onFilter(e.target.value)} className="bg-surface-container-lowest border border-outline-variant rounded-lg px-3 py-2 text-sm text-on-surface focus:border-primary outline-none">
          {FILTERS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="bg-surface-container-lowest border border-outline-variant rounded-lg px-3 py-2 text-sm text-on-surface focus:border-primary outline-none">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="total_desc">Total: High to Low</option>
          <option value="total_asc">Total: Low to High</option>
          <option value="status">By status</option>
        </select>
        <span className="text-sm text-on-surface-variant">{visible.length} order(s)</span>
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-on-surface-variant">
          <span className="material-symbols-outlined text-6xl mb-3">receipt_long</span>
          <p className="font-semibold">No orders match this filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {visible.map((o) => {
            const locked = isLocked(o.status);
            const draft = drafts[o.id] ?? o.status;
            return (
              <div key={o.id} className="bg-surface-container-lowest rounded-xl shadow-level-1 border border-outline-variant/30 p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-on-surface">#{o.tracking_id}</p>
                    <p className="text-xs text-on-surface-variant">{o.customer_email || 'Customer'}</p>
                  </div>
                  <span className={`text-sm font-semibold capitalize ${orderStatusColor(o.status)}`}>{orderStatusLabel(o.status)}</span>
                </div>

                <div className="text-xs text-on-surface-variant">
                  {new Date(o.created_at).toLocaleString()} · ₹{o.total_amount?.toFixed(2)} · {o.items?.length || 0} item(s)
                </div>

                <ul className="text-sm text-on-surface divide-y divide-outline-variant/20 max-h-32 overflow-y-auto">
                  {o.items?.map((it, i) => (
                    <li key={i} className="py-1 flex justify-between gap-2">
                      <span className="truncate">{it.medicine?.name ?? 'Medicine'} ×{it.quantity}</span>
                      <span className="whitespace-nowrap">₹{it.total_price?.toFixed(2)}</span>
                    </li>
                  ))}
                </ul>

                {locked ? (
                  <div className="flex items-center justify-between pt-2 border-t border-outline-variant/30 text-sm">
                    <span className="text-on-surface-variant flex items-center gap-1">
                      <span className="material-symbols-outlined text-base">lock</span>
                      Read-only
                      {o.status === 'delivered' && ' — completed'}
                      {o.status === 'cancelled' && ' — cancelled'}
                      {(o.status === 'refunded' || o.status === 'returned') && ' — finalized'}
                    </span>
                    <button onClick={() => setSearchParams({ order: String(o.id) })} className="text-primary font-semibold hover:underline whitespace-nowrap">Details</button>
                  </div>
                ) : (
                  <div className="flex items-end gap-2 pt-2 border-t border-outline-variant/30">
                    <div className="flex-grow">
                      <label className="text-[10px] text-on-surface-variant font-semibold uppercase">Change Status</label>
                      <select
                        value={draft}
                        disabled={busyId === o.id}
                        onChange={(e) => setDrafts((d) => ({ ...d, [o.id]: e.target.value }))}
                        className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-2 py-1.5 text-sm text-on-surface focus:border-primary outline-none disabled:opacity-60"
                      >
                        {STATUS_FLOW.map((s) => (
                          <option key={s} value={s}>{orderStatusLabel(s)}</option>
                        ))}
                      </select>
                    </div>
                    <button
                      onClick={() => changeStatus(o.id)}
                      disabled={busyId === o.id || draft === o.status}
                      className="bg-primary text-on-primary px-4 py-2 rounded-lg text-sm font-semibold hover:bg-primary-container hover:text-on-primary-container transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-base">sync</span>
                      Update
                    </button>
                    <button onClick={() => setSearchParams({ order: String(o.id) })} className="text-primary text-sm font-semibold hover:underline whitespace-nowrap">Details</button>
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
