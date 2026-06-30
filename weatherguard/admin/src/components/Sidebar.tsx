
import { NavLink } from 'react-router-dom';
import {
  CloudLightning, LayoutDashboard, Users, Bell,
  UserCheck, LogOut, Settings, Shield
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

interface NavItem {
  to: string;
  icon: React.ReactNode;
  label: string;
  adminOnly?: boolean;
}

const NAV: NavItem[] = [
  { to: '/dashboard', icon: <LayoutDashboard size={18} />, label: 'Dashboard' },
  { to: '/dashboard/pending', icon: <Users size={18} />, label: 'Pending Requests', adminOnly: true },
  { to: '/dashboard/approved', icon: <UserCheck size={18} />, label: 'Approved Users', adminOnly: true },
  { to: '/dashboard/alerts', icon: <Bell size={18} />, label: 'Alert Logs', adminOnly: true },
  { to: '/dashboard/profile', icon: <Settings size={18} />, label: 'My Profile' },
];

export default function Sidebar() {
  const { user, logout } = useAuth();

  return (
    <aside className="fixed left-0 top-0 h-screen w-60 flex flex-col z-30 border-r"
           style={{ background: '#0f1923', borderColor: 'rgba(56,189,248,0.1)' }}>
      
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b"
           style={{ borderColor: 'rgba(56,189,248,0.1)' }}>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center"
             style={{ background: 'linear-gradient(135deg, #38bdf8, #0ea5e9)' }}>
          <CloudLightning size={16} className="text-white" />
        </div>
        <div>
          <div className="text-white font-semibold text-sm leading-tight">WeatherGuard</div>
          <div className="text-xs" style={{ color: '#38bdf8' }}>
            {user?.isAdmin ? 'Admin Panel' : 'Member'}
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV.filter((item) => !item.adminOnly || user?.isAdmin).map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === '/dashboard'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                isActive
                  ? 'text-white'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
              }`
            }
            style={({ isActive }) => isActive
              ? { background: 'rgba(56,189,248,0.12)', color: '#38bdf8' }
              : {}
            }>
            {item.icon}
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* User */}
      <div className="px-4 py-4 border-t" style={{ borderColor: 'rgba(56,189,248,0.1)' }}>
        {user?.isAdmin && (
          <div className="flex items-center gap-1.5 mb-3 px-2">
            <Shield size={12} style={{ color: '#fb923c' }} />
            <span className="text-xs font-medium" style={{ color: '#fb923c' }}>Administrator</span>
          </div>
        )}
        <div className="flex items-center gap-3 mb-3">
          {user?.avatarUrl
            ? <img src={user.avatarUrl} className="w-8 h-8 rounded-full" alt={user.name} />
            : <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold"
                   style={{ background: 'rgba(56,189,248,0.2)', color: '#38bdf8' }}>
                {user?.name?.[0]}
              </div>
          }
          <div className="min-w-0">
            <div className="text-white text-sm font-medium truncate">{user?.name}</div>
            <div className="text-slate-500 text-xs truncate">{user?.email}</div>
          </div>
        </div>
        <button onClick={logout}
                className="flex items-center gap-2 text-slate-500 hover:text-red-400 text-xs transition-colors w-full px-2 py-1.5 rounded-lg hover:bg-red-950/30">
          <LogOut size={13} />
          Sign out
        </button>
      </div>
    </aside>
  );
}
