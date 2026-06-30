import { useEffect, useState } from 'react';
import { Bell, Loader2, CheckCircle, XCircle, RefreshCw } from 'lucide-react';
import { getRecentAlerts } from '../lib/api';

const TYPE_COLORS: Record<string, { bg: string; color: string; label: string }> = {
  weather: { bg: 'rgba(56,189,248,0.1)', color: '#38bdf8', label: '🌤 Weather' },
  severe: { bg: 'rgba(251,146,60,0.12)', color: '#fb923c', label: '⚠️ Severe' },
  approval: { bg: 'rgba(74,222,128,0.1)', color: '#4ade80', label: '✅ Approval' },
  system: { bg: 'rgba(167,139,250,0.1)', color: '#a78bfa', label: '⚙️ System' },
};

export default function AlertLogsPage() {
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    getRecentAlerts().then(setAlerts).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Alert Logs</h1>
          <p className="text-slate-400 text-sm mt-0.5">{alerts.length} recent entries</p>
        </div>
        <button onClick={load} disabled={loading}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all hover:scale-105 active:scale-95"
                style={{ background: 'rgba(56,189,248,0.1)', color: '#38bdf8', border: '1px solid rgba(56,189,248,0.2)' }}>
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-48">
          <Loader2 className="animate-spin text-sky-400" size={28} />
        </div>
      ) : (
        <div className="rounded-2xl border overflow-hidden"
             style={{ background: '#0f1923', borderColor: 'rgba(56,189,248,0.1)' }}>
          {alerts.length === 0 ? (
            <div className="py-12 text-center">
              <Bell size={36} className="mx-auto mb-3 text-slate-700" />
              <div className="text-slate-500 text-sm">No alerts dispatched yet</div>
            </div>
          ) : (
            <div className="divide-y" style={{ borderColor: 'rgba(56,189,248,0.06)' } as any}>
              {alerts.map((a) => {
                const tc = TYPE_COLORS[a.type] || TYPE_COLORS.system;
                return (
                  <div key={a._id} className="px-5 py-4 flex items-start gap-4 hover:bg-white/2 transition-colors">
                    <div className="w-2 h-2 rounded-full mt-2.5 flex-shrink-0"
                         style={{ background: tc.color }} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                              style={{ background: tc.bg, color: tc.color }}>
                          {tc.label}
                        </span>
                        <span className="text-xs text-slate-500 font-medium">
                          {a.userId?.name || 'Unknown User'}
                        </span>
                      </div>
                      <p className="text-slate-300 text-sm line-clamp-2">{a.message}</p>
                      <div className="text-xs text-slate-600 mt-1">
                        {new Date(a.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <div className="flex-shrink-0 mt-0.5">
                      {a.status === 'sent'
                        ? <CheckCircle size={16} className="text-green-400" />
                        : <XCircle size={16} className="text-red-400" />}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
