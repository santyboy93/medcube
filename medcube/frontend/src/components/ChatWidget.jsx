import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import useAuthStore from '../store/authStore';

const QUICK_ACTIONS = [
  { label: 'Track My Orders', icon: 'local_shipping', action: 'track' },
  { label: 'Upload Prescription', icon: 'upload_file', to: '/prescriptions' },
  { label: 'Browse Medicines', icon: 'medication', to: '/orders' },
  { label: 'Support Tickets', icon: 'support_agent', to: '/support' },
];

const orderStatusColor = (status) => {
  const colors = {
    accepted: 'text-primary',
    approved: 'text-primary',
    shipped: 'text-primary',
    out_for_delivery: 'text-primary',
    delivered: 'text-success',
    cancelled: 'text-error',
    refund_requested: 'text-warning',
    refunded: 'text-warning',
    returned: 'text-on-error',
  };
  return colors[status] || 'text-on-surface-variant';
};

const orderStatusLabel = (status) => {
  const labels = {
    accepted: 'Processing',
    approved: 'Approved',
    shipped: 'Shipped',
    out_for_delivery: 'Out for Delivery',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
    refund_requested: 'Refund Requested',
    refunded: 'Refunded',
    returned: 'Returned',
  };
  return labels[status] || status;
};

function botReplyFor(text) {
  const t = text.toLowerCase();
  if (t.includes('track') || t.includes('order') || t.includes('delivery'))
    return "You can track your orders under Order History. I've noted this—our team can give live updates there too.";
  if (t.includes('prescription') || t.includes('upload'))
    return "Prescriptions can be uploaded from the Prescriptions page. Need help with a specific file? Let me know.";
  if (t.includes('refund') || t.includes('return') || t.includes('cancel'))
    return "Cancellations and returns are handled from Order History. I've logged your request with support as well.";
  if (t.includes('price') || t.includes('cost') || t.includes('discount'))
    return "Check the Offers page for current discounts. Anything specific you'd like priced?";
  return "Thanks for reaching out! I've created a support ticket so our team can follow up. You can view replies under Support → Your Tickets.";
}

