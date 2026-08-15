import { useEffect, useState, useRef } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import api from '../api/client';
import useAuthStore from '../store/authStore';
import MedCubeLogo from '../components/MedCubeLogo';
import { showToast } from '../utils/toast';

const STATUS_STYLE = {
  valid:   { label: 'Valid',           cls: 'mc-badge-green' },
  expired: { label: 'Expired',         cls: 'mc-badge-red' },
  pending: { label: 'Pending Review',  cls: 'mc-badge-gray' },
  approved:{ label: 'Approved',        cls: 'mc-badge-green' },
  rejected:{ label: 'Rejected',        cls: 'mc-badge-red' },
  paid:    { label: 'Paid',            cls: 'mc-badge-blue' },
};

const PAYMENT_OPTIONS = [
  { value: 'cash', label: 'Pay by Cash on Delivery', icon: 'payments' },
  { value: 'demo', label: 'Demo Payment', icon: 'account_balance_wallet' },
  { value: 'card', label: 'Credit / Debit Card', icon: 'credit_score' },
];

export default function Prescriptions() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  if (user?.role === 'admin') return <Navigate to="/admin" replace />;
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [uploading, setUploading] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadMedicineName, setUploadMedicineName] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const fileRef = useRef();

  // Prescription checkout (pay approved prescription → place order)
  const [checkoutId, setCheckoutId] = useState(null);
  const [patient, setPatient] = useState({ patient_name: '', age: '', gender: '', doctor_name: '', hospital_name: '' });
  const [address, setAddress] = useState({ full_address: '', city: '', pincode: '', instructions: '' });
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [placing, setPlacing] = useState(false);

  const openCheckout = (p) => {
    setPatient({
      patient_name: `${user?.first_name || ''} ${user?.last_name || ''}`.trim(),
      age: '',
      gender: '',
      doctor_name: p.doctor_name || '',
      hospital_name: p.hospital_name || '',
    });
    setAddress({ full_address: '', city: user?.city || '', pincode: '', instructions: '' });
    setPaymentMethod('cash');
    setCheckoutId(p.id);
  };

  const upPatient = (k) => (e) => setPatient((s) => ({ ...s, [k]: e.target.value }));
  const upAddress = (k) => (e) => setAddress((s) => ({ ...s, [k]: e.target.value }));
  const upPincode = (e) => setAddress((s) => ({ ...s, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) }));

  const handlePlaceOrder = async () => {
    if (!patient.patient_name || !address.full_address || !address.city || !address.pincode) {
      showToast('Please fill in all required fields.', 'error'); return;
    }
    if (!/^\d{6}$/.test(address.pincode)) {
      showToast('Pincode must be exactly 6 digits.', 'error'); return;
    }
    setPlacing(true);
    try {
      const { data } = await api.post(`/api/prescriptions/${checkoutId}/pay`, {
        patient: { ...patient, age: patient.age ? Number(patient.age) : null },
        delivery: address,
        payment_method: paymentMethod,
      });
      showToast(`Payment successful! Order #${data.tracking_id} created.`, 'success');
      setCheckoutId(null);
      fetch();
      navigate(`/order-tracking/${data.id}`);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Payment failed. Please try again.', 'error');
    } finally { setPlacing(false); }
  };

  const fetch = () => {
    setLoading(true);
    const params = statusFilter ? `?status=${statusFilter}` : '';
    api.get(`/api/prescriptions${params}`).then((r) => setPrescriptions(r.data)).finally(() => setLoading(false));
  };

  useEffect(() => { fetch(); }, [statusFilter]);

  const openUploadModal = () => {
    setUploadMedicineName('');
    setSelectedFile(null);
    setShowUploadModal(true);
    fileRef.current?.click();
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || !uploadMedicineName.trim()) {
      showToast('Please select a file and enter medicine name.', 'error');
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('medicine_name', uploadMedicineName.trim());
      fd.append('file', selectedFile);
      await api.post('/api/prescriptions/upload', fd);
      fetch();
      showToast('Prescription uploaded successfully!', 'success');
      setShowUploadModal(false);
    } catch (err) {
      showToast(err.response?.data?.detail || 'We couldn’t upload your prescription. Please try again.', 'error');
    } finally { setUploading(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this prescription?')) return;
    await api.delete(`/api/prescriptions/${id}`);
    setPrescriptions((prev) => prev.filter((p) => p.id !== id));
  };

  const filtered = prescriptions.filter((p) =>
    !search || p.medicine_name.toLowerCase().includes(search.toLowerCase()) || p.doctor_name?.toLowerCase().includes(search.toLowerCase())
  );

return (
    <div className="flex-grow w-full max-w-app mx-auto px-4 md:px-12 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-on-surface">Manage Prescriptions</h1>
          <p className="text-on-surface-variant mt-1">View, organize, and upload your medical prescriptions securely.</p>
        </div>
        <button
          onClick={openUploadModal}
          disabled={uploading}
          className="mc-btn-primary w-full md:w-auto"
        >
          {uploading ? <span className="material-symbols-outlined animate-spin">progress_activity</span>
                      : <span className="material-symbols-outlined icon-filled">upload_file</span>}
          {uploading ? 'Uploading...' : 'Upload New Prescription'}
        </button>
        <input ref={fileRef} type="file" accept="image/*,.pdf" className="hidden" onChange={handleFileSelect} />
      </div>

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setShowUploadModal(false)}>
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold text-on-surface mb-4">Upload Prescription</h2>
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Medicine Name *</label>
                <input
                  type="text"
                  className="mc-input"
                  placeholder="e.g. Paracetamol 500mg"
                  value={uploadMedicineName}
                  onChange={(e) => setUploadMedicineName(e.target.value)}
                  required
                  maxLength={50}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Prescription File *</label>
                <div className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${selectedFile ? 'border-primary bg-blue-50' : 'border-outline-variant'}`}>
                  {selectedFile ? (
                    <div className="flex items-center justify-center gap-2 text-sm text-primary">
                      <span className="material-symbols-outlined">check_circle</span>
                      <span>{selectedFile.name}</span>
                      <button type="button" onClick={(e) => { e.stopPropagation(); setSelectedFile(null); }} className="text-red-500 hover:underline text-xs">Remove</button>
                    </div>
                  ) : (
                    <div onClick={() => fileRef.current?.click()} className="cursor-pointer">
                      <span className="material-symbols-outlined text-4xl text-outline mb-2 block">cloud_upload</span>
                      <p className="text-sm text-on-surface-variant">Click to upload or drag & drop</p>
                      <p className="text-xs text-outline mt-1">JPG, PNG, PDF (max 5MB)</p>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setShowUploadModal(false)} className="flex-1 border border-outline-variant text-on-surface py-2 rounded-lg font-semibold hover:bg-surface-container transition-colors">Cancel</button>
                <button onClick={handleUpload} disabled={uploading || !selectedFile || !uploadMedicineName.trim()} className="flex-1 mc-btn-primary">
                  {uploading ? <span className="material-symbols-outlined animate-spin">progress_activity</span> : <span className="material-symbols-outlined">upload_file</span>}
                  {uploading ? 'Uploading...' : 'Upload'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Checkout Modal — pay an approved prescription & place the order */}
      {checkoutId != null && (() => {
        const p = prescriptions.find((x) => x.id === checkoutId);
        const subtotal = p?.total_amount || 0;
        const tax = +(subtotal * 0.18).toFixed(2);
        const total = +(subtotal + tax).toFixed(2);
        const formatINR = (n) => `₹${Number(n).toFixed(2)}`;
        return (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto" onClick={() => setCheckoutId(null)}>
            <div className="bg-surface-container-lowest text-on-surface rounded-2xl p-6 max-w-2xl w-full shadow-2xl my-8 max-h-[92vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-5 sticky top-0 bg-surface-container-lowest pb-3 border-b border-outline-variant z-10">
                <h2 className="text-2xl font-bold text-on-surface flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">shopping_cart_checkout</span> Complete Your Order
                </h2>
                <button onClick={() => setCheckoutId(null)} className="p-1.5 rounded-full hover:bg-surface-container text-on-surface-variant hover:text-error transition-colors"><span className="material-symbols-outlined">close</span></button>
              </div>

              {/* Order summary */}
              <section className="mb-6">
                <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider mb-2 flex items-center gap-1">
                  <span className="material-symbols-outlined text-base text-secondary">receipt_long</span> Order Summary
                </h3>
                <div className="bg-surface-container-low rounded-xl p-4 border border-outline-variant">
                  <p className="text-sm font-semibold text-on-surface mb-2">Prescription: {p?.medicine_name}</p>
                  {p?.items?.map((it) => (
                    <div key={it.id} className="flex justify-between text-sm text-on-surface-variant py-1">
                      <span className="truncate pr-2">{it.medicine?.name || `Medicine #${it.medicine_id}`} × {it.quantity}</span>
                      <span className="font-medium text-on-surface whitespace-nowrap">₹{it.total_price.toFixed(2)}</span>
                    </div>
                  ))}
                  <div className="border-t border-outline-variant mt-2 pt-2 space-y-1">
                    <div className="flex justify-between text-sm"><span className="text-on-surface-variant">Subtotal</span><span className="font-semibold text-on-surface">{formatINR(subtotal)}</span></div>
                    <div className="flex justify-between text-sm"><span className="text-on-surface-variant">GST (18%)</span><span className="font-semibold text-on-surface">{formatINR(tax)}</span></div>
                    <div className="flex justify-between text-lg font-bold pt-1"><span className="text-on-surface">Total Payable</span><span className="text-primary">{formatINR(total)}</span></div>
                  </div>
                </div>
              </section>

              {/* Patient details */}
              <section className="mb-6">
                <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider mb-2 flex items-center gap-1">
                  <span className="material-symbols-outlined text-base text-primary">person</span> Patient Details
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Patient Name *</label>
                    <input className="mc-input" value={patient.patient_name} onChange={upPatient('patient_name')} placeholder="Full name" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Age</label>
                      <input type="number" className="mc-input" value={patient.age} onChange={upPatient('age')} placeholder="e.g. 45" />
                    </div>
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
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Doctor Name</label>
                    <input className="mc-input" value={patient.doctor_name} onChange={upPatient('doctor_name')} placeholder="Dr. Smith" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Hospital Name</label>
                    <input className="mc-input" value={patient.hospital_name} onChange={upPatient('hospital_name')} placeholder="Hospital" />
                  </div>
                </div>
              </section>

              {/* Delivery address */}
              <section className="mb-6">
                <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider mb-2 flex items-center gap-1">
                  <span className="material-symbols-outlined text-base text-primary">local_shipping</span> Delivery Address
                </h3>
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Full Address *</label>
                    <textarea className="mc-input resize-none" rows={2} value={address.full_address} onChange={upAddress('full_address')} placeholder="Street, building, apartment..." />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">City *</label>
                      <input className="mc-input" value={address.city} onChange={upAddress('city')} placeholder="City" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Pincode *</label>
                      <input className="mc-input" inputMode="numeric" maxLength={6} value={address.pincode} onChange={upPincode} placeholder="6-digit PIN" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Delivery Instructions</label>
                    <input className="mc-input" value={address.instructions} onChange={upAddress('instructions')} placeholder="Optional" />
                  </div>
                </div>
              </section>

              {/* Payment method */}
              <section className="mb-6">
                <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider mb-2 flex items-center gap-1">
                  <span className="material-symbols-outlined text-base text-primary">credit_card</span> Payment Method
                </h3>
                <div className="space-y-2">
                  {PAYMENT_OPTIONS.map((opt) => (
                    <label key={opt.value} className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${paymentMethod === opt.value ? 'border-primary bg-surface-container-low' : 'border-outline-variant'}`}>
                      <input type="radio" name="rx-payment" value={opt.value} checked={paymentMethod === opt.value} onChange={() => setPaymentMethod(opt.value)} className="w-4 h-4 text-primary" />
                      <span className="material-symbols-outlined text-base text-on-surface-variant">{opt.icon}</span>
                      <span className="text-sm font-medium text-on-surface">{opt.label}</span>
                    </label>
                  ))}
                </div>
              </section>

              <button
                onClick={handlePlaceOrder}
                disabled={placing}
                className="w-full mc-btn-primary flex items-center justify-center gap-2"
              >
                {placing ? <span className="material-symbols-outlined animate-spin">progress_activity</span> : <span className="material-symbols-outlined">payments</span>}
                {placing ? 'Placing Order...' : `Pay ${formatINR(total)} & Place Order`}
              </button>
            </div>
          </div>
        );
      })()}

      {/* Alerts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { color: 'border-l-error', icon: 'warning', iconColor: 'text-error', title: 'Expiring Soon', desc: 'Check your prescriptions for upcoming expirations.' },
          { color: 'border-l-secondary', icon: 'check_circle', iconColor: 'text-secondary', title: 'Recent Upload', desc: 'Your latest prescription has been received.' },
          { color: 'border-l-primary', icon: 'pending_actions', iconColor: 'text-primary', title: 'Pending Review', desc: 'Some prescriptions are awaiting pharmacy verification.' },
        ].map((a) => (
          <div key={a.title} className={`bg-surface-container-lowest rounded-lg p-4 shadow-level-1 flex items-start gap-3 border-l-4 ${a.color} border border-outline-variant`}>
            <span className={`material-symbols-outlined icon-filled mt-0.5 ${a.iconColor}`}>{a.icon}</span>
            <div>
              <h3 className="font-bold text-on-surface text-base">{a.title}</h3>
              <p className="text-sm text-on-surface-variant mt-0.5">{a.desc}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Search + Filter */}
      <div className="bg-surface-container-lowest rounded-lg shadow-level-1 p-3 flex flex-col md:flex-row gap-3 items-center border border-outline-variant">
        <div className="relative flex-grow w-full">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline">search</span>
          <input className="w-full pl-10 py-2 rounded border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary outline-none text-sm bg-surface" placeholder="Search by medication or doctor..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="flex gap-3 w-full md:w-auto">
          <select className="rounded border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary py-2 px-3 text-sm bg-surface text-on-surface outline-none" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="paid">Paid</option>
            <option value="rejected">Rejected</option>
            <option value="valid">Valid</option>
            <option value="expired">Expired</option>
          </select>
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => <div key={i} className="bg-surface-container-lowest rounded-lg p-5 border border-outline-variant animate-pulse h-48" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-on-surface-variant">
          <span className="material-symbols-outlined text-5xl mb-3">description</span>
          <p className="font-semibold">No prescriptions found</p>
          <button onClick={openUploadModal} className="mt-3 text-primary text-sm font-semibold hover:underline">Upload your first prescription</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((p) => {
            const s = STATUS_STYLE[p.status] || STATUS_STYLE.pending;
            const isExpanded = expandedId === p.id;
            return (
              <div key={p.id} className="bg-surface-container-lowest rounded-lg p-5 flex flex-col justify-between shadow-level-1 border border-outline-variant hover:shadow-level-2 transition-shadow relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-16 h-16 bg-surface-container-highest rounded-bl-full -mr-8 -mt-8 opacity-50 group-hover:scale-150 transition-transform duration-500" />
                <div>
                  <div className="flex justify-between items-start mb-4 relative z-10">
                    <div className="bg-surface-container-low p-2 rounded text-primary">
                      <MedCubeLogo size={24} />
                    </div>
                    <span className={`text-xs font-semibold px-2 py-1 rounded-full ${s.cls}`}>{s.label}</span>
                  </div>
                  <h3 className="text-lg font-bold text-on-surface mb-1 relative z-10">{p.medicine_name}</h3>
                  {p.doctor_name && (
                    <p className="text-sm text-on-surface-variant flex items-center gap-1 mb-1 relative z-10">
                      <span className="material-symbols-outlined text-base">person</span> Dr. {p.doctor_name}
                    </p>
                  )}
                  <p className="text-sm text-on-surface-variant flex items-center gap-1 relative z-10">
                    <span className="material-symbols-outlined text-base">calendar_today</span>
                    Uploaded: {new Date(p.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>

                  {/* Items preview */}
                  {p.items && p.items.length > 0 && (
                    <div className="mt-3 relative z-10">
                      <button
                        onClick={() => setExpandedId(isExpanded ? null : p.id)}
                        className="text-xs text-primary font-semibold hover:underline flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-base">{isExpanded ? 'expand_less' : 'expand_more'}</span>
                        {p.items.length} item(s) — ₹{p.total_amount?.toFixed(2) || '0.00'}
                      </button>
                    </div>
                  )}

                  {/* Expanded items */}
                  {isExpanded && p.items && p.items.length > 0 && (
                    <div className="mt-3 bg-surface-container-low rounded-lg p-3 border border-outline-variant/30 relative z-10 space-y-2">
                      {p.items.map((it) => (
                        <div key={it.id} className="flex items-center justify-between text-sm">
                          <div className="flex-1 min-w-0">
                            <p className="text-on-surface font-medium truncate">{it.medicine?.name || `Medicine #${it.medicine_id}`}</p>
                            <p className="text-xs text-on-surface-variant">{it.quantity} × ₹{it.unit_price.toFixed(2)}</p>
                          </div>
                          <span className="text-on-surface font-semibold ml-2">₹{it.total_price.toFixed(2)}</span>
                        </div>
                      ))}
                      <div className="border-t border-outline-variant/30 pt-2 flex justify-between text-sm font-bold">
                        <span className="text-on-surface-variant">Tax (18%):</span>
                        <span className="text-on-surface">₹{(p.total_amount * 0.18).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-sm font-bold">
                        <span className="text-on-surface">Total to pay:</span>
                        <span className="text-primary">₹{(p.total_amount * 1.18).toFixed(2)}</span>
                      </div>
                    </div>
                  )}
                </div>
                <div className="mt-5 pt-3 border-t border-outline-variant flex justify-between items-center relative z-10">
                  <div className="flex gap-2 text-outline">
                    {p.file_path && (
                      <a href={`http://localhost:8001/${p.file_path}`} target="_blank" rel="noreferrer" className="hover:text-primary transition-colors" title="View file">
                        <span className="material-symbols-outlined">visibility</span>
                      </a>
                    )}
                    <button onClick={() => handleDelete(p.id)} className="hover:text-error transition-colors" title="Delete">
                      <span className="material-symbols-outlined">delete</span>
                    </button>
                  </div>
                  {p.status === 'approved' && p.items && p.items.length > 0 && (
                    <button
                      onClick={() => openCheckout(p)}
                      disabled={checkoutId === p.id && placing}
                      className="bg-primary text-on-primary px-4 py-2 rounded-lg text-sm font-semibold hover:bg-primary-container hover:text-on-primary-container transition-colors flex items-center gap-1 disabled:opacity-50"
                    >
                      <span className="material-symbols-outlined text-base">shopping_cart_checkout</span>
                      Checkout
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}