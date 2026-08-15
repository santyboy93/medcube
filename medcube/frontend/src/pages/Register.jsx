import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/client';
import useAuthStore from '../store/authStore';
import MedCubeLogo from '../components/MedCubeLogo';

export default function Register() {
  const [form, setForm] = useState({ email: '', password: '', first_name: '', last_name: '', phone: '', city: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuthStore();
  const navigate = useNavigate();

  const update = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/api/auth/register', form);
      login(data.user, data.access_token);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.detail || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const fields = [
    { key: 'first_name', label: 'First Name', type: 'text', placeholder: 'Jane', icon: 'person', required: true },
    { key: 'last_name', label: 'Last Name', type: 'text', placeholder: 'Doe', icon: 'person', required: true },
    { key: 'email', label: 'Email', type: 'email', placeholder: 'jane@example.com', icon: 'mail', required: true },
    { key: 'password', label: 'Password', type: 'password', placeholder: 'Min 6 characters', icon: 'lock', required: true },
    { key: 'phone', label: 'Phone (optional)', type: 'tel', placeholder: '+91 98765 43210', icon: 'phone', required: false },
    { key: 'city', label: 'City (optional)', type: 'text', placeholder: 'Chennai', icon: 'location_city', required: false },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-8">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 text-primary">
            <MedCubeLogo size={40} />
            <span className="text-3xl font-bold">MedCube</span>
          </Link>
          <p className="mt-2 text-on-surface-variant text-sm">Create your free account</p>
        </div>

        <div className="bg-surface-container-lowest rounded-2xl p-8 shadow-level-2 border border-outline-variant">
          <h1 className="text-2xl font-bold text-on-surface mb-6">Create Account</h1>

          {error && (
            <div className="bg-error-container text-on-error-container text-sm rounded-lg px-4 py-3 mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-base">error</span>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {fields.slice(0, 2).map((f) => (
                <div key={f.key}>
                  <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider mb-1.5 block">{f.label}</label>
                  <input type={f.type} placeholder={f.placeholder} className="mc-input" value={form[f.key]} onChange={update(f.key)} required={f.required} />
                </div>
              ))}
            </div>
            {fields.slice(2).map((f) => (
              <div key={f.key}>
                <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider mb-1.5 block">{f.label}</label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-xl">{f.icon}</span>
                  <input type={f.type} placeholder={f.placeholder} className="mc-input pl-10" value={form[f.key]} onChange={update(f.key)} required={f.required} />
                </div>
              </div>
            ))}
            <button type="submit" disabled={loading} className="mc-btn-primary w-full mt-2">
              {loading ? <span className="material-symbols-outlined animate-spin">progress_activity</span> : <span className="material-symbols-outlined">person_add</span>}
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-sm text-on-surface-variant mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-primary font-semibold hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
