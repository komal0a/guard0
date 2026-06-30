import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { requestAccess, linkTelegram } from '../lib/api';
import {
  CheckCircle, Clock, XCircle, Send, Link2, MapPin,
  Loader2, MessageSquare
} from 'lucide-react';

const STATUS_CONFIG = {
  pending: { icon: <Clock size={18} />, color: '#fb923c', bg: 'rgba(251,146,60,0.1)', label: 'Pending Approval' },
  approved: { icon: <CheckCircle size={18} />, color: '#4ade80', bg: 'rgba(74,222,128,0.1)', label: 'Approved' },
  rejected: { icon: <XCircle size={18} />, color: '#f87171', bg: 'rgba(248,113,113,0.1)', label: 'Rejected' },
};

export default function ProfilePage() {
  const { user, refresh } = useAuth();
  const [msg, setMsg] = useState('');
  const [location, setLocation] = useState(user?.location || '');
  const [chatId, setChatId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [linking, setLinking] = useState(false);
  const [feedback, setFeedback] = useState('');

  const handleRequestAccess = async () => {
    setSubmitting(true);
    try {
      await requestAccess({ message: msg, location });
      setFeedback('✅ Access request submitted. You\'ll be notified on Telegram when approved.');
      await refresh();
    } catch {
      setFeedback('❌ Failed to submit request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLinkTelegram = async () => {
    if (!chatId.trim()) return;
    setLinking(true);
    try {
      await linkTelegram(chatId.trim());
      setFeedback('✅ Telegram linked! You\'ll receive alerts at this chat.');
      setChatId('');
      await refresh();
    } catch {
      setFeedback('❌ Failed to link Telegram');
    } finally {
      setLinking(false);
    }
  };

  if (!user) return null;

  const statusCfg = STATUS_CONFIG[user.status] || STATUS_CONFIG.pending;

  return (
    <div className="max-w-lg space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">My Profile</h1>
        <p className="text-slate-400 text-sm mt-0.5">Manage your WeatherGuard account</p>
      </div>

      {feedback && (
        <div className="rounded-xl px-4 py-3 text-sm border flex items-center justify-between"
             style={{ background: 'rgba(56,189,248,0.07)', borderColor: 'rgba(56,189,248,0.2)', color: '#38bdf8' }}>
          {feedback}
          <button onClick={() => setFeedback('')} className="text-slate-500 hover:text-slate-300 ml-4">✕</button>
        </div>
      )}

      {/* Status card */}
      <div className="rounded-2xl border p-5"
           style={{ background: '#0f1923', borderColor: 'rgba(56,189,248,0.1)' }}>
        <div className="flex items-center gap-4">
          {user.avatarUrl
            ? <img src={user.avatarUrl} className="w-14 h-14 rounded-2xl" alt={user.name} />
            : <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-xl font-bold"
                   style={{ background: 'rgba(56,189,248,0.15)', color: '#38bdf8' }}>
                {user.name?.[0]}
              </div>
          }
          <div>
            <div className="text-white text-lg font-semibold">{user.name}</div>
            <div className="text-slate-400 text-sm">{user.email}</div>
            <div className="flex items-center gap-1.5 mt-1.5 text-xs px-2.5 py-1 rounded-full w-fit"
                 style={{ background: statusCfg.bg, color: statusCfg.color }}>
              {statusCfg.icon}
              <span className="font-medium">{statusCfg.label}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Request access */}
      {user.status === 'pending' && (
        <div className="rounded-2xl border p-5 space-y-4"
             style={{ background: '#0f1923', borderColor: 'rgba(56,189,248,0.1)' }}>
          <h2 className="text-white font-semibold flex items-center gap-2">
            <Send size={16} style={{ color: '#38bdf8' }} /> Request Access
          </h2>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              <MapPin size={11} className="inline mr-1" /> Your City / Location
            </label>
            <input value={location} onChange={(e) => setLocation(e.target.value)}
                   placeholder="e.g. Mumbai, India"
                   className="w-full rounded-xl px-4 py-2.5 text-sm outline-none transition-colors"
                   style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(56,189,248,0.15)', color: 'white' }} />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              <MessageSquare size={11} className="inline mr-1" /> Why do you need access? (optional)
            </label>
            <textarea value={msg} onChange={(e) => setMsg(e.target.value)}
                      rows={3} placeholder="Tell the admin why you'd like access…"
                      className="w-full rounded-xl px-4 py-2.5 text-sm outline-none resize-none transition-colors"
                      style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(56,189,248,0.15)', color: 'white' }} />
          </div>

          <button onClick={handleRequestAccess} disabled={submitting}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium w-full justify-center transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50"
                  style={{ background: 'linear-gradient(135deg, #38bdf8, #0ea5e9)', color: 'white' }}>
            {submitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
            Submit Request
          </button>
        </div>
      )}

      {/* Link Telegram */}
      <div className="rounded-2xl border p-5 space-y-4"
           style={{ background: '#0f1923', borderColor: 'rgba(56,189,248,0.1)' }}>
        <h2 className="text-white font-semibold flex items-center gap-2">
          <Link2 size={16} style={{ color: '#38bdf8' }} /> Link Telegram
        </h2>

        {user.telegramChatId ? (
          <div className="rounded-xl px-4 py-3 text-sm"
               style={{ background: 'rgba(74,222,128,0.08)', color: '#4ade80', border: '1px solid rgba(74,222,128,0.2)' }}>
            ✅ Telegram linked (Chat ID: {user.telegramChatId})
          </div>
        ) : (
          <>
            <ol className="space-y-1.5 text-sm text-slate-400 list-decimal list-inside">
              <li>Open Telegram and search for <strong className="text-slate-200">@WeatherGuardBot</strong></li>
              <li>Send <code className="text-sky-400 bg-sky-950/40 px-1 rounded">/start</code> to get your Chat ID</li>
              <li>Paste the Chat ID below</li>
            </ol>
            <div className="flex gap-2">
              <input value={chatId} onChange={(e) => setChatId(e.target.value)}
                     placeholder="Your Telegram Chat ID"
                     className="flex-1 rounded-xl px-4 py-2.5 text-sm outline-none"
                     style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(56,189,248,0.15)', color: 'white' }} />
              <button onClick={handleLinkTelegram} disabled={!chatId.trim() || linking}
                      className="px-4 py-2.5 rounded-xl text-sm font-medium transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
                      style={{ background: 'rgba(56,189,248,0.15)', color: '#38bdf8', border: '1px solid rgba(56,189,248,0.3)' }}>
                {linking ? <Loader2 size={14} className="animate-spin" /> : 'Link'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
