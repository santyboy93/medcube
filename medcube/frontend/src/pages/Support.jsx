import { useEffect, useState } from 'react';
import api from '../api/client';
import useAuthStore from '../store/authStore';
import { showToast } from '../utils/toast';

const FAQS = [
  { q: 'How do I upload a prescription?', a: 'Go to Manage Prescriptions and tap "Upload New Prescription". Supported formats: JPG, PNG, PDF.' },
  { q: 'What is the delivery timeline?', a: 'Orders are typically delivered within 2-3 business days. Express delivery is available in select areas.' },
  { q: 'Can I return a medicine?', a: 'Yes, you can initiate a return within 7 days of delivery from Order History. Returns are only accepted for sealed, unexpired items.' },
  { q: 'How do I cancel my order?', a: 'You can cancel any order that has not yet been shipped from Order History or Order Tracking.' },
  { q: 'Is my prescription data secure?', a: 'All medical data is encrypted and stored securely. We comply with applicable healthcare data protection regulations.' },
];

const CONTACT = [
  { icon: 'call', title: 'Call Us', sub: 'Mon–Sat, 9am–9pm', value: '+1-800-MED-CUBE', color: 'bg-primary-fixed text-primary', action: 'tel:+18006332823' },
  { icon: 'mail', title: 'Email Support', sub: 'Response within 24 hours', value: 'support@medcube.com', color: 'bg-secondary-container text-secondary', action: 'mailto:support@medcube.com' },
  { icon: 'chat', title: 'Live Chat', sub: 'Instant response, 24/7', value: 'Start a chat session', color: 'bg-surface-container-high text-on-surface', action: 'chat' },
];

