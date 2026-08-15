import { useEffect, useState } from 'react';
import api from '../api/client';
import { showToast } from '../utils/toast';

const statusLabel = (s) => ({ open: 'Open', in_progress: 'In Progress', resolved: 'Resolved' }[s] || s);
const statusColor = (s) => ({ open: 'text-error', in_progress: 'text-warning', resolved: 'text-success' }[s] || 'text-on-surface-variant');

export default function AdminTickets() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => {
    setLoading(true);
    api.get('/api/admin/tickets')
      .then((r) => { setTickets(r.data); if (selected) setSelected(r.data.find((t) => t.id === selected.id) || null); })
      .catch(() => setTickets([]))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const sendReply = async () => {
    if (!reply.trim() || !selected) return;
    setBusy(true);
    try {
      await api.post(`/api/admin/tickets/${selected.id}/reply`, { message: reply.trim() });
      setReply('');
      load();
      showToast('Reply sent successfully!', 'success');
    } catch (e) {
      const msg = e.response?.data?.detail || 'Failed to send reply. Please try again.';
      showToast(msg, 'error');
    } finally {
      setBusy(false);
    }
  };

  const changeStatus = async (status) => {
    if (!selected) return;
    setBusy(true);
    try {
      await api.patch(`/api/admin/tickets/${selected.id}`, { status });
      load();
      showToast('Ticket status updated!', 'success');
    } catch (e) {
      const msg = e.response?.data?.detail || 'Failed to update status. Please try again.';
      showToast(msg, 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return (
    <div className="flex-grow flex items-center justify-center">
      <span className="material-symbols-outlined animate-spin text-primary text-4xl">progress_activity</span>
    </div>
  );

  return (
    <div className="flex-grow w-full max-w-app mx-auto px-4 md:px-12 py-6 space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-on-surface">Support Tickets</h1>
        <p className="text-on-surface-variant mt-1">Respond to customer queries and update ticket status.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* List */}
        <div className="md:col-span-5 space-y-3">
          {tickets.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-on-surface-variant">
              <span className="material-symbols-outlined text-6xl mb-3">support_agent</span>
              <p className="font-semibold">No tickets yet.</p>
            </div>
          ) : (
            tickets.map((t) => (
              <button
                key={t.id}
                onClick={() => setSelected(t)}
                className={`w-full text-left rounded-xl border p-4 transition-colors ${selected?.id === t.id ? 'border-primary bg-surface-container' : 'border-outline-variant bg-surface-container-lowest hover:bg-surface-container'}`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-on-surface text-sm truncate">#{t.id} · {t.subject}</span>
                  <span className={`text-xs font-semibold ${statusColor(t.status)}`}>{statusLabel(t.status)}</span>
                </div>
                <p className="text-xs text-on-surface-variant mt-1 line-clamp-2">{t.message}</p>
                {t.user_email && (
                  <p className="text-xs text-on-surface-variant mt-1 flex items-center gap-1">
                    <span className="material-symbols-outlined text-base">email</span>
                    {t.user_email}
                  </p>
                )}
                {t.user_name && (
                  <p className="text-xs text-on-surface-variant mt-1 flex items-center gap-1">
                    <span className="material-symbols-outlined text-base">person</span>
                    {t.user_name}
                  </p>
                )}
              </button>
            ))
          )}
        </div>

        {/* Thread */}
        <div className="md:col-span-7">
          {!selected ? (
            <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/30 p-10 text-center text-on-surface-variant">
              Select a ticket to view the conversation.
            </div>
          ) : (
            <div className="bg-surface-container-lowest rounded-xl shadow-level-1 border border-outline-variant/30 p-5 flex flex-col h-full">
              <div className="flex items-start justify-between gap-3 border-b border-outline-variant/30 pb-3">
                <div>
                  <h2 className="text-lg font-bold text-on-surface">#{selected.id} · {selected.subject}</h2>
                  <p className="text-xs text-on-surface-variant">Opened {new Date(selected.created_at).toLocaleString()}</p>
                  {selected.user_email && (
                    <p className="text-xs text-on-surface-variant mt-1 flex items-center gap-1">
                      <span className="material-symbols-outlined text-base">email</span>
                      {selected.user_email}
                    </p>
                  )}
                  {selected.user_name && (
                    <p className="text-xs text-on-surface-variant mt-1 flex items-center gap-1">
                      <span className="material-symbols-outlined text-base">person</span>
                      {selected.user_name}
                    </p>
                  )}
                </div>
                <select
                  value={selected.status}
                  disabled={busy}
                  onChange={(e) => changeStatus(e.target.value)}
                  className="bg-surface-container-lowest border border-outline-variant rounded-lg px-2 py-1.5 text-sm text-on-surface focus:border-primary outline-none"
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>

              <div className="flex-grow space-y-3 py-4 max-h-[50vh] overflow-y-auto">
                {selected.conversation?.map((m, i) => (
                  <div key={i} className={`flex ${m.sender === 'admin' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] px-3 py-2 rounded-2xl text-sm ${m.sender === 'admin' ? 'bg-primary text-on-primary rounded-br-sm' : 'bg-surface-container-high text-on-surface rounded-bl-sm'}`}>
                      <p>{m.message}</p>
                      <p className="text-[10px] opacity-70 mt-1">{new Date(m.at).toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-outline-variant/30 pt-3 flex items-end gap-2">
                <textarea
                  rows={2}
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="Type your reply as admin…"
                  className="flex-grow bg-surface-container-lowest border border-outline-variant rounded-lg p-2 text-sm text-on-surface focus:border-primary outline-none resize-none"
                />
                <button
                  onClick={sendReply}
                  disabled={busy || !reply.trim()}
                  className="bg-primary text-on-primary px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-primary-container hover:text-on-primary-container transition-colors disabled:opacity-60 flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-base">send</span>
                  Send
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
