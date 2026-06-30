import { useEffect, useState } from 'react';
import { Users, UserCheck, Clock, Bell, Send, Loader2, AlertTriangle } from 'lucide-react';
import { getDashboard, triggerAlert } from '../lib/api';
import { useAuth } from '../hooks/useAuth';

interface DashboardData {
  stats: { total: number; pending: number; approved: number; rejected: number; withTelegram: number };
  alertStats: { totalSent: number; totalFailed: number; last24h: number };
  recentAlerts: any[];
}

function StatCard({ icon, label, value, sub, color }: {
  icon: React.ReactNode; label: string; value: number; sub?: string; color: string;
}) {
  return (
    <div className="rounded-2xl p-5 border flex flex-col gap-3"
         style={{ background: '#0f1923', borderColor: 'rgba(56,189,248,0.1)' }}>
      <div className="flex items-center justify-between">
        <span className="text-slate-400 text-sm">{label}</span>
        <div className="w-9 h-9 rounded-xl flex items-center justify-center"
             style={{ background: `${color}20`, color }}>
          {icon}
        </div>
      </div>
      <div>
        <div className="text-3xl font-bold text-white">{value}</div>
        {sub && <div className="text-xs text-slate-500 mt-0.5">{sub}</div>}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [alerting, setAlerting] = useState(false);
  const [alertMsg, setAlertMsg] = useState('');

  const load = () => {
    if (!user?.isAdmin) { setLoading(false); return; }
    getDashboard().then(setData).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [user]);

  const handleTriggerAll = async () => {
    setAlerting(true);
    setAlertMsg('');
    try {
      const result = await triggerAlert();
      setAlertMsg(`✅ Dispatched ${result.sent} alerts (${result.failed} failed)`);
    } catch {
      setAlertMsg('❌ Failed to dispatch alerts');
    } finally {
      setAlerting(false);
    }
  };

  if (!user?.isAdmin) {
    return (
      <div className="max-w-lg mx-auto mt-16 text-center px-4">
        <div className="rounded-2xl p-8 border" style={{ background: '#0f1923', borderColor: 'rgba(56,189,248,0.1)' }}>
          <AlertTriangle size={40} className="mx-auto mb-4" style={{ color: '#fb923c' }} />
          <h2 className="text-xl font-semibold text-white mb-2">Access Pending</h2>
          <p className="text-slate-400 text-sm">
            Your account is <strong className="text-amber-400">
              {user?.status === 'pending' ? 'awaiting admin approval' : user?.status}
            </strong>. You'll receive a Telegram notification once approved.
          </p>
        </div>
      </div>
    );
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="animate-spin text-sky-400" size={32} />
    </div>
  );

  const { stats, alertStats, recentAlerts } = data!;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-slate-400 text-sm mt-0.5">Welcome back, {user.name}</p>
        </div>
        <button onClick={handleTriggerAll} disabled={alerting}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
                style={{ background: 'linear-gradient(135deg, #38bdf8, #0ea5e9)', color: 'white' }}>
          {alerting ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
          Send Alerts Now
        </button>
      </div>

      {alertMsg && (
        <div className="rounded-xl px-4 py-3 text-sm border"
             style={{ background: 'rgba(56,189,248,0.08)', borderColor: 'rgba(56,189,248,0.2)', color: '#38bdf8' }}>
          {alertMsg}
        </div>
      )}

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={<Users size={18} />} label="Total Users" value={stats.total}
                  color="#38bdf8" />
        <StatCard icon={<Clock size={18} />} label="Pending Approval" value={stats.pending}
                  sub="awaiting review" color="#fb923c" />
        <StatCard icon={<UserCheck size={18} />} label="Approved" value={stats.approved}
                  sub={`${stats.withTelegram} with Telegram`} color="#4ade80" />
        <StatCard icon={<Bell size={18} />} label="Alerts (24h)" value={alertStats.last24h}
                  sub={`${alertStats.totalSent} total sent`} color="#a78bfa" />
      </div>

      {/* Recent alerts */}
      <div className="rounded-2xl border overflow-hidden"
           style={{ background: '#0f1923', borderColor: 'rgba(56,189,248,0.1)' }}>
        <div className="px-5 py-4 border-b flex items-center justify-between"
             style={{ borderColor: 'rgba(56,189,248,0.1)' }}>
          <h2 className="text-white font-semibold">Recent Alerts</h2>
          <span className="text-xs text-slate-500">{recentAlerts.length} entries</span>
        </div>
        <div className="divide-y" style={{ '--tw-divide-opacity': 1, borderColor: 'rgba(56,189,248,0.06)' } as any}>
          {recentAlerts.length === 0 ? (
            <div className="px-5 py-8 text-center text-slate-500 text-sm">No alerts dispatched yet</div>
          ) : (
            recentAlerts.map((alert: any) => (
              <div key={alert._id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="text-sm text-slate-200 truncate">{alert.message?.slice(0, 80)}…</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {alert.userId?.name || 'Unknown'} · {new Date(alert.createdAt).toLocaleString()}
                  </div>
                </div>
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium flex-shrink-0 ${
                  alert.status === 'sent'
                    ? 'bg-green-950 text-green-400'
                    : 'bg-red-950 text-red-400'
                }`}>
                  {alert.status}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
