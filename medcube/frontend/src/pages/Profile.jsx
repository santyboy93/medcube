import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import useAuthStore from '../store/authStore';

const MENU_ITEMS = [
  { key: 'personal', label: 'Personal Information', icon: 'person' },
  { key: 'orders', label: 'My Orders', icon: 'receipt_long' },
  { key: 'track', label: 'Track Order', icon: 'local_shipping' },
  { key: 'wishlist', label: 'My Wishlist', icon: 'favorite' },
  { key: 'security', label: 'Security & Password', icon: 'lock' },
  { key: 'notifications', label: 'Notifications', icon: 'notifications' },
  { key: 'payment', label: 'Payment Methods', icon: 'credit_card' },
];

const STATUS_CONFIG = {
  accepted: { label: 'Accepted', color: 'bg-blue-100 text-blue-700', icon: 'check_circle' },
  approved: { label: 'Approved', color: 'bg-indigo-100 text-indigo-700', icon: 'verified' },
  shipped: { label: 'Shipped', color: 'bg-amber-100 text-amber-700', icon: 'local_shipping' },
  out_for_delivery: { label: 'Out for Delivery', color: 'bg-orange-100 text-orange-700', icon: 'delivery_dining' },
  delivered: { label: 'Delivered', color: 'bg-green-100 text-green-700', icon: 'done_all' },
  cancelled: { label: 'Cancelled', color: 'bg-red-100 text-red-700', icon: 'cancel' },
};