export default function ChatWidget() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { sender: 'bot', text: 'Hi! 👋 I am MedCube Assistant. Ask me anything or use the quick actions below.' },
  ]);
  const [input, setInput] = useState('');
  const [ticketId, setTicketId] = useState(null);
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, open]);

  useEffect(() => {
    const openChat = () => setOpen(true);
    window.addEventListener('medcube:open-chat', openChat);
    return () => window.removeEventListener('medcube:open-chat', openChat);
  }, []);

  const trackOrdersInline = async () => {
    if (!user) {
      setMessages((m) => [...m, { sender: 'bot', text: 'Please sign in to view your orders. Redirecting to login…' }]);
      setTimeout(() => navigate('/login'), 1200);
      return;
    }
    setBusy(true);
    try {
      const { data } = await api.get('/api/orders');
      if (!data.length) {
        setMessages((m) => [...m, { sender: 'bot', text: 'You have no orders yet. Browse medicines to place your first order!' }]);
        return;
      }
      setMessages((m) => [...m, { sender: 'bot', text: `Here are your recent orders (${data.length}):`, orders: data.slice(0, 5) }]);
    } catch {
      setMessages((m) => [...m, { sender: 'bot', text: 'Could not load your orders. Please try again.' }]);
    } finally {
      setBusy(false);
    }
  };

  const handleQuickAction = (a) => {
    if (a.action === 'track') {
      trackOrdersInline();
    } else if (a.to) {
      setOpen(false);
      navigate(a.to);
    }
  };

  const send = async () => {    const text = input.trim();
    if (!text || busy) return;
    if (!user) {
      setMessages((m) => [...m, { sender: 'bot', text: 'Please sign in first so I can link your ticket. Redirecting to login…' }]);
      setTimeout(() => navigate('/login'), 1200);
      return;
    }
    setInput('');
    setMessages((m) => [...m, { sender: 'user', text }]);
    setBusy(true);
    try {
      if (!ticketId) {
        const { data } = await api.post('/api/tickets', { subject: text.slice(0, 60), message: text });
        setTicketId(data.id);
        setMessages((m) => [...m, { sender: 'bot', text: `I've opened ticket #${data.id}. ${botReplyFor(text)}` }]);
      } else {
        await api.post(`/api/tickets/${ticketId}/reply`, { message: text });
        setMessages((m) => [...m, { sender: 'bot', text: botReplyFor(text) }]);
      }
    } catch {
      setMessages((m) => [...m, { sender: 'bot', text: 'Sorry, I could not process that. Please try again or visit the Support page.' }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {/* Floating launcher */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-5 right-5 z-50 w-14 h-14 rounded-full bg-primary text-on-primary shadow-lg hover:bg-primary-container hover:text-on-primary-container transition-colors flex items-center justify-center"
        aria-label="Open chat"
      >
        <span className="material-symbols-outlined text-3xl">{open ? 'close' : 'chat'}</span>
      </button>

      {/* Popup */}
      {open && (
        <div className="fixed bottom-24 right-5 z-50 w-[min(92vw,360px)] h-[520px] max-h-[80vh] bg-surface-container-lowest rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-outline-variant">
          {/* Header */}
          <div className="bg-primary text-on-primary px-4 py-3 flex items-center gap-3">
            <span className="material-symbols-outlined icon-filled text-2xl">support_agent</span>
            <div className="flex-grow">
              <p className="font-bold leading-tight">MedCube Assistant</p>
              <p className="text-xs opacity-80">We're here to help</p>
            </div>
            <button onClick={() => setOpen(false)} className="hover:bg-on-primary/10 rounded-full p-1">
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-grow overflow-y-auto px-4 py-3 space-y-3 bg-surface-container-low">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[88%] px-3 py-2 rounded-2xl text-sm ${
                  m.sender === 'user'
                    ? 'bg-primary text-on-primary rounded-br-sm'
                    : 'bg-surface-container-high text-on-surface rounded-bl-sm'
                }`}>
                  {m.text}
                  {m.orders && (
                    <div className="mt-2 space-y-2">
                      {m.orders.map((o) => (
                        <button
                          key={o.id}
                          onClick={() => { setOpen(false); navigate(`/order-tracking/${o.id}`); }}
                          className="w-full text-left rounded-xl border border-outline-variant bg-surface-container-lowest p-2 hover:bg-surface-container transition-colors"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-xs">#{o.tracking_id}</span>
                            <span className={`text-xs font-semibold ${orderStatusColor(o.status)}`}>{orderStatusLabel(o.status)}</span>
                          </div>
                          <div className="text-xs text-on-surface-variant mt-0.5 flex items-center justify-between">
                            <span>₹{o.total_amount.toFixed(2)}</span>
                            <span>{new Date(o.created_at).toLocaleDateString()}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Quick actions */}
          <div className="px-3 py-2 flex flex-wrap gap-2 border-t border-outline-variant bg-surface-container-lowest">
            {QUICK_ACTIONS.map((a) => (
              <button
                key={a.label}
                onClick={() => handleQuickAction(a)}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-surface-container-high text-on-surface text-xs font-medium hover:bg-primary-fixed-dim transition-colors"
              >
                <span className="material-symbols-outlined text-base">{a.icon}</span>
                {a.label}
              </button>
            ))}
          </div>

          {/* Input */}
          <div className="p-3 border-t border-outline-variant flex items-center gap-2 bg-surface-container-lowest">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && send()}
              placeholder="Type a message…"
              className="flex-grow px-3 py-2 rounded-full border border-outline-variant bg-surface-container-lowest text-sm text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <button
              onClick={send}
              disabled={busy}
              className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center hover:bg-primary-container hover:text-on-primary-container transition-colors disabled:opacity-60"
            >
              <span className="material-symbols-outlined">{busy ? 'progress_activity' : 'send'}</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