export default function Support() {
  const { user } = useAuthStore();
  const [tickets, setTickets] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(true);
  const [newTicket, setNewTicket] = useState({ subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [faqOpen, setFaqOpen] = useState(null);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [busyReply, setBusyReply] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    if (user) {
      api.get('/api/tickets').then((r) => setTickets(r.data)).finally(() => setLoadingTickets(false));
    }
  }, [user]);

  const handleSubmitTicket = async (e) => {
    e.preventDefault();
    if (!newTicket.subject || !newTicket.message) return;
    setSubmitting(true);
    try {
      const { data } = await api.post('/api/tickets', newTicket);
      setTickets((prev) => [data, ...prev]);
      setNewTicket({ subject: '', message: '' });
      setSubmitted(true);
      setTimeout(() => setSubmitted(false), 4000);
    } catch { showToast('We couldn’t submit your ticket. Please try again.', 'error'); } finally { setSubmitting(false); }
  };

  const openTicket = async (id) => {
    try {
      const { data } = await api.get(`/api/tickets/${id}`);
      setSelected(data);
      setReplyText('');
    } catch { showToast('We couldn’t open this ticket. Please try again.', 'error'); }
  };

  const closeTicket = () => { setSelected(null); setReplyText(''); };

  const handleReply = async (e) => {
    e.preventDefault();
    const text = replyText.trim();
    if (!text || busyReply || !selected) return;
    setBusyReply(true);
    try {
      const { data } = await api.post(`/api/tickets/${selected.id}/reply`, { message: text });
      setSelected(data);
      setReplyText('');
      setTickets((prev) => prev.map((t) => (t.id === data.id ? { ...t, conversation: data.conversation } : t)));
    } catch { showToast('We couldn’t send your reply. Please try again.', 'error'); } finally { setBusyReply(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this ticket permanently?')) return;
    setDeletingId(id);
    try {
      await api.delete(`/api/tickets/${id}`);
      setTickets((prev) => prev.filter((t) => t.id !== id));
      if (selected?.id === id) closeTicket();
    } catch { showToast('We couldn’t delete this ticket. Please try again.', 'error'); } finally { setDeletingId(null); }
  };

  return (
    <div className="flex-grow w-full max-w-app mx-auto px-4 md:px-12 py-6 space-y-8">
      {/* Hero Search */}
      <section className="bg-gradient-to-r from-primary to-primary-container rounded-2xl p-8 md:p-12 text-on-primary relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-40 h-40 bg-on-primary rounded-full opacity-5" />
        <div className="absolute -left-8 -bottom-8 w-32 h-32 bg-on-primary rounded-full opacity-5" />
        <div className="relative z-10 max-w-xl mx-auto text-center">
          <h1 className="text-3xl md:text-4xl font-bold mb-2">How can we help you?</h1>
          <p className="text-on-primary/80 mb-6">Search our knowledge base or reach out to our support team.</p>
          <div className="relative">
            <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant">search</span>
            <input
              className="w-full pl-12 pr-4 py-3.5 rounded-xl text-on-surface bg-surface-container-lowest placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-on-primary/50 text-base"
              placeholder="e.g. How to track my order..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </section>

      {/* Contact Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {CONTACT.map((c) =>
          c.action === 'chat' ? (
            <button
              key={c.title}
              onClick={() => window.dispatchEvent(new Event('medcube:open-chat'))}
              className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col items-start shadow-level-1 hover:shadow-level-2 transition-shadow group text-left"
            >
              <div className={`p-2.5 rounded-xl mb-4 ${c.color}`}>
                <span className="material-symbols-outlined icon-filled text-2xl">{c.icon}</span>
              </div>
              <h3 className="font-bold text-on-surface text-lg group-hover:text-primary transition-colors">{c.title}</h3>
              <p className="text-sm text-on-surface-variant mb-2">{c.sub}</p>
              <p className="text-sm font-semibold text-primary">{c.value}</p>
            </button>
          ) : (
            <a key={c.title} href={c.action} className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col items-start shadow-level-1 hover:shadow-level-2 transition-shadow group">
              <div className={`p-2.5 rounded-xl mb-4 ${c.color}`}>
                <span className="material-symbols-outlined icon-filled text-2xl">{c.icon}</span>
              </div>
              <h3 className="font-bold text-on-surface text-lg group-hover:text-primary transition-colors">{c.title}</h3>
              <p className="text-sm text-on-surface-variant mb-2">{c.sub}</p>
              <p className="text-sm font-semibold text-primary">{c.value}</p>
            </a>
          )
        )}
      </section>

      {/* Two-col: FAQs + Ticket Form */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* FAQs */}
        <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-level-1">
          <h2 className="text-xl font-bold text-on-surface mb-5 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">quiz</span>
            Frequently Asked Questions
          </h2>
          <div className="space-y-2">
            {FAQS.filter((f) => !search || f.q.toLowerCase().includes(search.toLowerCase())).map((faq, i) => (
              <div key={i} className="border border-outline-variant rounded-lg overflow-hidden">
                <button
                  onClick={() => setFaqOpen(faqOpen === i ? null : i)}
                  className="w-full text-left px-4 py-3 flex justify-between items-center hover:bg-surface-container-low transition-colors"
                >
                  <span className="text-sm font-semibold text-on-surface">{faq.q}</span>
                  <span className={`material-symbols-outlined text-primary transition-transform duration-200 ${faqOpen === i ? 'rotate-180' : ''}`}>expand_more</span>
                </button>
                {faqOpen === i && (
                  <div className="px-4 pb-4 text-sm text-on-surface-variant border-t border-outline-variant/50 pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Ticket Form + History */}
        <section className="space-y-5">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-level-1">
            <h2 className="text-xl font-bold text-on-surface mb-5 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">support_agent</span>
              Submit a Support Ticket
            </h2>
            {submitted && (
              <div className="bg-secondary-container text-on-secondary-container rounded-lg px-4 py-3 text-sm flex items-center gap-2 mb-4">
                <span className="material-symbols-outlined text-base icon-filled">check_circle</span>
                Ticket submitted! Our team will reach out soon.
              </div>
            )}
            {!user ? (
              <p className="text-on-surface-variant text-sm">Please <a href="/login" className="text-primary font-semibold hover:underline">sign in</a> to submit a support ticket.</p>
            ) : (
              <form onSubmit={handleSubmitTicket} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Subject</label>
                  <input className="mc-input" placeholder="e.g. Order not delivered, Prescription issue..." value={newTicket.subject} onChange={(e) => setNewTicket({ ...newTicket, subject: e.target.value })} required />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Message</label>
                  <textarea className="mc-input resize-none" rows={4} placeholder="Describe your issue in detail..." value={newTicket.message} onChange={(e) => setNewTicket({ ...newTicket, message: e.target.value })} required />
                </div>
                <button type="submit" disabled={submitting} className="mc-btn-primary w-full">
                  {submitting ? <span className="material-symbols-outlined animate-spin">progress_activity</span> : <span className="material-symbols-outlined">send</span>}
                  {submitting ? 'Submitting...' : 'Submit Ticket'}
                </button>
              </form>
            )}
          </div>

          {/* Ticket History */}
          {user && (
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-level-1">
              <h3 className="font-bold text-on-surface mb-3 flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-lg">history</span>
                Your Tickets
              </h3>
              {loadingTickets ? <div className="h-12 bg-surface-container rounded-lg animate-pulse" /> :
                tickets.length === 0 ? <p className="text-sm text-on-surface-variant text-center py-4">No tickets yet.</p> :
                  <div className="space-y-2 max-h-[260px] overflow-y-auto">
                    {tickets.map((t) => (
                      <div key={t.id} className="flex justify-between items-center py-2 px-2 rounded-lg hover:bg-surface-container-low cursor-pointer transition-colors"
                           onClick={() => openTicket(t.id)}>
                        <div>
                          <p className="text-sm font-semibold text-on-surface">{t.subject}</p>
                          <p className="text-xs text-on-surface-variant">{new Date(t.created_at).toLocaleDateString('en-IN')}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${t.status === 'resolved' ? 'mc-badge-green' : t.status === 'in_progress' ? 'mc-badge-blue' : 'mc-badge-gray'}`}>
                            {t.status.replace('_', ' ')}
                          </span>
                          <span className="material-symbols-outlined text-on-surface-variant text-base">chevron_right</span>
                        </div>
                      </div>
                    ))}
                  </div>
              }
            </div>
          )}

          {/* Ticket Detail Modal */}
          {selected && (
            <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={closeTicket}>
              <div className="bg-surface-container-lowest rounded-2xl w-full max-w-lg max-h-[85vh] flex flex-col shadow-2xl" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-start justify-between p-5 border-b border-outline-variant">
                  <div>
                    <h3 className="text-lg font-bold text-on-surface">{selected.subject}</h3>
                    <p className="text-xs text-on-surface-variant">
                      Ticket #{selected.id} · {new Date(selected.created_at).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <button onClick={closeTicket} className="text-on-surface-variant hover:bg-surface-container rounded-full p-1">
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>

                {/* Conversation thread */}
                <div className="flex-grow overflow-y-auto px-5 py-4 space-y-3 bg-surface-container-low">
                  {(selected.conversation?.length ? selected.conversation : [{ sender: 'user', message: selected.message, at: selected.created_at }]).map((m, i) => (
                    <div key={i} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[80%] px-3 py-2 rounded-2xl text-sm ${
                        m.sender === 'user'
                          ? 'bg-primary text-on-primary rounded-br-sm'
                          : 'bg-surface-container-high text-on-surface rounded-bl-sm'
                      }`}>
                        <p>{m.message}</p>
                        <p className="text-[10px] opacity-70 mt-1 text-right">
                          {m.sender === 'user' ? 'You' : 'Support'} · {new Date(m.at).toLocaleString('en-IN', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Reply + actions */}
                <form onSubmit={handleReply} className="p-4 border-t border-outline-variant flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => handleDelete(selected.id)}
                      disabled={deletingId === selected.id}
                      className="px-3 py-2 rounded-lg text-sm font-semibold text-error border border-error-container hover:bg-error-container flex items-center gap-1 disabled:opacity-60">
                      <span className="material-symbols-outlined text-base">delete</span>
                      {deletingId === selected.id ? 'Deleting…' : 'Delete'}
                    </button>
                    <div className="flex-grow" />
                    <span className={`text-xs font-semibold px-2 py-1 rounded-full ${selected.status === 'resolved' ? 'mc-badge-green' : selected.status === 'in_progress' ? 'mc-badge-blue' : 'mc-badge-gray'}`}>
                      {selected.status.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write a reply…"
                      className="flex-grow px-3 py-2 rounded-full border border-outline-variant bg-surface-container-lowest text-sm text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                    <button type="submit" disabled={busyReply} className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center hover:bg-primary-container hover:text-on-primary-container transition-colors disabled:opacity-60">
                      <span className="material-symbols-outlined">{busyReply ? 'progress_activity' : 'send'}</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
