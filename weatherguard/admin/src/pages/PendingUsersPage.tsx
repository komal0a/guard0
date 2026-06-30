import { useEffect, useState } from 'react';
import {
  Clock, CheckCircle, XCircle, Loader2, User2, MessageSquare, MapPin
} from 'lucide-react';
import { getPendingUsers, approveUser, rejectUser } from '../lib/api';

interface UserRecord {
  _id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  provider: string;
  telegramChatId?: string;
  requestMessage?: string;
  location?: string;
  createdAt: string;
}

export default function PendingUsersPage() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Record<string, string>>({});

  const load = () => {
    setLoading(true);
    getPendingUsers()
      .then(setUsers)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleApprove = async (id: string, name: string) => {
    setActing(id);
    try {
      const result = await approveUser(id);
      setFeedback((f) => ({
        ...f,
        [id]: result.telegramNotified
          ? `✅ Approved — Telegram notification sent to ${name}`
          : `✅ Approved — No Telegram linked`,
      }));
      setUsers((u) => u.filter((x) => x._id !== id));
    } catch {
      setFeedback((f) => ({ ...f, [id]: '❌ Approval failed' }));
    } finally {
      setActing(null);
    }
  };

  const handleReject = async (id: string) => {
    setActing(id);
    try {
      await rejectUser(id);
      setUsers((u) => u.filter((x) => x._id !== id));
    } catch {
      setFeedback((f) => ({ ...f, [id]: '❌ Rejection failed' }));
    } finally {
      setActing(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Pending Requests</h1>
        <p className="text-slate-400 text-sm mt-0.5">
          Review and approve or reject access requests
        </p>
      </div>

      {/* Dismissable feedbacks */}
      {Object.entries(feedback).map(([id, msg]) => (
        <div key={id} className="rounded-xl px-4 py-3 text-sm border flex items-center justify-between"
             style={{ background: 'rgba(56,189,248,0.07)', borderColor: 'rgba(56,189,248,0.2)', color: '#38bdf8' }}>
          {msg}
          <button onClick={() => setFeedback((f) => { const n = {...f}; delete n[id]; return n; })}
                  className="text-slate-500 hover:text-slate-300 ml-4">✕</button>
        </div>
      ))}

      {loading ? (
        <div className="flex items-center justify-center h-48">
          <Loader2 className="animate-spin text-sky-400" size={28} />
        </div>
      ) : users.length === 0 ? (
        <div className="rounded-2xl border p-12 text-center"
             style={{ background: '#0f1923', borderColor: 'rgba(56,189,248,0.1)' }}>
          <Clock size={40} className="mx-auto mb-3 text-slate-600" />
          <div className="text-white font-medium">No pending requests</div>
          <div className="text-slate-500 text-sm mt-1">New requests will appear here automatically</div>
        </div>
      ) : (
        <div className="space-y-3">
          {users.map((u) => (
            <div key={u._id} className="rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-start gap-4"
                 style={{ background: '#0f1923', borderColor: 'rgba(56,189,248,0.1)' }}>
              
              {/* Avatar */}
              {u.avatarUrl
                ? <img src={u.avatarUrl} className="w-11 h-11 rounded-xl flex-shrink-0" alt={u.name} />
                : <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
                       style={{ background: 'rgba(56,189,248,0.15)', color: '#38bdf8' }}>
                    <User2 size={20} />
                  </div>
              }

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-white font-semibold">{u.name}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full capitalize font-medium"
                        style={{ background: 'rgba(56,189,248,0.1)', color: '#38bdf8' }}>
                    {u.provider}
                  </span>
                  {u.telegramChatId && (
                    <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                          style={{ background: 'rgba(74,222,128,0.1)', color: '#4ade80' }}>
                      Telegram linked ✓
                    </span>
                  )}
                </div>

                <div className="text-slate-400 text-sm mt-0.5">{u.email}</div>

                <div className="flex flex-wrap gap-3 mt-2 text-xs text-slate-500">
                  {u.location && (
                    <span className="flex items-center gap-1">
                      <MapPin size={11} /> {u.location}
                    </span>
                  )}
                  <span>Joined {new Date(u.createdAt).toLocaleDateString()}</span>
                </div>

                {u.requestMessage && (
                  <div className="mt-3 flex items-start gap-2 rounded-xl p-3 text-sm"
                       style={{ background: 'rgba(255,255,255,0.04)' }}>
                    <MessageSquare size={14} className="text-slate-500 mt-0.5 flex-shrink-0" />
                    <p className="text-slate-300 italic">"{u.requestMessage}"</p>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-2 flex-shrink-0">
                <button onClick={() => handleApprove(u._id, u.name)}
                        disabled={acting === u._id}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
                        style={{ background: 'rgba(74,222,128,0.12)', color: '#4ade80', border: '1px solid rgba(74,222,128,0.25)' }}>
                  {acting === u._id
                    ? <Loader2 size={14} className="animate-spin" />
                    : <CheckCircle size={14} />}
                  Approve
                </button>
                <button onClick={() => handleReject(u._id)}
                        disabled={acting === u._id}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
                        style={{ background: 'rgba(248,113,113,0.1)', color: '#f87171', border: '1px solid rgba(248,113,113,0.2)' }}>
                  <XCircle size={14} />
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