export default function Profile() {
  const { user, updateUser } = useAuthStore();
  const navigate = useNavigate();
  const [active, setActive] = useState('personal');
  const [form, setForm] = useState({ first_name: '', last_name: '', phone: '', city: '' });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [trackId, setTrackId] = useState('');
  const [trackResult, setTrackResult] = useState(null);
  const [trackError, setTrackError] = useState('');
  const [tracking, setTracking] = useState(false);
  const [pw, setPw] = useState({ current: '', new: '', confirm: '' });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState('');
  const [pwError, setPwError] = useState('');

  useEffect(() => {
    api.get('/api/profile').then((r) => {
      updateUser(r.data);
      setForm({ first_name: r.data.first_name, last_name: r.data.last_name, phone: r.data.phone ?? '', city: r.data.city ?? '' });
    }).catch(() => { });
  }, []);

  useEffect(() => {
    if (active === 'orders') {
      setOrdersLoading(true);
      api.get('/api/orders').then((r) => setOrders(r.data)).catch(() => setOrders([])).finally(() => setOrdersLoading(false));
    }
  }, [active]);

  const up = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));

  const handleSave = async () => {
    setSaving(true); setError(''); setSaved(false);
    try {
      const { data } = await api.put('/api/profile', form);
      updateUser(data); setSaved(true); setTimeout(() => setSaved(false), 3000);
    } catch { setError('Failed to save changes.'); } finally { setSaving(false); }
  };

  const handleTrack = async () => {
    if (!trackId.trim()) { setTrackError('Please enter an Order ID.'); return; }
    setTracking(true); setTrackError(''); setTrackResult(null);
    try {
      const { data } = await api.get(`/api/orders/${trackId.trim()}`);
      setTrackResult(data);
    } catch {
      setTrackError('Order not found. Please check your Order ID.');
    } finally { setTracking(false); }
  };

  const upPw = (k) => (e) => setPw((p) => ({ ...p, [k]: e.target.value }));

  const handleChangePassword = async () => {
    setPwMsg(''); setPwError('');
    if (!pw.current || !pw.new || !pw.confirm) {
      setPwError('Please fill in all password fields.'); return;
    }
    if (pw.new.length < 8) {
      setPwError('New password must be at least 8 characters.'); return;
    }
    if (pw.new !== pw.confirm) {
      setPwError('New password and confirmation do not match.'); return;
    }
    setPwSaving(true);
    try {
      await api.post('/api/auth/change-password', { current_password: pw.current, new_password: pw.new });
      setPwMsg('Password updated successfully.');
      setPw({ current: '', new: '', confirm: '' });
      setTimeout(() => setPwMsg(''), 3000);
    } catch (err) {
      setPwError(err.response?.data?.detail || 'Failed to update password.');
    } finally { setPwSaving(false); }
  };


  return (
    <div className="flex-grow w-full max-w-app mx-auto px-4 md:px-12 py-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-on-surface">Account Settings</h1>
        <p className="text-on-surface-variant mt-1">Manage your profile, orders, and preferences.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-start">
        {/* Sidebar */}
        <aside className="col-span-1 bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-level-1">
          <div className="p-5 border-b border-outline-variant bg-surface-container-low flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center text-on-primary font-bold text-xl">
              {user?.first_name?.[0]}{user?.last_name?.[0]}
            </div>
            <div>
              <p className="font-bold text-on-surface">{user?.first_name} {user?.last_name}</p>
              <p className="text-xs text-on-surface-variant truncate max-w-[140px]">{user?.email}</p>
            </div>
          </div>
          <nav className="p-2">
            {MENU_ITEMS.map((item) => (
              <button key={item.key} onClick={() => setActive(item.key)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-left transition-colors ${active === item.key ? 'bg-surface-container-high text-primary' : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'}`}>
                <span className={`material-symbols-outlined text-base ${active === item.key ? 'icon-filled text-primary' : ''}`}>{item.icon}</span>
                {item.label}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Panel */}
        <div className="col-span-1 md:col-span-3">

          {/* Personal */}
          {active === 'personal' && (
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-level-1 space-y-5">
              <h2 className="text-xl font-bold text-on-surface pb-3 border-b border-outline-variant">Personal Information</h2>
              {error && <div className="bg-error-container text-on-error-container rounded-lg px-4 py-3 text-sm flex items-center gap-2"><span className="material-symbols-outlined text-base">error</span>{error}</div>}
              {saved && <div className="bg-secondary-container text-on-secondary-container rounded-lg px-4 py-3 text-sm flex items-center gap-2"><span className="material-symbols-outlined text-base icon-filled">check_circle</span>Changes saved successfully!</div>}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {[
                  { k: 'first_name', label: 'First Name', icon: 'person', placeholder: 'Jane' },
                  { k: 'last_name', label: 'Last Name', icon: 'person', placeholder: 'Doe' },
                  { k: 'phone', label: 'Phone Number', icon: 'phone', placeholder: '+91 98765 43210' },
                  { k: 'city', label: 'City', icon: 'location_city', placeholder: 'Chennai' },
                ].map((f) => (
                  <div key={f.k} className="space-y-1">
                    <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">{f.label}</label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-lg">{f.icon}</span>
                      <input className="mc-input pl-10" placeholder={f.placeholder} value={form[f.k]} onChange={up(f.k)} maxLength={30} />
                    </div>
                  </div>
                ))}
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Email Address</label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-lg">mail</span>
                  <input className="mc-input pl-10 opacity-60 cursor-not-allowed" value={user?.email ?? ''} disabled />
                </div>
                <p className="text-xs text-on-surface-variant">Email cannot be changed.</p>
              </div>
              <div className="flex justify-end pt-2">
                <button onClick={handleSave} disabled={saving} className="mc-btn-primary px-6">
                  {saving ? <span className="material-symbols-outlined animate-spin">progress_activity</span> : <span className="material-symbols-outlined">save</span>}
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          )}

          {/* My Orders */}
          {active === 'orders' && (
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-level-1 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
                <h2 className="text-xl font-bold text-on-surface">My Orders</h2>
                <button onClick={() => navigate('/order-history')} className="text-sm text-primary font-semibold hover:underline flex items-center gap-1">
                  View All <span className="material-symbols-outlined text-sm">chevron_right</span>
                </button>
              </div>
              {ordersLoading ? (
                <div className="flex items-center justify-center py-12 text-on-surface-variant">
                  <span className="material-symbols-outlined animate-spin text-3xl mr-3">progress_activity</span> Loading orders...
                </div>
              ) : orders.length === 0 ? (
                <div className="text-center py-12 text-on-surface-variant">
                  <span className="material-symbols-outlined text-5xl mb-3 opacity-40 block">receipt_long</span>
                  <p className="font-semibold">No orders yet</p>
                  <p className="text-sm mt-1">Start your first order from the pharmacy.</p>
                  <button onClick={() => navigate('/orders')} className="mc-btn-primary mt-4 px-6">
                    <span className="material-symbols-outlined">add_shopping_cart</span> Shop Now
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {orders.slice(0, 5).map((order) => {
                    const sc = STATUS_CONFIG[order.status] || STATUS_CONFIG.accepted;
                    return (
                      <div key={order.id} className="flex items-center justify-between p-4 rounded-xl border border-outline-variant bg-surface hover:bg-surface-container-low transition-colors">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-full flex items-center justify-center ${sc.color}`}>
                            <span className="material-symbols-outlined text-base">{sc.icon}</span>
                          </div>
                          <div>
                            <p className="text-sm font-bold text-on-surface">{order.tracking_id}</p>
                            <p className="text-xs text-on-surface-variant">{order.items?.length ?? 0} item{order.items?.length !== 1 ? 's' : ''} · {new Date(order.created_at).toLocaleDateString('en-IN')}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`text-xs font-semibold px-2 py-1 rounded-full ${sc.color}`}>{sc.label}</span>
                          <span className="text-sm font-bold text-on-surface">₹{order.total_amount?.toFixed(2)}</span>
                          <button
                            onClick={() => navigate(`/order-tracking/${order.id}`)}
                            className="p-1.5 rounded-lg hover:bg-surface-container text-primary transition-colors"
                            title="Track"
                          >
                            <span className="material-symbols-outlined text-xl">chevron_right</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {orders.length > 5 && (
                    <button onClick={() => navigate('/order-history')} className="w-full py-2.5 text-sm text-primary font-semibold hover:bg-surface-container-low rounded-xl transition-colors border border-outline-variant">
                      View {orders.length - 5} more orders
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Track Order */}
          {active === 'track' && (
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-level-1 space-y-5">
              <h2 className="text-xl font-bold text-on-surface pb-3 border-b border-outline-variant flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">local_shipping</span>
                Track Your Order
              </h2>
              <p className="text-sm text-on-surface-variant">Enter your Order ID to get real-time status of your delivery.</p>
              <div className="flex gap-3">
                <input
                  className="mc-input flex-grow"
                  placeholder="Enter Order ID (e.g. 1, 2, 3...)"
                  value={trackId}
                  onChange={(e) => setTrackId(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleTrack()}
                />
                <button onClick={handleTrack} disabled={tracking} className="mc-btn-primary px-5 shrink-0">
                  {tracking ? <span className="material-symbols-outlined animate-spin">progress_activity</span> : <span className="material-symbols-outlined">search</span>}
                  Track
                </button>
              </div>
              {trackError && (
                <div className="bg-error-container text-on-error-container rounded-lg px-4 py-3 text-sm flex items-center gap-2">
                  <span className="material-symbols-outlined text-base">error</span>{trackError}
                </div>
              )}
              {trackResult && (() => {
                const sc = STATUS_CONFIG[trackResult.status] || STATUS_CONFIG.accepted;
                const steps = ['accepted', 'approved', 'shipped', 'out_for_delivery', 'delivered'];
                const currentStep = steps.indexOf(trackResult.status);
                return (
                  <div className="border border-outline-variant rounded-xl overflow-hidden">
                    <div className={`p-4 ${sc.color} flex items-center gap-3`}>
                      <span className="material-symbols-outlined text-2xl">{sc.icon}</span>
                      <div>
                        <p className="font-bold">{trackResult.tracking_id}</p>
                        <p className="text-sm">{sc.label}</p>
                      </div>
                      <div className="ml-auto text-right">
                        <p className="text-xs opacity-80">Total</p>
                        <p className="font-bold text-lg">₹{trackResult.total_amount?.toFixed(2)}</p>
                      </div>
                    </div>
                    <div className="p-5">
                      <div className="flex items-center gap-1 mb-6">
                        {steps.map((s, i) => {
                          const done = i <= currentStep && trackResult.status !== 'cancelled';
                          return (
                            <div key={s} className="flex items-center flex-1">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-colors ${done ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface-variant'}`}>
                                {done ? <span className="material-symbols-outlined text-sm">check</span> : i + 1}
                              </div>
                              {i < steps.length - 1 && <div className={`h-1 flex-1 mx-1 rounded ${done && i < currentStep ? 'bg-primary' : 'bg-surface-container'}`} />}
                            </div>
                          );
                        })}
                      </div>
                      {trackResult.delivery && (
                        <div className="text-sm text-on-surface-variant">
                          <span className="material-symbols-outlined text-base align-middle mr-1">location_on</span>
                          {trackResult.delivery.full_address}, {trackResult.delivery.city} — {trackResult.delivery.pincode}
                        </div>
                      )}
                      <button onClick={() => navigate(`/order-tracking/${trackResult.id}`)} className="mt-4 w-full mc-btn-primary">
                        <span className="material-symbols-outlined">open_in_new</span>
                        View Full Tracking Details
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Wishlist */}
          {active === 'wishlist' && (
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-level-1 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
                <h2 className="text-xl font-bold text-on-surface flex items-center gap-2">
                  <span className="material-symbols-outlined icon-filled text-error">favorite</span>My Wishlist
                </h2>
                <button onClick={() => navigate('/wishlist')} className="text-sm text-primary font-semibold hover:underline flex items-center gap-1">
                  View All <span className="material-symbols-outlined text-sm">chevron_right</span>
                </button>
              </div>
              <p className="text-sm text-on-surface-variant">Items you've saved for later. Visit the full wishlist page to add them to cart.</p>
              <button onClick={() => navigate('/wishlist')} className="mc-btn-primary w-full">
                <span className="material-symbols-outlined">favorite</span>Open My Wishlist
              </button>
            </div>
          )}

          {/* Security */}
          {active === 'security' && (
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-level-1 space-y-4">
              <h2 className="text-xl font-bold text-on-surface pb-3 border-b border-outline-variant">Security & Password</h2>
              {pwError && <div className="bg-error-container text-on-error-container rounded-lg px-4 py-3 text-sm flex items-center gap-2"><span className="material-symbols-outlined text-base">error</span>{pwError}</div>}
              {pwMsg && <div className="bg-secondary-container text-on-secondary-container rounded-lg px-4 py-3 text-sm flex items-center gap-2"><span className="material-symbols-outlined text-base icon-filled">check_circle</span>{pwMsg}</div>}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Current Password</label>
                <input type="password" className="mc-input" placeholder="••••••••" value={pw.current} onChange={upPw('current')} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">New Password</label>
                <input type="password" className="mc-input" placeholder="••••••••" value={pw.new} onChange={upPw('new')} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Confirm New Password</label>
                <input type="password" className="mc-input" placeholder="••••••••" value={pw.confirm} onChange={upPw('confirm')} />
              </div>
              <div className="flex justify-end">
                <button className="mc-btn-primary px-6" onClick={handleChangePassword} disabled={pwSaving}>
                  {pwSaving ? <span className="material-symbols-outlined animate-spin">progress_activity</span> : <span className="material-symbols-outlined">lock_reset</span>}
                  {pwSaving ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </div>
          )}

          {(active === 'notifications' || active === 'payment') && (
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-level-1 flex flex-col items-center justify-center min-h-[300px] text-on-surface-variant">
              <span className="material-symbols-outlined text-5xl mb-3 text-primary opacity-50">{active === 'notifications' ? 'notifications' : 'credit_card'}</span>
              <p className="font-semibold">Coming Soon</p>
              <p className="text-sm mt-1">{active === 'notifications' ? 'Notification preferences' : 'Payment method management'} will be available soon.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
