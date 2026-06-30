import { useEffect, useState } from 'react';
import { UserCheck, Send, Loader2, User2, MapPin, Calendar } from 'lucide-react';
import { getApprovedUsers, triggerAlert } from '../lib/api';

interface UserRecord {
  _id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  provider: string;
  telegramChatId?: string;
  telegramUsername?: string;
  location?: string;
  approvedAt?: string;
  alertsEnabled: boolean;
}

export default function ApprovedUsersPage() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState<string | null>(null);

  useEffect(() => {
    getApprovedUsers().then(setUsers).finally(() => setLoading(false));
  }, []);

  const handleSendAlert = async (userId: string) => {
    setSending(userId);
    await triggerAlert(userId).catch(() => {});
    setSending(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Approved Users</h1>
        <p className="text-slate-400 text-sm mt-0.5">
          {users.length} approved member{users.length !== 1 ? 's' : ''}
          {' '}· {users.filter((u) => u.telegramChatId).length} with Telegram
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-48">
          <Loader2 className="animate-spin text-sky-400" size={28} />
        </div>
      ) : (
        <div className="rounded-2xl border overflow-hidden"
             style={{ background: '#0f1923', borderColor: 'rgba(56,189,248,0.1)' }}>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left" style={{ borderColor: 'rgba(56,189,248,0.1)' }}>
                {['Member', 'Status', 'Location', 'Approved', 'Action'].map((h) => (
                  <th key={h} className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'rgba(56,189,248,0.06)' } as any}>
              {users.map((u) => (
                <tr key={u._id} className="hover:bg-white/2 transition-colors">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      {u.avatarUrl
                        ? <img src={u.avatarUrl} className="w-8 h-8 rounded-lg" alt={u.name} />
                        : <div className="w-8 h-8 rounded-lg flex items-center justify-center"
                               style={{ background: 'rgba(56,189,248,0.15)', color: '#38bdf8' }}>
                            <User2 size={14} />
                          </div>
                      }
                      <div>
                        <div className="text-white font-medium">{u.name}</div>
                        <div className="text-slate-500 text-xs">{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    {u.telegramChatId ? (
                      <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium"
                            style={{ background: 'rgba(74,222,128,0.1)', color: '#4ade80' }}>
                        ✓ Telegram linked
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full"
                            style={{ background: 'rgba(251,146,60,0.1)', color: '#fb923c' }}>
                        No Telegram
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-4 text-slate-400 text-xs">
                    {u.location
                      ? <span className="flex items-center gap-1"><MapPin size={11} />{u.location}</span>
                      : <span className="text-slate-600">—</span>}
                  </td>
                  <td className="px-5 py-4 text-slate-500 text-xs">
                    <span className="flex items-center gap-1">
                      <Calendar size={11} />
                      {u.approvedAt ? new Date(u.approvedAt).toLocaleDateString() : '—'}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <button onClick={() => handleSendAlert(u._id)}
                            disabled={!u.telegramChatId || sending === u._id}
                            title={!u.telegramChatId ? 'No Telegram linked' : 'Send weather alert now'}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all hover:scale-105 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                            style={{ background: 'rgba(56,189,248,0.1)', color: '#38bdf8', border: '1px solid rgba(56,189,248,0.2)' }}>
                      {sending === u._id
                        ? <Loader2 size={12} className="animate-spin" />
                        : <Send size={12} />}
                      Alert
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {users.length === 0 && (
            <div className="py-12 text-center">
              <UserCheck size={36} className="mx-auto mb-3 text-slate-700" />
              <div className="text-slate-500 text-sm">No approved users yet</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
