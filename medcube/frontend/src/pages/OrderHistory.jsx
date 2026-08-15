import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import MedCubeLogo from '../components/MedCubeLogo';

const STATUS_CONFIG = {
  delivered:        { label: 'Delivered',  color: 'bg-surface-container text-on-surface', icon: 'check_circle' },
  shipped:          { label: 'Shipped',    color: 'bg-secondary-container text-on-secondary-container', icon: 'local_shipping' },
  out_for_delivery: { label: 'Out for Delivery', color: 'bg-secondary-container text-on-secondary-container', icon: 'pedal_bike' },
  accepted:         { label: 'Processing', color: 'bg-surface-container-high text-primary', icon: 'pending' },
  approved:         { label: 'Approved',   color: 'bg-surface-container-high text-primary', icon: 'verified' },
  cancelled:        { label: 'Cancelled',  color: 'bg-error-container text-on-error-container', icon: 'cancel' },
};

const TABS = ['All Orders', 'Active', 'Completed', 'Cancelled'];
const TAB_STATUS = { Active: ['accepted', 'approved', 'shipped', 'out_for_delivery'], Completed: ['delivered'], Cancelled: ['cancelled'] };

export default function OrderHistory() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('All Orders');
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/api/orders').then((r) => setOrders(r.data)).finally(() => setLoading(false));
  }, []);

  const handleCancel = async (e, orderId) => {
    e.stopPropagation();
    if (!window.confirm('Cancel this order?')) return;
    try {
      await api.patch(`/api/orders/${orderId}/cancel`);
      setOrders((prev) => prev.map((o) => o.id === orderId ? { ...o, status: 'cancelled' } : o));
    } catch (err) {
      alert(err.response?.data?.detail || 'Could not cancel order.');
    }
  };

  const filtered = orders.filter((o) => {
    const matchesTab = activeTab === 'All Orders' || TAB_STATUS[activeTab]?.includes(o.status);
    const matchesSearch = !search || o.tracking_id.toLowerCase().includes(search.toLowerCase()) ||
      o.items.some((i) => i.medicine?.name?.toLowerCase().includes(search.toLowerCase()));
    return matchesTab && matchesSearch;
  });

  return (
    <div className="flex-grow w-full max-w-app mx-auto px-4 md:px-12 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-on-surface">Order History</h1>
          <p className="text-on-surface-variant mt-1">View and manage your recent orders and returns.</p>
        </div>
        <div className="w-full md:w-96 relative">
          <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-outline">search</span>
          <input
            className="w-full pl-12 pr-4 py-2.5 bg-surface-container-lowest border border-outline-variant rounded-full text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
            placeholder="Search by Order ID or Medicine..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto scrollbar-hide border-b border-surface-container-high">
        {TABS.map((tab) => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-4 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors ${
              activeTab === tab ? 'text-primary border-b-2 border-primary' : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container rounded-t-lg'
            }`}>
            {tab}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Orders List */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          {loading ? (
            [1, 2].map((i) => <div key={i} className="bg-surface-container-lowest rounded-xl p-5 border border-outline-variant animate-pulse h-48" />)
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-on-surface-variant bg-surface-container-lowest rounded-xl border border-outline-variant">
              <span className="material-symbols-outlined text-5xl mb-3">receipt_long</span>
              <p className="font-semibold">No orders found</p>
              <button onClick={() => navigate('/orders')} className="mt-3 text-primary text-sm font-semibold hover:underline">Shop Now</button>
            </div>
          ) : (
            filtered.map((order) => {
              const sc = STATUS_CONFIG[order.status] || STATUS_CONFIG.accepted;
              const mainItem = order.items[0];
              return (
                <div
                  key={order.id}
                  onClick={() => navigate(`/order-tracking/${order.id}`)}
                  className={`bg-surface-container-lowest rounded-xl p-5 border ${order.status === 'shipped' || order.status === 'out_for_delivery' ? 'border-primary-fixed-dim/40' : 'border-surface-container'} flex flex-col gap-3 shadow-level-1 hover:shadow-level-2 transition-shadow relative overflow-hidden cursor-pointer`}>
                  {(order.status === 'shipped' || order.status === 'out_for_delivery') && (
                    <div className="absolute top-0 left-0 w-full h-1 bg-primary" />
                  )}
                  <div className="flex justify-between items-start border-b border-surface-container-high pb-3">
                    <div>
                      <span className="text-xs text-on-surface-variant uppercase tracking-wider block mb-1">
                        Order Placed: {new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                      <span className="text-lg font-bold text-on-surface">{order.tracking_id}</span>
                    </div>
                    <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold ${sc.color}`}>
                      <span className="material-symbols-outlined text-sm">{sc.icon}</span>
                      {sc.label}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-4 py-1">
                    <div className="w-full sm:w-20 h-20 bg-surface-container-low rounded-lg flex items-center justify-center shrink-0 border border-surface-container overflow-hidden">
                      <MedCubeLogo size={36} />
                    </div>
                    <div className="flex-grow">
                      <h3 className="text-lg font-bold text-on-surface">{mainItem?.medicine?.name ?? 'Medicine Order'}</h3>
                      <p className="text-sm text-on-surface-variant mt-1">Quantity: {mainItem?.quantity ?? 1} {order.items.length > 1 ? `+ ${order.items.length - 1} more` : ''}</p>
                      {order.status === 'shipped' && (
                        <p className="text-sm text-secondary font-medium flex items-center gap-1 mt-1">
                          <span className="material-symbols-outlined text-base">schedule</span>
                          Expected delivery in 2-3 days
                        </p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xl font-bold text-on-surface">₹{order.total_amount?.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 justify-end border-t border-surface-container-high pt-3">
                    {order.status === 'delivered' && (
                      <button onClick={(e) => { e.stopPropagation(); navigate('/orders'); }} className="px-4 py-1.5 text-sm font-semibold text-primary border border-primary hover:bg-surface-container rounded-full transition-colors">Buy Again</button>
                    )}
                    {['accepted', 'approved'].includes(order.status) && (
                      <button onClick={(e) => handleCancel(e, order.id)} className="px-4 py-1.5 text-sm font-semibold text-error border border-error-container hover:bg-error-container rounded-full transition-colors">Cancel Order</button>
                    )}
                    <button onClick={(e) => { e.stopPropagation(); navigate(`/order-tracking/${order.id}`); }} className="px-4 py-1.5 text-sm font-semibold text-primary border border-primary hover:bg-surface-container rounded-full transition-colors">
                      View Details
                    </button>
                    {['shipped', 'out_for_delivery'].includes(order.status) && (
                      <button onClick={(e) => { e.stopPropagation(); navigate(`/order-tracking/${order.id}`); }} className="px-4 py-1.5 text-sm font-semibold bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container rounded-full transition-colors flex items-center gap-1">
                        <span className="material-symbols-outlined text-base">location_on</span>
                        Track Order
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Returns sidebar */}
        <div className="lg:col-span-1 bg-surface-bright rounded-xl p-5 border border-surface-container-high shadow-level-1 sticky top-24">
          <h2 className="text-xl font-bold text-on-surface mb-4 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">assignment_return</span>
            Active Returns
          </h2>
          <div className="text-center py-6 text-on-surface-variant">
            <span className="material-symbols-outlined text-4xl mb-2">assignment_return</span>
            <p className="text-sm">No active returns</p>
          </div>
          <button className="w-full text-center text-primary text-sm font-semibold py-2 hover:bg-surface-container rounded-lg transition-colors">
            View All Returns
          </button>
        </div>
      </div>
    </div>
  );
}
