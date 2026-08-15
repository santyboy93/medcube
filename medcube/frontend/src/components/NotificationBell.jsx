import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import useAuthStore from '../store/authStore';

export default function NotificationBell() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);
  const popoverRef = useRef(null);

  const load = async () => {
    try {
      setLoading(true);
      const [c, l] = await Promise.all([
        api.get('/api/notifications/unread-count'),
        api.get('/api/notifications?unread=true&limit=10'),
      ]);
      setUnread(c.data);
      setList(l.data || []);
    } catch {
      setUnread(0);
      setList([]);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);
  // refresh count when the popover is opened
  useEffect(() => { if (open) load(); }, [open]);
  // periodic refresh
  useEffect(() => {
    const id = setInterval(load, 45000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onDoc = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const handleOpen = async (n) => {
    try { await api.patch(`/api/notifications/${n.id}/read`); } catch {}
    setUnread((c) => Math.max(0, c - 1));
    setOpen(false);
    if (n.link) navigate(n.link, { replace: true });
  };

  const markAll = async () => {
    for (const n of list) {
      try { await api.patch(`/api/notifications/${n.id}/read`); } catch {}
    }
    setUnread(0);
    setList([]);
  };

  const getNotifIcon = (type) => {
    const icons = {
      order_status: 'receipt_long',
      new_order: 'shopping_cart',
      return_request: 'assignment_return',
      low_stock: 'inventory_2',
      out_of_stock: 'inventory_2',
      new_offer: 'sell',
      new_ticket: 'help',
      ticket_reply: 'chat',
      wishlist_stockout: 'favorite',
      prescription_approval: 'description',
      maintenance: 'build',
    };
    return icons[type] || 'notifications';
  };

  const getNotifColor = (type) => {
    const colors = {
      order_status: 'text-primary',
      new_order: 'text-secondary',
      return_request: 'text-warning',
      low_stock: 'text-warning',
      out_of_stock: 'text-error',
      new_offer: 'text-tertiary',
      new_ticket: 'text-primary',
      ticket_reply: 'text-secondary',
      wishlist_stockout: 'text-error',
      prescription_approval: 'text-primary',
      maintenance: 'text-on-surface-variant',
    };
    return colors[type] || 'text-primary';
  };

  if (!user) return null;

  return (
    <div className="relative" ref={popoverRef}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative p-2 rounded-full hover:bg-surface-container transition-colors text-on-surface-variant hover:text-primary"
        title="Notifications"
      >
        <span className="material-symbols-outlined">notifications</span>
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 bg-error text-on-error text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed top-16 right-4 z-50 w-80 max-w-[90vw] bg-surface-container-lowest border border-outline-variant rounded-xl shadow-level-2 overflow-hidden">
          <div className="flex items-center justify-between p-3 border-b border-outline-variant">
            <h3 className="text-sm font-bold text-on-surface">Notifications</h3>
            {unread > 0 && (
              <button onClick={markAll} className="text-xs text-primary font-semibold hover:underline">
                Mark all read
              </button>
            )}
          </div>
          {loading && list.length === 0 ? (
            <div className="p-4 text-center text-sm text-on-surface-variant">Loading…</div>
          ) : list.length === 0 ? (
            <div className="p-4 text-center text-sm text-on-surface-variant">No unread notifications.</div>
          ) : (
            <ul className="max-h-80 overflow-y-auto">
              {list.map((n) => (
                <li key={n.id} className="p-3 border-b border-outline-variant/20 last:border-0 hover:bg-surface-container transition-colors cursor-pointer" onClick={() => handleOpen(n)}>
                  <div className="flex gap-2.5">
                    <span className={`material-symbols-outlined text-base ${n.is_read ? 'text-outline' : getNotifColor(n.type)}`}>
                      {getNotifIcon(n.type)}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-semibold ${n.is_read ? 'text-on-surface-variant' : 'text-on-surface'}`}>{n.title}</p>
                      <p className="text-xs text-on-surface-variant line-clamp-2">{n.message}</p>
                      <p className="text-[10px] text-outline mt-0.5">{new Date(n.created_at).toLocaleString()}</p>
                    </div>
                    {!n.is_read && <div className="w-2 h-2 rounded-full bg-primary shrink-0 mt-1.5" />}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
