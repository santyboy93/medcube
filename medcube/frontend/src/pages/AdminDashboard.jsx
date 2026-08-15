import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { PieChart, BarChart } from '../components/Charts';
import { showToast } from '../utils/toast';

const STATUS_LABELS = {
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
const statusLabel = (s) => STATUS_LABELS[s] || s;

const KPI = ({ icon, label, value, tint, onClick, filter }) => {
  const Wrapper = onClick ? 'button' : 'div';
  return (
    <Wrapper
      {...(onClick ? { onClick: () => onClick(filter), type: 'button', className: "text-left bg-surface-container-lowest rounded-xl shadow-level-1 border border-outline-variant/30 p-4 flex items-center gap-4 hover:border-primary hover:shadow-level-2 transition-all w-full" } : { className: "bg-surface-container-lowest rounded-xl shadow-level-1 border border-outline-variant/30 p-4 flex items-center gap-4" })}
    >
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${tint}`}>
        <span className="material-symbols-outlined text-2xl">{icon}</span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-on-surface-variant">{label}</p>
        <p className="text-2xl font-bold text-on-surface truncate">{value}</p>
      </div>
      {onClick && <span className="material-symbols-outlined text-on-surface-variant">chevron_right</span>}
    </Wrapper>
  );
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showMaintenance, setShowMaintenance] = useState(false);
  const [maintenanceForm, setMaintenanceForm] = useState({ title: 'Scheduled Maintenance', message: '' });
  const [sendingNotice, setSendingNotice] = useState(false);

  useEffect(() => {
    setLoading(true);
    api.get('/api/admin/dashboard')
      .then((r) => setData(r.data))
      .catch((e) => setError(e.response?.data?.detail || 'Failed to load dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex-grow flex items-center justify-center">
      <span className="material-symbols-outlined animate-spin text-primary text-4xl">progress_activity</span>
    </div>
  );

  if (error) return (
    <div className="flex-grow flex flex-col items-center justify-center gap-3 py-20 text-on-surface-variant">
      <span className="material-symbols-outlined text-5xl text-error">block</span>
      <p className="font-semibold">{error}</p>
    </div>
  );

  const pieData = data.status_breakdown.map((s) => ({ label: statusLabel(s.status), value: s.count }));
  const barData = data.category_sales.length
    ? data.category_sales.slice(0, 6).map((c) => ({ label: c.category, value: c.revenue }))
    : [{ label: 'No sales yet', value: 0 }];

  const goOrders = (f) => navigate(f ? `/admin/orders?filter=${f}` : '/admin/orders');
  const goInventory = (filter) => navigate(filter ? `/admin/inventory?filter=${filter}` : '/admin/inventory');
  const goCustomers = () => navigate('/admin/customers');

  const sendMaintenanceNotice = async () => {
    if (!maintenanceForm.message.trim()) {
      showToast('Please enter a maintenance message.', 'error');
      return;
    }
    setSendingNotice(true);
    try {
      await api.post('/api/admin/maintenance-notice', maintenanceForm);
      showToast('Maintenance notice sent to all users.', 'success');
      setShowMaintenance(false);
      setMaintenanceForm({ title: 'Scheduled Maintenance', message: '' });
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to send notice.', 'error');
    } finally {
      setSendingNotice(false);
    }
  };

  return (
    <div className="flex-grow w-full max-w-app mx-auto px-4 md:px-12 py-6 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-on-surface">Admin Dashboard</h1>
          <p className="text-on-surface-variant mt-1">Operations overview, inventory health and revenue insights.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowMaintenance(true)}
            className="bg-surface-container-high text-on-surface px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-surface-container transition-colors flex items-center gap-2 shadow-level-1"
          >
            <span className="material-symbols-outlined text-base">build</span>
            Maintenance Notice
          </button>
          <button
            onClick={() => navigate('/admin/products')}
            className="bg-primary text-on-primary px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-primary-container hover:text-on-primary-container transition-colors flex items-center gap-2 shadow-level-1"
          >
            <span className="material-symbols-outlined text-base">add_box</span>
            Add Product
          </button>
        </div>
      </header>

      {/* KPI Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPI icon="payments" label="Earned Revenue" value={`₹${data.total_revenue.toLocaleString()}`} tint="bg-primary-container text-on-primary-container" onClick={goOrders} filter="revenue" />
        <KPI icon="receipt_long" label="Pending Orders" value={data.pending_orders} tint="bg-warning-container text-on-warning-container" onClick={goOrders} filter="pending" />
        <KPI icon="local_shipping" label="Delivered" value={data.delivered_orders} tint="bg-secondary-container text-on-secondary-container" onClick={goOrders} filter="delivered" />
        <KPI icon="inventory_2" label="Out of Stock" value={data.out_of_stock_count} tint="bg-error-container text-on-error-container" onClick={goInventory} filter="out_of_stock" />
        <KPI icon="group" label="Customers" value={data.customers_count} tint="bg-tertiary-container text-on-tertiary-container" onClick={goCustomers} />
        <KPI icon="cancel" label="Cancelled" value={data.cancelled_orders} tint="bg-surface-container-high text-on-surface-variant" onClick={goOrders} filter="cancelled" />
        <KPI icon="warning" label="Low Stock" value={data.low_stock_count} tint="bg-warning-container text-on-warning-container" onClick={goInventory} filter="low_stock" />
        <KPI icon="shopping_cart" label="Total Orders" value={data.total_orders} tint="bg-primary-container text-on-primary-container" onClick={goOrders} filter="all" />
      </section>

      {/* Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-surface-container-lowest rounded-xl shadow-level-1 border border-outline-variant/30 p-5">
          <h2 className="text-lg font-bold text-on-surface mb-4">Order Status Distribution</h2>
          <PieChart data={pieData} />
        </div>
        <div className="bg-surface-container-lowest rounded-xl shadow-level-1 border border-outline-variant/30 p-5">
          <h2 className="text-lg font-bold text-on-surface mb-4">Revenue by Category</h2>
          <BarChart data={barData} />
        </div>
      </section>

      {/* Out of stock table */}
      <section className="bg-surface-container-lowest rounded-xl shadow-level-1 border border-outline-variant/30 p-5">
        <h2 className="text-lg font-bold text-on-surface mb-4 flex items-center gap-2">
          <span className="material-symbols-outlined text-error">inventory_2</span>
          Out-of-Stock Items
        </h2>
        {data.out_of_stock_items.length === 0 ? (
          <p className="text-sm text-on-surface-variant">All products are in stock. 🎉</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-on-surface-variant border-b border-outline-variant">
                  <th className="py-2 pr-4 font-semibold">Product</th>
                  <th className="py-2 pr-4 font-semibold">Category</th>
                  <th className="py-2 pr-4 font-semibold">Price</th>
                  <th className="py-2 font-semibold">Stock</th>
                </tr>
              </thead>
              <tbody>
                {data.out_of_stock_items.map((m) => (
                  <tr key={m.id} className="border-b border-outline-variant/20">
                    <td className="py-2 pr-4 font-medium text-on-surface">{m.name}</td>
                    <td className="py-2 pr-4 text-on-surface-variant">{m.category}</td>
                    <td className="py-2 pr-4 text-on-surface-variant">₹{m.base_price.toFixed(2)}</td>
                    <td className="py-2"><span className="text-error font-semibold">0</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Delivery tracking / recent orders */}
      <section className="bg-surface-container-lowest rounded-xl shadow-level-1 border border-outline-variant/30 p-5">
        <h2 className="text-lg font-bold text-on-surface mb-4 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">local_shipping</span>
          Delivery Tracking (Recent Orders)
        </h2>
        {data.recent_orders.length === 0 ? (
          <p className="text-sm text-on-surface-variant">No orders placed yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data.recent_orders.map((o) => (
              <button
                key={o.id}
                onClick={() => navigate(`/admin/orders?order=${o.id}`)}
                className="text-left rounded-xl border border-outline-variant bg-surface-container-lowest p-3 hover:bg-surface-container transition-colors flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-on-surface">#{o.tracking_id}</p>
                  <p className="text-xs text-on-surface-variant">{new Date(o.created_at).toLocaleDateString()}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-primary">₹{o.total_amount.toFixed(2)}</p>
                  <p className="text-xs text-on-surface-variant capitalize">{statusLabel(o.status)}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Maintenance Notice Modal */}
      {showMaintenance && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowMaintenance(false)}>
          <div className="bg-surface-container-lowest rounded-2xl shadow-2xl w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">build</span>
                Send Maintenance Notice
              </h2>
              <button onClick={() => setShowMaintenance(false)} className="p-1 rounded-full hover:bg-surface-container">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <p className="text-sm text-on-surface-variant mb-4">This will send a notification to all users about scheduled maintenance.</p>
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide">Title</label>
                <input
                  value={maintenanceForm.title}
                  onChange={(e) => setMaintenanceForm({ ...maintenanceForm, title: e.target.value })}
                  className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-2.5 text-sm text-on-surface focus:border-primary outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide">Message *</label>
                <textarea
                  rows={3}
                  value={maintenanceForm.message}
                  onChange={(e) => setMaintenanceForm({ ...maintenanceForm, message: e.target.value })}
                  placeholder="e.g. Scheduled maintenance on Sunday 2am-4am IST..."
                  className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-2.5 text-sm text-on-surface focus:border-primary outline-none resize-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-5">
              <button onClick={() => setShowMaintenance(false)} className="px-4 py-2 rounded-lg border border-outline-variant text-on-surface font-semibold hover:bg-surface-container transition-colors text-sm">
                Cancel
              </button>
              <button
                onClick={sendMaintenanceNotice}
                disabled={sendingNotice || !maintenanceForm.message.trim()}
                className="bg-primary text-on-primary px-5 py-2 rounded-lg text-sm font-semibold hover:bg-primary-container hover:text-on-primary-container transition-colors disabled:opacity-60 flex items-center gap-2"
              >
                {sendingNotice ? <span className="material-symbols-outlined animate-spin text-base">progress_activity</span> : <span className="material-symbols-outlined text-base">send</span>}
                {sendingNotice ? 'Sending...' : 'Send Notice'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
