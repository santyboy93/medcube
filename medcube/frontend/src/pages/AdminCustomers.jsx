import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { showToast } from '../utils/toast';
import useAuthStore from '../store/authStore';

const ROLE_LABEL = { admin: 'Admin', customer: 'Customer' };

export default function AdminCustomers() {
  const navigate = useNavigate();
  const { user: me } = useAuthStore();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = () => {
    setLoading(true);
    api.get('/api/admin/users')
      .then((r) => setUsers(r.data))
      .catch(() => setUsers([]))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const toggleActive = async (u) => {
    setBusyId(u.id);
    try {
      await api.patch(`/api/admin/users/${u.id}`, { is_active: !u.is_active });
      showToast(`${u.first_name} ${u.last_name} ${u.is_active ? 'deactivated' : 'activated'}.`, 'success');
      load();
    } catch (e) {
      showToast(e.response?.data?.detail || 'Update failed.', 'error');
    } finally { setBusyId(null); }
  };

  const toggleRole = async (u) => {
    const newRole = u.role === 'admin' ? 'customer' : 'admin';
    if (u.id === me?.id) { showToast('You cannot change your own role.', 'warning'); return; }
    setBusyId(u.id);
    try {
      await api.patch(`/api/admin/users/${u.id}`, { role: newRole });
      showToast(`${u.first_name} ${u.last_name} is now ${ROLE_LABEL[newRole]}.`, 'success');
      load();
    } catch (e) {
      showToast(e.response?.data?.detail || 'Update failed.', 'error');
    } finally { setBusyId(null); }
  };

  const remove = async (u) => {
    if (u.id === me?.id) { showToast('You cannot delete your own account.', 'warning'); return; }
    if (!window.confirm(`Delete customer ${u.first_name} ${u.last_name} (${u.email})? This cannot be undone.`)) return;
    setBusyId(u.id);
    try {
      await api.delete(`/api/admin/users/${u.id}`);
      showToast('Customer deleted.', 'success');
      load();
    } catch (e) {
      showToast(e.response?.data?.detail || 'Delete failed.', 'error');
    } finally { setBusyId(null); }
  };

  if (loading) return (
    <div className="flex-grow flex items-center justify-center">
      <span className="material-symbols-outlined animate-spin text-primary text-4xl">progress_activity</span>
    </div>
  );

  return (
    <div className="flex-grow w-full max-w-app mx-auto px-4 md:px-12 py-6 space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-on-surface">Customers</h1>
        <p className="text-on-surface-variant mt-1">{users.length} registered users. Manage accounts, roles and access.</p>
      </header>

      <section className="bg-surface-container-lowest rounded-xl shadow-level-1 border border-outline-variant/30 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-on-surface-variant border-b border-outline-variant bg-surface-container-low">
                <th className="py-3 px-4 font-semibold">Name</th>
                <th className="py-3 px-4 font-semibold">Email</th>
                <th className="py-3 px-4 font-semibold">Role</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold">City</th>
                <th className="py-3 px-4 font-semibold">Orders</th>
                <th className="py-3 px-4 font-semibold">Joined</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-outline-variant/20 hover:bg-surface-container transition-colors">
                  <td className="py-3 px-4 font-medium text-on-surface">{u.first_name} {u.last_name}{u.id === me?.id && <span className="ml-1 text-xs text-primary">(you)</span>}</td>
                  <td className="py-3 px-4 text-on-surface-variant">{u.email}</td>
                  <td className="py-3 px-4">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${u.role === 'admin' ? 'bg-primary-container text-on-primary-container' : 'bg-surface-container-high text-on-surface-variant'}`}>{ROLE_LABEL[u.role] || u.role}</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${u.is_active ? 'bg-secondary-container text-on-secondary-container' : 'bg-error-container text-on-error-container'}`}>{u.is_active ? 'Active' : 'Inactive'}</span>
                  </td>
                  <td className="py-3 px-4 text-on-surface-variant">{u.city || '—'}</td>
                  <td className="py-3 px-4 text-on-surface">{u.order_count}</td>
                  <td className="py-3 px-4 text-on-surface-variant">{new Date(u.created_at).toLocaleDateString()}</td>
                  <td className="py-3 px-4">
                    <div className="flex justify-end gap-1.5">
                      <button onClick={() => toggleActive(u)} disabled={busyId === u.id} title={u.is_active ? 'Deactivate' : 'Activate'} className="p-2 rounded-lg text-on-surface-variant hover:bg-surface-container-high transition-colors disabled:opacity-50">
                        <span className="material-symbols-outlined text-base">{u.is_active ? 'block' : 'check_circle'}</span>
                      </button>
                      <button onClick={() => toggleRole(u)} disabled={busyId === u.id || u.id === me?.id} title="Toggle role" className="p-2 rounded-lg text-primary hover:bg-surface-container-high transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
                        <span className="material-symbols-outlined text-base">swap_horiz</span>
                      </button>
                      <button onClick={() => remove(u)} disabled={busyId === u.id || u.id === me?.id} title="Delete" className="p-2 rounded-lg text-error hover:bg-error-container transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
                        <span className="material-symbols-outlined text-base">delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
