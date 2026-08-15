import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/client';

const STEPS = [
  { key: 'accepted', label: 'Accepted Order', desc: 'Your order has been received by MedCube.', icon: 'check' },
  { key: 'approved', label: 'Approved by Pharmacist', desc: 'Prescription verified by clinical staff.', icon: 'verified' },
  { key: 'shipped', label: 'Shipped / In Transit', desc: 'Package has left the pharmacy distribution center.', icon: 'local_shipping' },
  { key: 'out_for_delivery', label: 'Out for Delivery', desc: 'Your order is on the way to you.', icon: 'pedal_bike' },
  { key: 'delivered', label: 'Delivered', desc: 'Package delivered successfully.', icon: 'home_work' },
];

const STATUS_ORDER = ['accepted', 'approved', 'shipped', 'out_for_delivery', 'delivered'];

export default function OrderTracking() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    api.get(`/api/orders/${id}`)
      .then((r) => setOrder(r.data))
      .catch(() => navigate('/order-history'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleCancel = async () => {
    if (!window.confirm('Cancel this order?')) return;
    setCancelling(true);
    try {
      const { data } = await api.patch(`/api/orders/${id}/cancel`);
      setOrder(data);
    } catch (e) {
      alert(e.response?.data?.detail || 'Cannot cancel this order.');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return (
    <div className="flex-grow flex items-center justify-center">
      <span className="material-symbols-outlined animate-spin text-primary text-4xl">progress_activity</span>
    </div>
  );

  const currentStatusIdx = STATUS_ORDER.indexOf(order?.status);
  const isCancelled = order?.status === 'cancelled';

  return (
    <div className="flex-grow w-full max-w-app mx-auto px-4 md:px-12 py-6">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Tracking Canvas */}
        <div className="col-span-1 md:col-span-8 space-y-5">
          {/* Header */}
          <div className="bg-surface-container-lowest p-5 rounded-xl shadow-level-1 border border-outline-variant/30 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold text-on-surface">Order Details</h1>
              <p className="text-on-surface-variant mt-1">
                Tracking ID: <span className="font-semibold text-on-surface">{order?.tracking_id}</span>
              </p>
              <p className="text-xs text-on-surface-variant mt-0.5">
                Placed on {order?.created_at ? new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : ''}
              </p>
            </div>
            {!isCancelled && (
              <div className="text-right">
                <p className="text-sm text-on-surface-variant">Estimated Delivery</p>
                <p className="text-xl font-bold text-primary">
                  {new Date(Date.now() + 3 * 86400000).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </p>
                <span className="text-xs text-secondary bg-secondary-container px-2 py-0.5 rounded-full inline-block mt-1">On Time</span>
              </div>
            )}
            {isCancelled && (
              <div className="bg-error-container text-on-error-container px-3 py-2 rounded-lg text-sm font-semibold flex items-center gap-2">
                <span className="material-symbols-outlined text-base">cancel</span>
                Order Cancelled
              </div>
            )}
          </div>

          {/* Stepper */}
          {!isCancelled && (
            <div className="bg-surface-container-lowest p-5 rounded-xl shadow-level-1 border border-outline-variant/30">
              <h2 className="text-xl font-bold text-on-surface mb-5">Tracking Status</h2>
              <div className="relative ml-2 pl-8 border-l-2 border-primary-fixed-dim space-y-8">
                {STEPS.map((step, idx) => {
                  const done = idx < currentStatusIdx;
                  const active = idx === currentStatusIdx;
                  const pending = idx > currentStatusIdx;
                  return (
                    <div key={step.key} className="relative">
                      {/* Node */}
                      <div className={`absolute -left-[37px] top-0 w-8 h-8 rounded-full flex items-center justify-center border-4 border-surface-container-lowest z-10 shadow-sm
                        ${done ? 'bg-primary text-on-primary' : active ? 'bg-secondary text-on-secondary ring-4 ring-secondary/20' : 'bg-surface-container-high text-on-surface-variant'}`}>
                        <span className="material-symbols-outlined icon-filled text-sm">{step.icon}</span>
                      </div>
                      <div className={pending ? 'opacity-40' : ''}>
                        <h3 className="text-sm font-bold text-on-surface">{step.label}</h3>
                        <p className="text-xs text-on-surface-variant mt-0.5">{step.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Cancel */}
              {['accepted', 'approved'].includes(order?.status) && (
                <div className="flex justify-end mt-5 pt-3 border-t border-outline-variant">
                  <button
                    onClick={handleCancel}
                    disabled={cancelling}
                    className="border border-error text-error hover:bg-error-container/50 px-5 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-base">cancel</span>
                    {cancelling ? 'Cancelling...' : 'Cancel Delivery'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="col-span-1 md:col-span-4 space-y-5">
          {/* Ticket Items */}
          {order?.items?.length > 0 && (
            <div className="bg-surface-container-lowest p-5 rounded-xl shadow-level-1 border border-outline-variant/30">
              <h2 className="text-xl font-bold text-on-surface mb-4">Ticket Items</h2>
              <ul className="space-y-3">
                {order.items.map((it, idx) => (
                  <li key={idx} className="flex justify-between items-start gap-3 pb-3 border-b border-outline-variant/20 last:border-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-on-surface truncate">{it.medicine?.name ?? 'Medicine'}</p>
                      <p className="text-xs text-on-surface-variant">
                        {it.variant ? `${it.variant.dosage} ${it.variant.form}` : 'Standard'} · Qty {it.quantity}
                      </p>
                      <p className="text-xs text-outline">₹{it.unit_price?.toFixed(2)} each</p>
                    </div>
                    <span className="text-sm font-semibold text-on-surface whitespace-nowrap">₹{it.total_price?.toFixed(2)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Order Summary */}
          <div className="bg-surface-container-lowest p-5 rounded-xl shadow-level-1 border border-outline-variant/30">
            <h2 className="text-xl font-bold text-on-surface mb-4">Summary</h2>
            <ul className="space-y-2 divide-y divide-outline-variant/20">
              <li className="flex justify-between py-2 text-sm">
                <span className="text-on-surface-variant">Subtotal</span>
                <span>₹{order?.subtotal?.toFixed(2)}</span>
              </li>
              <li className="flex justify-between py-2 text-sm">
                <span className="text-on-surface-variant">Shipping</span>
                <span className="text-secondary font-semibold">Free</span>
              </li>
              <li className="flex justify-between py-2 text-sm">
                <span className="text-on-surface-variant">Tax</span>
                <span>₹{order?.tax?.toFixed(2)}</span>
              </li>
              <li className="flex justify-between py-2 pt-3 border-t border-outline-variant/30">
                <span className="font-bold text-on-surface">Total</span>
                <span className="text-xl font-bold text-primary">₹{order?.total_amount?.toFixed(2)}</span>
              </li>
            </ul>
          </div>

          {/* Track My Orders */}
          <button
            onClick={() => navigate('/order-history')}
            className="w-full bg-primary text-on-primary px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-primary-container hover:text-on-primary-container transition-colors flex items-center justify-center gap-2 shadow-level-1"
          >
            <span className="material-symbols-outlined text-base">local_shipping</span>
            Track My Orders
          </button>

          {/* Delivery Info */}
          {order?.delivery && (
            <div className="bg-surface-container-lowest p-5 rounded-xl shadow-level-1 border border-outline-variant/30">
              <h2 className="text-xl font-bold text-on-surface mb-3 flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">location_on</span>
                Delivery Address
              </h2>
              <div className="text-sm text-on-surface-variant space-y-1">
                {order?.patient && <p className="font-semibold text-on-surface">{order.patient.patient_name}</p>}
                <p>{order.delivery.full_address}</p>
                <p>{order.delivery.city} — {order.delivery.pincode}</p>
              </div>
            </div>
          )}

          {/* Support */}
          <div className="bg-surface-container-low p-5 rounded-xl shadow-level-1 flex items-start gap-3">
            <span className="material-symbols-outlined text-primary text-4xl">support_agent</span>
            <div>
              <h3 className="font-bold text-on-surface text-sm">Need Help?</h3>
              <p className="text-xs text-on-surface-variant mt-1 mb-2">Contact our support team for questions about this order.</p>
              <button onClick={() => navigate('/support')} className="text-primary text-sm font-semibold hover:underline">Contact Support</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
