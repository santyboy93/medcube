import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import useAuthStore from '../store/authStore';
import { showToast } from '../utils/toast';
import MedCubeLogo from '../components/MedCubeLogo';

// ── Validators ────────────────────────────────────────────────
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(tab, form) {
  const errs = {};
  if (tab === 'login') {
    if (!form.email) errs.email = 'Email is required.';
    else if (!EMAIL_RE.test(form.email)) errs.email = 'Enter a valid email address.';
    if (!form.password) errs.password = 'Password is required.';
  } else {
    if (!form.first_name.trim()) errs.first_name = 'First name is required.';
    if (!form.last_name.trim()) errs.last_name = 'Last name is required.';
    if (!form.email) errs.email = 'Email is required.';
    else if (!EMAIL_RE.test(form.email)) errs.email = 'Enter a valid email address.';
    if (!form.password) errs.password = 'Password is required.';
    else if (form.password.length < 8) errs.password = 'Password must be at least 8 characters.';
    if (form.confirm_password !== form.password) errs.confirm_password = 'Passwords do not match.';
  }
  return errs;
}

// ── InputField (outside component to prevent remount) ─────────
function Field({ label, name, type, placeholder, value, onChange, error, icon }) {
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';
  return (
    <div className="space-y-1">
      <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">{label}</label>
      <div className="relative">
        {icon && <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xl pointer-events-none">{icon}</span>}
        <input
          type={isPassword ? (show ? 'text' : 'password') : type}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          autoComplete={isPassword ? 'current-password' : 'off'}
          className={`w-full border rounded-lg px-3 py-2.5 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 transition-all ${icon ? 'pl-10' : ''} ${isPassword ? 'pr-10' : ''} ${error ? 'border-red-400 focus:ring-red-200' : 'border-slate-200 focus:ring-blue-200 focus:border-blue-400'}`}
        />
        {isPassword && (
          <button type="button" tabIndex={-1} onClick={() => setShow((s) => !s)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
            <span className="material-symbols-outlined text-lg">{show ? 'visibility_off' : 'visibility'}</span>
          </button>
        )}
      </div>
      {error && <p className="text-xs text-red-500 flex items-center gap-1"><span className="material-symbols-outlined text-sm">error</span>{error}</p>}
    </div>
  );
}

const PERSONAS = [
  { key: 'admin', label: 'Admin', icon: 'admin_panel_settings', desc: 'Manage store & operations' },
  { key: 'user', label: 'User', icon: 'person', desc: 'Shop medicines & track orders' },
  { key: 'guest', label: 'Guest', icon: 'explore', desc: 'Browse offers without an account' },
];

export default function Login() {
  const navigate = useNavigate();
  const { login, logout } = useAuthStore();
  const [persona, setPersona] = useState('user');
  const [tab, setTab] = useState('login');
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetData, setResetData] = useState({ token: '', password: '', confirm_password: '' });
  const [forgotLoading, setForgotLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regForm, setRegForm] = useState({ first_name: '', last_name: '', email: '', password: '', confirm_password: '', phone: '', city: '' });

  const upLogin = (k) => (e) => setLoginForm((p) => ({ ...p, [k]: e.target.value }));
  const upReg = (k) => (e) => setRegForm((p) => ({ ...p, [k]: e.target.value }));
  const upReset = (k) => (e) => setResetData((p) => ({ ...p, [k]: e.target.value }));

  const switchPersona = (p) => {
    setPersona(p);
    setTab('login');
    setFieldErrors({});
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    if (!forgotEmail.trim()) {
      showToast('Please enter your email address.', 'error');
      return;
    }
    setForgotLoading(true);
    try {
      const { data } = await api.post('/api/auth/forgot-password', { email: forgotEmail.trim() });
      setShowForgotModal(false);
      setForgotEmail('');
      // No SMTP in local dev — backend returns a dev token we can use directly.
      if (data?.dev_token) {
        setResetData((p) => ({ ...p, token: data.dev_token }));
        setShowResetModal(true);
        showToast('Reset token generated. Enter your new password below.', 'success');
      } else {
        showToast('Password reset link sent to your email!', 'success');
      }
    } catch (err) {
      showToast(err.response?.data?.detail || 'We couldn’t send the reset link right now. Please try again shortly.', 'error');
    } finally { setForgotLoading(false); }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetData.token.trim()) {
      showToast('Please enter the reset token.', 'error');
      return;
    }
    if (!resetData.password) {
      showToast('Please enter a new password.', 'error');
      return;
    }
    if (resetData.password.length < 8) {
      showToast('Password must be at least 8 characters.', 'error');
      return;
    }
    if (resetData.confirm_password !== resetData.password) {
      showToast('Passwords do not match.', 'error');
      return;
    }
    setResetLoading(true);
    try {
      await api.post('/api/auth/reset-password', { token: resetData.token.trim(), password: resetData.password });
      showToast('Password reset successful! Please login with your new password.', 'success');
      setShowResetModal(false);
      setResetData({ token: '', password: '', confirm_password: '' });
      setTab('login');
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to reset password. Token may be invalid or expired.', 'error');
    } finally { setResetLoading(false); }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    const errs = validate('login', loginForm);
    if (Object.keys(errs).length) { setFieldErrors(errs); return; }
    setFieldErrors({}); setLoading(true);
    try {
      const { data } = await api.post('/api/auth/login', { email: loginForm.email, password: loginForm.password });
      if (persona === 'admin' && data.user.role !== 'admin') {
        logout();
        showToast('This account isn’t set up as an admin. Please switch to the "User" tab to sign in.', 'error');
        return;
      }
      login(data.user, data.access_token);
      navigate(persona === 'admin' ? '/admin' : '/');
    } catch (err) {
      showToast(err.response?.data?.detail || 'We couldn’t sign you in. Please double-check your email and password.', 'error');
    } finally { setLoading(false); }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    const errs = validate('register', regForm);
    if (Object.keys(errs).length) { setFieldErrors(errs); return; }
    setFieldErrors({}); setLoading(true);
    try {
      const payload = { email: regForm.email, password: regForm.password, first_name: regForm.first_name, last_name: regForm.last_name, phone: regForm.phone || undefined, city: regForm.city || undefined };
      const { data } = await api.post('/api/auth/register', payload);
      login(data.user, data.access_token);
      navigate('/');
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (typeof detail === 'string' && detail.includes('Email')) setFieldErrors({ email: detail });
      else showToast(detail || 'We couldn’t create your account. Please try again in a moment.', 'error');
    } finally { setLoading(false); }
  };

  const showSignup = persona === 'user';

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-100 via-blue-50 to-indigo-100 px-4 py-10">
      <div className="w-full max-w-3xl bg-white rounded-2xl shadow-2xl overflow-hidden flex min-h-[560px]">

        {/* Left branding panel */}
        <div className="hidden md:flex flex-col items-center justify-center w-5/12 bg-gradient-to-br from-blue-50 to-indigo-100 p-10">
          <div className="w-20 h-20 rounded-2xl bg-white shadow-lg flex items-center justify-center mb-4">
            <MedCubeLogo size={56} />
          </div>
          <h1 className="text-2xl font-bold text-primary mb-2">MedCube</h1>
          <p className="text-center text-sm text-slate-500 leading-relaxed">
            Your partner in digital healthcare.<br />Secure, reliable, and accessible.
          </p>
          <div className="mt-8 w-full space-y-2">
            {['Prescription management', 'Real-time order tracking', 'Admin store control'].map((f) => (
              <div key={f} className="flex items-center gap-2 text-xs text-slate-600">
                <span className="material-symbols-outlined text-green-500 text-base icon-filled">check_circle</span>{f}
              </div>
            ))}
          </div>
        </div>

          {/* Right form panel */}
        <div className="flex-1 flex flex-col p-8 md:p-10">
          {/* Persona selector */}
          <div className="grid grid-cols-3 gap-2 mb-6">
            {PERSONAS.map((p) => (
              <button key={p.key} type="button" onClick={() => switchPersona(p.key)}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl border p-3 text-center transition-all ${persona === p.key ? 'border-primary bg-blue-50 ring-2 ring-primary/20' : 'border-slate-200 hover:border-primary/50'}`}>
                <span className="material-symbols-outlined text-primary text-2xl">{p.icon}</span>
                <span className={`text-xs font-bold ${persona === p.key ? 'text-primary' : 'text-slate-600'}`}>{p.label}</span>
                <span className="text-[10px] text-slate-400 leading-tight">{p.desc}</span>
              </button>
            ))}
          </div>

          {/* GUEST */}
          {persona === 'guest' ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center space-y-4">
              <span className="material-symbols-outlined text-5xl text-primary">explore</span>
              <h2 className="text-xl font-bold text-slate-800">Continue as Guest</h2>
              <p className="text-sm text-slate-500 max-w-xs">
                Browse offers, prices and products freely. You'll be asked to sign in only when you place an order at checkout.
              </p>
              <button onClick={() => navigate('/orders')}
                className="w-full bg-primary text-on-primary py-3 rounded-lg text-sm font-bold hover:bg-primary-container hover:text-on-primary-container transition-colors flex items-center justify-center gap-2">
                <span className="material-symbols-outlined text-base">arrow_forward</span> Start Browsing
              </button>
              <p className="text-xs text-slate-400 mt-2">You'll need to sign in at checkout to place an order.</p>
            </div>
          ) : (
            <>
              {/* Tabs (Sign Up hidden for admin) */}
              <div className="flex border-b border-slate-200 mb-6">
                {(['login', ...(showSignup ? ['signup'] : [])]).map((t) => (
                  <button key={t} onClick={() => { setTab(t); setServerError(''); setFieldErrors({}); }}
                    className={`flex-1 py-2.5 text-sm font-semibold capitalize transition-colors border-b-2 ${tab === t ? 'border-primary text-primary' : 'border-transparent text-slate-400 hover:text-slate-600'}`}>
                    {t === 'login' ? (persona === 'admin' ? 'Admin Login' : 'Login') : 'Sign Up'}
                  </button>
                ))}
              </div>

              {/* LOGIN FORM */}
              {tab === 'login' && (
                <form onSubmit={handleLogin} className="space-y-4 flex-1 flex flex-col" noValidate>
                  <h2 className="text-xl font-bold text-slate-800">
                    {persona === 'admin' ? 'Admin Sign In' : 'Welcome Back'}
                  </h2>
                  {persona === 'admin' && (
                    <div className="bg-blue-50 border border-blue-100 text-blue-700 text-xs rounded-lg px-3 py-2">
                      Use your admin credentials. Demo: <b>admin@medcube.com</b> / <b>admin123</b>
                    </div>
                  )}
                  <Field label="Email Address" name="email" type="email" placeholder="you@example.com"
                    value={loginForm.email} onChange={upLogin('email')} error={fieldErrors.email} icon="mail" />
                  <Field label="Password" name="password" type="password" placeholder="••••••••"
                    value={loginForm.password} onChange={upLogin('password')} error={fieldErrors.password} icon="lock" />
                  <div className="flex items-center justify-between text-sm">
                    <label className="flex items-center gap-2 text-slate-500 cursor-pointer">
                      <input type="checkbox" className="rounded border-slate-300" />Remember me
                    </label>
                    <button type="button" onClick={() => { setShowForgotModal(true); setForgotEmail(loginForm.email); }} className="text-primary hover:underline text-xs font-semibold">Forgot Password?</button>
                  </div>
                  <button type="submit" disabled={loading}
                    className="w-full bg-primary text-on-primary py-3 rounded-lg text-sm font-bold hover:bg-primary-container hover:text-on-primary-container transition-colors flex items-center justify-center gap-2 disabled:opacity-60 mt-auto">
                    {loading ? <span className="material-symbols-outlined animate-spin text-lg">progress_activity</span> : null}
                    {loading ? 'Signing in...' : (persona === 'admin' ? 'Sign in as Admin' : 'Login')}
                  </button>
                  <div className="relative flex items-center gap-3 my-1">
                    <div className="flex-1 h-px bg-slate-200" /><span className="text-xs text-slate-400">Or continue with</span><div className="flex-1 h-px bg-slate-200" />
                  </div>
                  <div className="grid grid-cols-1 gap-3">
                    <button type="button" onClick={() => alert('Google sign-in coming soon!')}
                      className="flex items-center justify-center gap-2 border border-slate-200 rounded-lg py-2 text-sm text-slate-600 hover:bg-slate-50 transition-colors">
                      <span className="material-symbols-outlined text-base">mail</span>Google
                    </button>
                  </div>
                  {persona === 'user' && (
                    <p className="text-center text-xs text-slate-400 mt-2">Demo: demo@medcube.com / demo123</p>
                  )}
                </form>
              )}

              {/* SIGNUP FORM */}
              {tab === 'signup' && (
                <form onSubmit={handleRegister} className="space-y-3 flex-1 flex flex-col overflow-y-auto" noValidate>
                  <h2 className="text-xl font-bold text-slate-800">Create Account</h2>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="First Name *" name="first_name" type="text" placeholder="Jane"
                      value={regForm.first_name} onChange={upReg('first_name')} error={fieldErrors.first_name} />
                    <Field label="Last Name *" name="last_name" type="text" placeholder="Doe"
                      value={regForm.last_name} onChange={upReg('last_name')} error={fieldErrors.last_name} />
                  </div>
                  <Field label="Email Address *" name="email" type="email" placeholder="jane@example.com"
                    value={regForm.email} onChange={upReg('email')} error={fieldErrors.email} icon="mail" />
                  <Field label="Password * (min 8 chars)" name="password" type="password" placeholder="••••••••"
                    value={regForm.password} onChange={upReg('password')} error={fieldErrors.password} icon="lock" />
                  <Field label="Confirm Password *" name="confirm_password" type="password" placeholder="••••••••"
                    value={regForm.confirm_password} onChange={upReg('confirm_password')} error={fieldErrors.confirm_password} icon="lock" />
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Phone (optional)" name="phone" type="tel" placeholder="+91 98765 43210"
                      value={regForm.phone} onChange={upReg('phone')} error={fieldErrors.phone} />
                    <Field label="City (optional)" name="city" type="text" placeholder="Chennai"
                      value={regForm.city} onChange={upReg('city')} error={fieldErrors.city} />
                  </div>
                  <button type="submit" disabled={loading}
                    className="w-full bg-primary text-on-primary py-3 rounded-lg text-sm font-bold hover:bg-primary-container hover:text-on-primary-container transition-colors flex items-center justify-center gap-2 disabled:opacity-60 mt-auto">
                    {loading ? <span className="material-symbols-outlined animate-spin text-lg">progress_activity</span> : <span className="material-symbols-outlined text-lg">person_add</span>}
                    {loading ? 'Creating account...' : 'Create Account'}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 py-3 px-6 flex flex-col md:flex-row items-center justify-between text-xs text-slate-500 gap-2">
        <span className="font-bold text-primary">MedCube</span>
        <div className="flex gap-4">
          {['Call Support', 'Email Us', 'Live Chat', 'Privacy Policy', 'Terms of Service'].map((l) => (
            <button key={l} className="hover:text-primary transition-colors">{l}</button>
          ))}
        </div>
        <span>© 2024 MedCube Healthcare. All rights reserved.</span>
      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setShowForgotModal(false)}>
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold text-on-surface mb-4">Forgot Password</h2>
            <p className="text-sm text-on-surface-variant mb-4">Enter your email address and we'll send you a password reset link.</p>
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Email Address</label>
                <input type="email" className="mc-input" placeholder="you@example.com" value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} required />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowForgotModal(false)} className="flex-1 border border-outline-variant text-on-surface py-2 rounded-lg font-semibold hover:bg-surface-container transition-colors">Cancel</button>
                <button type="submit" disabled={forgotLoading} className="flex-1 mc-btn-primary">
                  {forgotLoading ? <span className="material-symbols-outlined animate-spin">progress_activity</span> : <span className="material-symbols-outlined">send</span>}
                  {forgotLoading ? 'Sending...' : 'Send Reset Link'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setShowResetModal(false)}>
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold text-on-surface mb-4">Reset Password</h2>
            <p className="text-sm text-on-surface-variant mb-4">Enter the reset token from your email and your new password.</p>
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Reset Token</label>
                <input type="text" className="mc-input" placeholder="Enter token from email" value={resetData.token} onChange={upReset('token')} required />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">New Password (min 8 chars)</label>
                <input type="password" className="mc-input" placeholder="••••••••" value={resetData.password} onChange={upReset('password')} required />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Confirm New Password</label>
                <input type="password" className="mc-input" placeholder="••••••••" value={resetData.confirm_password} onChange={upReset('confirm_password')} required />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowResetModal(false)} className="flex-1 border border-outline-variant text-on-surface py-2 rounded-lg font-semibold hover:bg-surface-container transition-colors">Cancel</button>
                <button type="submit" disabled={resetLoading} className="flex-1 mc-btn-primary">
                  {resetLoading ? <span className="material-symbols-outlined animate-spin">progress_activity</span> : <span className="material-symbols-outlined">lock_reset</span>}
                  {resetLoading ? 'Resetting...' : 'Reset Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
